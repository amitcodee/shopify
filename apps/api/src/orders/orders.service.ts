import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { type Dispute as DisputeDto, minorToDecimalString, toCsv } from '@repo/contracts';
import type {
  cancelOrderInputSchema,
  deliveryUpdateInputSchema,
  fulfillInputSchema,
  OrderBulkResult,
  orderBulkInputSchema,
  OrderDetail,
  OrderListItem,
  OrderListQuery,
  Paginated,
  refundInputSchema,
} from '@repo/contracts';
import type { Dispute as DisputeRow, Prisma, Store, TenantTx } from '@repo/db';
import type { z } from 'zod';
import { AuditService } from '../audit/audit.service.js';
import type { AuthUser, RequestMeta, StoreContext } from '../common/request.js';
import { TenantDb } from '../database/database.module.js';
import { lineExtras } from './line-extras.js';
import { OutboxService } from '../outbox/outbox.service.js';
import {
  deliveryUpdateEmail,
  orderCancelledEmail,
  refundEmail,
  shippingConfirmationEmail,
} from '../outbox/templates.js';
import { PAYMENT_PROVIDERS, type PaymentProvider } from '../payments/payment-provider.js';
import { GiftCardLedger } from '../gift-cards/gift-card-ledger.js';
import { StoreGatewaysService } from '../payments/store-gateways/store-gateways.service.js';
import { WebhookEmitter } from '../webhooks/webhooks.service.js';
import { WhatsappNotifier } from '../whatsapp/whatsapp-notifier.js';
import {
  CASH_ON_DELIVERY,
  GIFT_CARD_PAYMENT,
  MANUAL_PAYMENT,
  OrderLifecycle,
} from './order-lifecycle.service.js';
import { toReturnDto } from './return-rules.js';
import { StoreUrls } from './store-urls.js';

const detailInclude = {
  lines: true,
  payments: { orderBy: { createdAt: 'asc' } },
  refunds: { orderBy: { createdAt: 'asc' } },
  disputes: { orderBy: { createdAt: 'asc' } },
  fulfillments: { orderBy: { createdAt: 'asc' } },
  events: { orderBy: { createdAt: 'asc' } },
  customer: { select: { id: true, email: true, name: true } },
  returns: { include: { lines: true }, orderBy: { createdAt: 'asc' } },
} satisfies Prisma.OrderInclude;

type OrderWithDetail = Prisma.OrderGetPayload<{ include: typeof detailInclude }>;

function paidAmount(order: OrderWithDetail): number {
  return order.payments.filter((p) => p.status === 'SUCCEEDED').reduce((s, p) => s + p.amount, 0);
}

function committedRefunds(order: OrderWithDetail): number {
  return order.refunds.filter((r) => r.status !== 'FAILED').reduce((s, r) => s + r.amount, 0);
}

/** What the order list needs per row (lines for the item count, latest shipment's status). */
export const LIST_INCLUDE = {
  lines: { select: { quantity: true } },
  customer: { select: { name: true } },
  fulfillments: {
    select: { deliveryStatus: true },
    orderBy: { createdAt: 'desc' },
    take: 1,
  },
} satisfies Prisma.OrderInclude;

export function toListItem(
  order: Prisma.OrderGetPayload<{ include: typeof LIST_INCLUDE }>,
): OrderListItem {
  return {
    id: order.id,
    number: order.number,
    email: order.email,
    customerName: order.customer?.name ?? null,
    status: order.status,
    financialStatus: order.financialStatus,
    fulfillmentStatus: order.fulfillmentStatus,
    currency: order.currency,
    total: order.total,
    itemCount: order.lines.reduce((s, l) => s + l.quantity, 0),
    cashOnDelivery: order.paymentProvider === CASH_ON_DELIVERY,
    deliveryStatus: order.fulfillments[0]?.deliveryStatus ?? null,
    tags: order.tags,
    createdAt: order.createdAt.toISOString(),
  };
}

/** Midnight in India for a YYYY-MM-DD day (the admin shows India time). */
function istDayStart(day: string): Date {
  return new Date(`${day}T00:00:00+05:30`);
}

function listWhere(storeId: string, query: OrderListQuery): Prisma.OrderWhereInput {
  const where: Prisma.OrderWhereInput = { storeId };
  if (query.status) where.status = query.status;
  if (query.financialStatus) where.financialStatus = query.financialStatus;
  if (query.fulfillmentStatus) where.fulfillmentStatus = query.fulfillmentStatus;
  if (query.payment === 'cod') where.paymentProvider = CASH_ON_DELIVERY;
  if (query.payment === 'prepaid') where.paymentProvider = { not: CASH_ON_DELIVERY };
  if (query.delivery) {
    // Shipments made before delivery tracking existed got IN_TRANSIT by default but have no
    // deliveryUpdatedAt (audit DATABASE-02): "In transit" shows only tracked ones.
    where.fulfillments = {
      some:
        query.delivery === 'IN_TRANSIT'
          ? { deliveryStatus: 'IN_TRANSIT', deliveryUpdatedAt: { not: null } }
          : { deliveryStatus: query.delivery },
    };
  }
  if (query.tag) where.tags = { has: query.tag };
  if (query.from || query.to) {
    where.createdAt = {
      ...(query.from ? { gte: istDayStart(query.from) } : {}),
      ...(query.to ? { lt: new Date(istDayStart(query.to).getTime() + 86_400_000) } : {}),
    };
  }
  if (query.q) {
    const asNumber = Number(query.q.replace(/^#/, ''));
    const search: Prisma.OrderWhereInput[] = [
      { email: { contains: query.q, mode: 'insensitive' } },
      { customer: { name: { contains: query.q, mode: 'insensitive' } } },
      { customer: { phone: { contains: query.q.replace(/\s+/g, '').slice(-10) } } },
      { tags: { has: query.q.toLowerCase() } },
      ...(Number.isInteger(asNumber) && asNumber > 0 ? [{ number: asNumber }] : []),
    ];
    where.AND = [{ OR: search }];
  }
  return where;
}

/** Caches the store row and storefront origin across the orders of one bulk run. */
/** Who did it: a staff member, or nobody (`id: null`) when a courier update did. */
type Actor = { id: string | null };

/** The store as the shipment code needs it, for an update that no signed-in person made. */
function courierStore(storeId: string): StoreContext {
  return { id: storeId, role: 'OWNER', permissions: [], currency: '' };
}

type OriginMemo = { value?: { shop: Store; origin: string } };

@Injectable()
export class OrdersService {
  constructor(
    private readonly tenantDb: TenantDb,
    private readonly lifecycle: OrderLifecycle,
    private readonly outbox: OutboxService,
    private readonly audit: AuditService,
    private readonly giftCards: GiftCardLedger,
    private readonly webhooks: WebhookEmitter,
    @Inject(PAYMENT_PROVIDERS) private readonly providers: Map<string, PaymentProvider>,
    private readonly storeGateways: StoreGatewaysService,
    private readonly urls: StoreUrls,
    private readonly whatsapp: WhatsappNotifier,
  ) {}

  async list(storeId: string, query: OrderListQuery): Promise<Paginated<OrderListItem>> {
    const where = listWhere(storeId, query);
    const [rows, total] = await this.tenantDb.run(storeId, (tx) =>
      Promise.all([
        tx.order.findMany({
          where,
          include: LIST_INCLUDE,
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          skip: (query.page - 1) * query.pageSize,
          take: query.pageSize,
        }),
        tx.order.count({ where }),
      ]),
    );
    return { items: rows.map(toListItem), page: query.page, pageSize: query.pageSize, total };
  }

  /**
   * Orders matching the list filters as CSV, one row per order (bookkeeping, spreadsheets).
   * Audited: it exports customer names and addresses.
   */
  exportCsv(storeId: string, query: OrderListQuery, actor: AuthUser, meta: RequestMeta) {
    return this.tenantDb.run(storeId, async (tx) => {
      const orders = await tx.order.findMany({
        where: listWhere(storeId, query),
        include: { lines: true, customer: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
        take: 50_000,
      });
      await this.audit.record(tx, {
        storeId,
        actorUserId: actor.id,
        action: 'orders.exported',
        entityType: 'order',
        entityId: null,
        data: { count: orders.length },
        meta,
      });
      const money = (amount: number, currency: string) => minorToDecimalString(amount, currency);
      return {
        filename: `orders-${new Date().toISOString().slice(0, 10)}.csv`,
        csv: toCsv([
          [
            'Order',
            'Date',
            'Email',
            'Customer',
            'Status',
            'Payment status',
            'Fulfillment status',
            'Currency',
            'Subtotal',
            'Discount',
            'Shipping',
            'Tax',
            'Total',
            'Discount code',
            'Items',
            'Ship to',
            'City',
            'Postal code',
            'Country',
          ],
          ...orders.map((o) => {
            const a = o.shippingAddress as Partial<Record<string, string>>;
            return [
              `#${o.number}`,
              o.createdAt.toISOString(),
              o.email,
              o.customer?.name ?? a.name ?? '',
              o.status,
              o.financialStatus,
              o.fulfillmentStatus,
              o.currency,
              money(o.subtotal, o.currency),
              money(o.discountTotal, o.currency),
              money(o.shippingTotal, o.currency),
              money(o.taxTotal, o.currency),
              money(o.total, o.currency),
              o.discountCode ?? '',
              o.lines
                .map(
                  (l) =>
                    `${l.quantity} × ${l.title}${l.variantTitle !== 'Default' ? ` (${l.variantTitle})` : ''}`,
                )
                .join('; '),
              a.name ?? '',
              a.city ?? '',
              a.postalCode ?? '',
              a.country ?? '',
            ];
          }),
        ]),
      };
    });
  }

  /** Several orders read in one transaction (bulk packing slips), in order-number order. */
  async getMany(storeId: string, orderIds: string[]): Promise<OrderDetail[]> {
    const rows = await this.tenantDb.run(storeId, (tx) =>
      tx.order.findMany({
        where: { storeId, id: { in: orderIds } },
        include: detailInclude,
        orderBy: { number: 'asc' },
      }),
    );
    return rows.map((order) => this.toDetail(order));
  }

  async get(storeId: string, orderId: string): Promise<OrderDetail> {
    const order = await this.tenantDb.run(storeId, (tx) => this.find(tx, storeId, orderId));
    return this.toDetail(order);
  }

  /**
   * Refunds through the payment provider. The refund row is committed first (so concurrent
   * refunds cannot exceed the paid amount), the provider is called outside the transaction,
   * and the outcome is recorded afterwards.
   */
  async refund(
    store: StoreContext,
    orderId: string,
    input: z.output<typeof refundInputSchema>,
    actor: AuthUser,
    meta: RequestMeta,
    /** The items being refunded, for the credit note (default: the items restocked). */
    creditItems?: { lineId: string; quantity: number }[],
  ): Promise<OrderDetail> {
    const pending = await this.tenantDb.run(store.id, async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${orderId}::uuid AND "storeId" = ${store.id}::uuid FOR UPDATE`;
      const order = await this.find(tx, store.id, orderId);
      // Idempotent retry (API-08): under the order lock, a key that already has live refund rows
      // is a repeat of that refund, not a new one.
      if (input.idempotencyKey) {
        const earlier = order.refunds.filter((r) => r.idempotencyKey === input.idempotencyKey);
        const live = earlier.filter((r) => r.status !== 'FAILED');
        if (live.length > 0) {
          if (live.reduce((sum, r) => sum + r.amount, 0) !== input.amount) {
            throw new ConflictException(
              'This refund was already submitted with a different amount. Reload the order.',
            );
          }
          return null;
        }
        if (earlier.length > 0) {
          // The earlier attempt failed at the provider: free the key so this one can retry.
          await tx.refund.updateMany({
            where: { id: { in: earlier.map((r) => r.id) } },
            data: { idempotencyKey: null },
          });
        }
      }
      if (order.financialStatus !== 'PAID' && order.financialStatus !== 'PARTIALLY_REFUNDED') {
        throw new ConflictException('Only paid orders can be refunded.');
      }
      const refundable = paidAmount(order) - committedRefunds(order);
      if (input.amount > refundable) {
        throw new BadRequestException(`You can refund at most ${refundable} (minor units).`);
      }
      for (const item of input.restock) {
        const line = order.lines.find((l) => l.id === item.lineId);
        if (!line) throw new BadRequestException('Unknown order line.');
        if (item.quantity > line.quantity - line.restockedQuantity) {
          throw new BadRequestException(
            `Cannot restock more than ${line.quantity - line.restockedQuantity} of ${line.title}.`,
          );
        }
      }
      // Money goes back the way it came: the card/manual payment first, then the gift card.
      const remaining = (p: { id: string; amount: number }) =>
        p.amount -
        order.refunds
          .filter((r) => r.paymentId === p.id && r.status !== 'FAILED')
          .reduce((sum, r) => sum + r.amount, 0);
      const succeeded = order.payments.filter((p) => p.status === 'SUCCEEDED');
      const payment = succeeded.find((p) => p.provider !== GIFT_CARD_PAYMENT) ?? null;
      const giftPayment = succeeded.find((p) => p.provider === GIFT_CARD_PAYMENT) ?? null;
      if (!payment && !giftPayment) throw new ConflictException('No successful payment to refund.');
      const toPayment = payment ? Math.min(input.amount, remaining(payment)) : 0;
      const toGiftCard = input.amount - toPayment;
      const row = (paymentId: string, amount: number) =>
        tx.refund.create({
          data: {
            storeId: store.id,
            orderId,
            paymentId,
            amount,
            reason: input.reason ?? null,
            actorUserId: actor.id,
            idempotencyKey: input.idempotencyKey ?? null,
          },
        });
      const refund = payment && toPayment > 0 ? await row(payment.id, toPayment) : null;
      const giftRefund =
        giftPayment && toGiftCard > 0 ? await row(giftPayment.id, toGiftCard) : null;
      return {
        refund,
        payment,
        giftRefund,
        giftCardId: order.giftCardId,
        currency: order.currency,
      };
    });
    if (!pending) return this.get(store.id, orderId);

    const provider = pending.payment
      ? ((await this.storeGateways.forProviderName(store.id, pending.payment.provider)) ??
        this.providers.get(pending.payment.provider))
      : undefined;
    let result: Awaited<ReturnType<PaymentProvider['refund']>> | null = null;
    try {
      if (!pending.refund || !pending.payment) {
        // Nothing to send to a provider: the whole amount goes back to the gift card.
        result = { status: 'SUCCEEDED', providerRef: 'gift-card-only' };
      } else if (pending.payment.provider === MANUAL_PAYMENT) {
        // Collected outside the platform, so it is returned outside it too: record it only.
        result = { status: 'SUCCEEDED', providerRef: `manual-refund-${pending.refund.id}` };
      } else {
        if (!provider) throw new Error(`Provider ${pending.payment.provider} unavailable`);
        result = await provider.refund({
          providerRef: pending.payment.providerRef,
          providerPaymentId: pending.payment.providerPaymentId,
          // Only the card's share: any rest was booked to the gift card above.
          amount: pending.refund.amount,
          currency: pending.currency,
          idempotencyKey: `refund-${pending.refund.id}`,
          reverseTransfer: pending.payment.destinationAccountId !== null,
        });
      }
    } catch {
      result = null;
    }

    await this.tenantDb.run(store.id, async (tx) => {
      // Re-lock and re-read: concurrent refunds must not both restock the same units
      // (restock clamps to what is still un-restocked on the freshly read lines).
      await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${orderId}::uuid AND "storeId" = ${store.id}::uuid FOR UPDATE`;
      if (!result || result.status === 'FAILED') {
        await tx.refund.updateMany({
          where: {
            id: {
              in: [pending.refund?.id, pending.giftRefund?.id].filter((id) => id !== undefined),
            },
          },
          data: { status: 'FAILED', providerRef: result?.providerRef ?? null },
        });
        await this.lifecycle.event(
          tx,
          store.id,
          orderId,
          'refund_failed',
          'Refund failed at the payment provider.',
          { actorUserId: actor.id },
        );
        return;
      }
      if (pending.refund) {
        await tx.refund.update({
          where: { id: pending.refund.id },
          data: { status: result.status, providerRef: result.providerRef },
        });
      }
      if (pending.giftRefund && pending.giftCardId) {
        await this.giftCards.credit(
          tx,
          store.id,
          pending.giftCardId,
          pending.giftRefund.amount,
          'REFUNDED',
          { orderId, actorUserId: actor.id },
        );
        await tx.refund.update({
          where: { id: pending.giftRefund.id },
          data: { status: 'SUCCEEDED', providerRef: `gift-card-refund-${pending.giftRefund.id}` },
        });
      }
      const order = await this.find(tx, store.id, orderId);
      const refunded = committedRefunds(order);
      await tx.order.update({
        where: { id: orderId },
        data: {
          financialStatus: refunded >= paidAmount(order) ? 'REFUNDED' : 'PARTIALLY_REFUNDED',
        },
      });
      if (input.restock.length > 0) {
        await this.lifecycle.restock(
          tx,
          store.id,
          order.lines,
          new Map(input.restock.map((r) => [r.lineId, r.quantity])),
          'RETURN',
          actor.id,
          orderId,
        );
      }
      await this.reclaimPurchasedGiftCards(
        tx,
        store.id,
        order,
        refunded,
        creditItems ?? input.restock,
        actor.id,
      );
      const recorded = pending.refund ?? pending.giftRefund;
      if (recorded) {
        await this.lifecycle.issueCreditNote(tx, store.id, orderId, {
          id: recorded.id,
          amount: input.amount,
          reason: input.reason ?? null,
          items: creditItems ?? input.restock,
        });
      }
      await this.lifecycle.event(
        tx,
        store.id,
        orderId,
        'refunded',
        pending.giftRefund
          ? `Refunded ${input.amount} ${order.currency} (${pending.giftRefund.amount} to the gift card).`
          : `Refunded ${input.amount} ${order.currency}.`,
        {
          actorUserId: actor.id,
          data: {
            refundId: pending.refund?.id ?? pending.giftRefund?.id ?? null,
            reason: input.reason ?? null,
          },
        },
      );
      await this.webhooks.emitOrder(tx, store.id, 'refunds/created', orderId, {
        refund: { id: pending.refund?.id ?? pending.giftRefund?.id, amount: input.amount },
      });
      await this.audit.record(tx, {
        storeId: store.id,
        actorUserId: actor.id,
        action: 'order.refunded',
        entityType: 'order',
        entityId: orderId,
        data: { amount: input.amount },
        meta,
      });
      const shop = await tx.store.findUniqueOrThrow({ where: { id: store.id } });
      await this.outbox.enqueueEmail(
        tx,
        store.id,
        refundEmail(order.email, {
          storeName: shop.name,
          orderNumber: order.number,
          amount: input.amount,
          currency: order.currency,
        }),
      );
    });

    if (!result || result.status === 'FAILED') {
      throw new BadGatewayException('The payment provider could not process the refund.');
    }
    return this.get(store.id, orderId);
  }

  /**
   * A refund of an order that bought gift cards takes their value back from the cards, so the
   * buyer does not keep both the money and the card (audit MONEY-05). Refunds count against the
   * order's other value first, unless the refund names the gift card lines; what was already
   * spent cannot come back and is noted on the order for the merchant.
   */
  private async reclaimPurchasedGiftCards(
    tx: TenantTx,
    storeId: string,
    order: OrderWithDetail,
    refunded: number,
    items: { lineId: string; quantity: number }[],
    actorUserId: string,
  ): Promise<void> {
    const giftLines = order.lines.filter((l) => l.isGiftCard);
    if (giftLines.length === 0) return;
    const giftValue = giftLines.reduce((s, l) => s + l.unitPrice * l.quantity, 0);
    const named = items.reduce((s, i) => {
      const line = giftLines.find((l) => l.id === i.lineId);
      return s + (line ? line.unitPrice * Math.min(i.quantity, line.quantity) : 0);
    }, 0);
    const cards = await tx.giftCard.findMany({
      where: { storeId, sourceOrderId: order.id },
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    });
    if (cards.length === 0) return;
    const ids = cards.map((c) => c.id);
    const taken = await tx.giftCardTransaction.aggregate({
      where: { storeId, giftCardId: { in: ids }, orderId: order.id, kind: 'ADJUSTED' },
      _sum: { amount: true },
    });
    const alreadyTaken = -(taken._sum.amount ?? 0);
    const target = Math.min(giftValue, Math.max(named, refunded - (order.total - giftValue)));
    let due = target - alreadyTaken;
    if (due <= 0) return;
    let reclaimed = 0;
    for (const id of ids) {
      if (due <= 0) break;
      await tx.$queryRaw`SELECT id FROM "GiftCard" WHERE id = ${id}::uuid AND "storeId" = ${storeId}::uuid FOR UPDATE`;
      const card = await tx.giftCard.findFirstOrThrow({ where: { id, storeId } });
      const amount = Math.min(card.balance, due);
      if (amount <= 0) continue;
      await this.giftCards.apply(tx, card, -amount, 'ADJUSTED', {
        orderId: order.id,
        actorUserId,
        note: `Refund of order #${order.number}`,
      });
      due -= amount;
      reclaimed += amount;
    }
    await this.lifecycle.event(
      tx,
      storeId,
      order.id,
      'gift_card_reclaimed',
      due > 0
        ? `Took ${reclaimed} ${order.currency} back from the gift cards this order bought; ${due} ${order.currency} was already spent.`
        : `Took ${reclaimed} ${order.currency} back from the gift cards this order bought.`,
      { actorUserId, data: { reclaimed, alreadySpent: due } },
    );
  }

  async fulfill(
    store: StoreContext,
    orderId: string,
    input: z.output<typeof fulfillInputSchema>,
    actor: AuthUser,
    meta: RequestMeta,
  ): Promise<OrderDetail> {
    await this.tenantDb.run(store.id, (tx) =>
      this.fulfillInTx(tx, store, orderId, input, actor, meta),
    );
    return this.get(store.id, orderId);
  }

  private async fulfillInTx(
    tx: TenantTx,
    store: StoreContext,
    orderId: string,
    input: z.output<typeof fulfillInputSchema>,
    actor: Actor,
    meta: RequestMeta,
    memo: OriginMemo = {},
  ): Promise<void> {
    const order = await this.find(tx, store.id, orderId);
    if (order.status !== 'OPEN')
      throw new ConflictException('Only open (paid) orders can be fulfilled.');
    if (order.fulfillmentStatus === 'FULFILLED')
      throw new ConflictException('This order is already fulfilled.');
    await tx.fulfillment.create({
      data: {
        storeId: store.id,
        orderId,
        trackingCompany: input.trackingCompany ?? null,
        trackingNumber: input.trackingNumber ?? null,
        trackingUrl: input.trackingUrl ?? null,
        actorUserId: actor.id,
        // Marks the shipment as tracked from the start (see the "In transit" filter).
        deliveryUpdatedAt: new Date(),
      },
    });
    await tx.order.update({ where: { id: orderId }, data: { fulfillmentStatus: 'FULFILLED' } });
    await this.webhooks.emitOrder(tx, store.id, 'orders/fulfilled', orderId);
    await this.lifecycle.event(tx, store.id, orderId, 'fulfilled', 'Order fulfilled.', {
      actorUserId: actor.id,
    });
    await this.lifecycle.issueInvoice(tx, store.id, orderId);
    await this.audit.record(tx, {
      storeId: store.id,
      actorUserId: actor.id,
      action: 'order.fulfilled',
      entityType: 'order',
      entityId: orderId,
      meta,
    });
    if (input.notifyCustomer) {
      const { shop, origin } = await this.storeOrigin(tx, store.id, memo);
      await this.outbox.enqueueEmail(
        tx,
        store.id,
        shippingConfirmationEmail(order.email, {
          storeName: shop.name,
          orderNumber: order.number,
          trackingCompany: input.trackingCompany,
          trackingNumber: input.trackingNumber,
          trackingUrl: input.trackingUrl,
          statusUrl: `${origin}/orders/${this.urls.orderAccessToken(order.id)}`,
          brand: this.lifecycle.emailBrand(shop, origin),
        }),
      );
      await this.whatsapp.notify(tx, store.id, orderId, 'shipped');
    }
  }

  /**
   * A courier reported that it has the parcel: the order becomes fulfilled with this tracking,
   * as if the merchant had done it. The caller checked that the order is open and unfulfilled.
   */
  async fulfillByCourier(
    tx: TenantTx,
    storeId: string,
    orderId: string,
    input: z.output<typeof fulfillInputSchema>,
  ): Promise<string> {
    await this.fulfillInTx(
      tx,
      courierStore(storeId),
      orderId,
      input,
      { id: null },
      {
        ipAddress: null,
        userAgent: 'courier update',
      },
    );
    const shipment = await tx.fulfillment.findFirstOrThrow({
      where: { orderId, storeId },
      orderBy: { createdAt: 'desc' },
      select: { id: true },
    });
    return shipment.id;
  }

  /** A courier reported where the parcel is. True when the shipment changed. */
  deliveryByCourier(
    tx: TenantTx,
    storeId: string,
    orderId: string,
    fulfillmentId: string,
    input: z.output<typeof deliveryUpdateInputSchema>,
  ): Promise<boolean> {
    return this.updateDeliveryInTx(
      tx,
      courierStore(storeId),
      orderId,
      fulfillmentId,
      input,
      { id: null },
      { ipAddress: null, userAgent: 'courier update' },
    );
  }

  /** The merchant has the cash for a cash-on-delivery order. */
  async recordCashCollected(
    store: StoreContext,
    orderId: string,
    actor: AuthUser,
    meta: RequestMeta,
  ): Promise<OrderDetail> {
    await this.tenantDb.run(store.id, async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${orderId}::uuid AND "storeId" = ${store.id}::uuid FOR UPDATE`;
      const order = await this.find(tx, store.id, orderId);
      if (
        order.paymentProvider !== CASH_ON_DELIVERY ||
        order.status !== 'OPEN' ||
        order.financialStatus !== 'PENDING'
      ) {
        throw new ConflictException('This order is not waiting for cash on delivery.');
      }
      await this.lifecycle.recordCashCollected(tx, store.id, order, actor.id);
      await this.audit.record(tx, {
        storeId: store.id,
        actorUserId: actor.id,
        action: 'order.cash_collected',
        entityType: 'order',
        entityId: orderId,
        data: { amount: order.total - order.giftCardAmount },
        meta,
      });
    });
    return this.get(store.id, orderId);
  }

  /** The merchant reports where a shipment is: out for delivery, delivered or returned. */
  async updateDelivery(
    store: StoreContext,
    orderId: string,
    fulfillmentId: string,
    input: z.output<typeof deliveryUpdateInputSchema>,
    actor: AuthUser,
    meta: RequestMeta,
  ): Promise<OrderDetail> {
    await this.tenantDb.run(store.id, (tx) =>
      this.updateDeliveryInTx(tx, store, orderId, fulfillmentId, input, actor, meta),
    );
    return this.get(store.id, orderId);
  }

  private async updateDeliveryInTx(
    tx: TenantTx,
    store: StoreContext,
    orderId: string,
    fulfillmentId: string,
    input: z.output<typeof deliveryUpdateInputSchema>,
    actor: Actor,
    meta: RequestMeta,
    memo: OriginMemo = {},
  ): Promise<boolean> {
    const order = await this.find(tx, store.id, orderId);
    const fulfillment = await tx.fulfillment.findFirst({
      where: { id: fulfillmentId, orderId, storeId: store.id },
    });
    if (!fulfillment) throw new NotFoundException('Shipment not found.');
    // A cancelled order (for example after a return to origin) must not email "delivered".
    if (order.status === 'CANCELLED') {
      throw new ConflictException('This order is cancelled; its shipment status is final.');
    }
    if (fulfillment.deliveryStatus === input.status) return false;
    const now = new Date();
    await tx.fulfillment.update({
      where: { id: fulfillment.id },
      data: {
        deliveryStatus: input.status,
        deliveredAt: input.status === 'DELIVERED' ? now : null,
        deliveryUpdatedAt: now,
      },
    });
    const label = DELIVERY_LABELS[input.status];
    await this.lifecycle.event(
      tx,
      store.id,
      orderId,
      `delivery_${input.status.toLowerCase()}`,
      `Shipment ${label.toLowerCase()}.`,
      { actorUserId: actor.id },
    );
    await this.audit.record(tx, {
      storeId: store.id,
      actorUserId: actor.id,
      action: 'order.delivery_updated',
      entityType: 'order',
      entityId: orderId,
      data: { fulfillmentId, status: input.status },
      meta,
    });
    if (
      input.notifyCustomer &&
      (input.status === 'OUT_FOR_DELIVERY' || input.status === 'DELIVERED')
    ) {
      const { shop, origin } = await this.storeOrigin(tx, store.id, memo);
      await this.outbox.enqueueEmail(
        tx,
        store.id,
        deliveryUpdateEmail(order.email, {
          storeName: shop.name,
          orderNumber: order.number,
          status: input.status,
          statusUrl: `${origin}/orders/${this.urls.orderAccessToken(order.id)}`,
          brand: this.lifecycle.emailBrand(shop, origin),
        }),
      );
      await this.whatsapp.notify(
        tx,
        store.id,
        orderId,
        input.status === 'DELIVERED' ? 'delivered' : 'out_for_delivery',
      );
    }
    return true;
  }

  /** The store and its storefront origin for customer emails, read once per bulk run. */
  private async storeOrigin(tx: TenantTx, storeId: string, memo: OriginMemo) {
    if (!memo.value) {
      const shop = await tx.store.findUniqueOrThrow({ where: { id: storeId } });
      const primary = await tx.domain.findFirst({
        where: { storeId, isPrimary: true, verifiedAt: { not: null } },
      });
      memo.value = { shop, origin: this.urls.storefrontOrigin(shop.subdomain, primary?.hostname) };
    }
    return memo.value;
  }

  async setTags(
    store: StoreContext,
    orderId: string,
    tags: string[],
    actor: AuthUser,
    meta: RequestMeta,
  ): Promise<OrderDetail> {
    await this.tenantDb.run(store.id, async (tx) => {
      await this.find(tx, store.id, orderId);
      await this.changeTagsInTx(tx, store, orderId, () => tags, actor, meta);
    });
    return this.get(store.id, orderId);
  }

  /**
   * Rewrites an order's tags from its current ones under the row lock, so a bulk run and an
   * edit on the order page cannot overwrite each other. Returns false when nothing changed.
   */
  private async changeTagsInTx(
    tx: TenantTx,
    store: StoreContext,
    orderId: string,
    change: (current: string[]) => string[],
    actor: AuthUser,
    meta: RequestMeta,
  ): Promise<boolean> {
    const [row] = await tx.$queryRaw<{ tags: string[] }[]>`
      SELECT tags FROM "Order" WHERE id = ${orderId}::uuid AND "storeId" = ${store.id}::uuid FOR UPDATE`;
    if (!row) throw new NotFoundException('Order not found.');
    const tags = change(row.tags);
    if (tags.length > 30) throw new BadRequestException('Up to 30 tags.');
    if (tags.length === row.tags.length && tags.every((t, i) => t === row.tags[i])) return false;
    await tx.order.update({ where: { id: orderId }, data: { tags } });
    await this.audit.record(tx, {
      storeId: store.id,
      actorUserId: actor.id,
      action: 'order.tagged',
      entityType: 'order',
      entityId: orderId,
      data: { tags },
      meta,
    });
    return true;
  }

  /** A staff note on the order's timeline (never shown to the customer). */
  async addComment(
    store: StoreContext,
    orderId: string,
    message: string,
    actor: AuthUser,
  ): Promise<OrderDetail> {
    await this.tenantDb.run(store.id, async (tx) => {
      await this.find(tx, store.id, orderId);
      await this.lifecycle.event(tx, store.id, orderId, 'comment', message, {
        actorUserId: actor.id,
      });
    });
    return this.get(store.id, orderId);
  }

  /**
   * One action over many orders. Each order is handled on its own: one that does not qualify
   * (already shipped, not paid, nothing shipped yet) is skipped with the reason.
   */
  async bulk(
    store: StoreContext,
    input: z.output<typeof orderBulkInputSchema>,
    actor: AuthUser,
    meta: RequestMeta,
  ): Promise<OrderBulkResult> {
    const orders = await this.tenantDb.run(store.id, (tx) =>
      tx.order.findMany({
        where: { storeId: store.id, id: { in: input.orderIds } },
        select: {
          id: true,
          number: true,
          fulfillments: {
            select: { id: true, deliveryStatus: true },
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
        },
        orderBy: { number: 'asc' },
      }),
    );
    const skipped: OrderBulkResult['skipped'] = [];
    const tags = input.tag ?? [];
    // Store and storefront origin are read once for the whole run, not per order.
    const memo: OriginMemo = {};
    let updated = 0;
    for (const order of orders) {
      try {
        // One transaction per order: one that fails is skipped without undoing the others.
        const changed = await this.tenantDb.run(store.id, async (tx): Promise<string | true> => {
          switch (input.action) {
            case 'fulfill':
              await this.fulfillInTx(
                tx,
                store,
                order.id,
                { notifyCustomer: input.notifyCustomer },
                actor,
                meta,
                memo,
              );
              return true;
            case 'deliver': {
              const shipment = order.fulfillments[0];
              if (!shipment) return 'Not shipped yet.';
              const done = await this.updateDeliveryInTx(
                tx,
                store,
                order.id,
                shipment.id,
                { status: 'DELIVERED', notifyCustomer: input.notifyCustomer },
                actor,
                meta,
                memo,
              );
              return done || 'Already delivered.';
            }
            case 'addTag':
            case 'removeTag': {
              const done = await this.changeTagsInTx(
                tx,
                store,
                order.id,
                (current) =>
                  input.action === 'addTag'
                    ? [...new Set([...current, ...tags])]
                    : current.filter((t) => !tags.includes(t)),
                actor,
                meta,
              );
              return done || (input.action === 'addTag' ? 'Already tagged.' : 'Not tagged.');
            }
          }
        });
        if (changed === true) updated++;
        else skipped.push({ number: order.number, reason: changed });
      } catch (error) {
        if (error instanceof ConflictException || error instanceof BadRequestException) {
          skipped.push({ number: order.number, reason: error.message });
          continue;
        }
        throw error;
      }
    }
    return { updated, skipped };
  }

  async cancel(
    store: StoreContext,
    orderId: string,
    input: z.output<typeof cancelOrderInputSchema>,
    actor: AuthUser,
    meta: RequestMeta,
  ): Promise<OrderDetail> {
    const order = await this.get(store.id, orderId);
    if (order.status === 'CANCELLED')
      throw new ConflictException('This order is already cancelled.');
    // A shipment that came back (returned to origin) can still be cancelled and restocked.
    const allReturned =
      order.fulfillments.length > 0 &&
      order.fulfillments.every((f) => f.deliveryStatus === 'RETURNED');
    if (order.fulfillmentStatus === 'FULFILLED' && !allReturned) {
      throw new ConflictException('Fulfilled orders cannot be cancelled. Issue a refund instead.');
    }
    if (input.refund && order.refundableAmount > 0) {
      await this.refund(
        store,
        orderId,
        { amount: order.refundableAmount, reason: 'Order cancelled', restock: [] },
        actor,
        meta,
      );
    }
    await this.tenantDb.run(store.id, async (tx) => {
      const cancelled = await this.lifecycle.cancelInTx(tx, store.id, orderId, {
        reason: input.reason.toLowerCase(),
        restock: input.restock,
        actorUserId: actor.id,
      });
      await this.audit.record(tx, {
        storeId: store.id,
        actorUserId: actor.id,
        action: 'order.cancelled',
        entityType: 'order',
        entityId: orderId,
        data: { reason: input.reason, refunded: input.refund },
        meta,
      });
      const shop = await tx.store.findUniqueOrThrow({ where: { id: store.id } });
      await this.outbox.enqueueEmail(
        tx,
        store.id,
        orderCancelledEmail(cancelled.email, {
          storeName: shop.name,
          orderNumber: cancelled.number,
        }),
      );
      await this.whatsapp.notify(tx, store.id, orderId, 'cancelled');
    });
    return this.get(store.id, orderId);
  }

  private async find(tx: TenantTx, storeId: string, orderId: string): Promise<OrderWithDetail> {
    const order = await tx.order.findFirst({
      where: { id: orderId, storeId },
      include: detailInclude,
    });
    if (!order) throw new NotFoundException('Order not found.');
    return order;
  }

  private toDetail(order: OrderWithDetail): OrderDetail {
    return {
      ...toListItem({
        ...order,
        customer: order.customer ? { name: order.customer.name } : null,
        // The list shows the latest shipment; the detail loads them oldest first.
        fulfillments: order.fulfillments.toReversed(),
      }),
      subtotal: order.subtotal,
      discountTotal: order.discountTotal,
      shippingTotal: order.shippingTotal,
      taxTotal: order.taxTotal,
      taxesIncluded: order.taxesIncluded,
      buyerGstin: order.buyerGstin,
      buyerLegalName: order.buyerLegalName,
      giftCardAmount: order.giftCardAmount,
      discountCode: order.discountCode,
      shippingMethod: order.shippingMethod,
      shippingAddress: order.shippingAddress as OrderDetail['shippingAddress'],
      note: order.note,
      paidAt: order.paidAt?.toISOString() ?? null,
      cancelledAt: order.cancelledAt?.toISOString() ?? null,
      cancelReason: order.cancelReason,
      customer: order.customer,
      lines: order.lines.map((l) => ({
        id: l.id,
        productId: l.productId,
        variantId: l.variantId,
        title: l.title,
        variantTitle: l.variantTitle,
        sku: l.sku,
        unitPrice: l.unitPrice,
        quantity: l.quantity,
        discountTotal: l.discountTotal,
        total: l.unitPrice * l.quantity - l.discountTotal,
        restockedQuantity: l.restockedQuantity,
        restockable: l.stockReserved ? l.quantity - l.restockedQuantity : 0,
        ...lineExtras(l),
      })),
      payments: order.payments.map((p) => ({
        id: p.id,
        provider: p.provider,
        amount: p.amount,
        status: p.status,
        createdAt: p.createdAt.toISOString(),
      })),
      refunds: order.refunds.map((r) => ({
        id: r.id,
        amount: r.amount,
        reason: r.reason,
        status: r.status,
        createdAt: r.createdAt.toISOString(),
      })),
      disputes: order.disputes.map((d) => toDisputeDto(d, order.number)),
      fulfillments: order.fulfillments.map((f) => ({
        id: f.id,
        trackingCompany: f.trackingCompany,
        trackingNumber: f.trackingNumber,
        trackingUrl: f.trackingUrl,
        deliveryStatus: f.deliveryStatus,
        deliveredAt: f.deliveredAt?.toISOString() ?? null,
        createdAt: f.createdAt.toISOString(),
      })),
      events: order.events.map((e) => ({
        id: e.id,
        type: e.type,
        message: e.message,
        createdAt: e.createdAt.toISOString(),
      })),
      refundableAmount: Math.max(0, paidAmount(order) - committedRefunds(order)),
      cashOnDelivery: order.paymentProvider === CASH_ON_DELIVERY,
      returns: order.returns.map((r) => toReturnDto(r, order)),
    };
  }
}

export function toDisputeDto(d: DisputeRow, orderNumber: number): DisputeDto {
  return {
    id: d.id,
    orderId: d.orderId,
    orderNumber,
    amount: d.amount,
    currency: d.currency,
    reason: d.reason,
    status: d.status,
    evidenceDueBy: d.evidenceDueBy?.toISOString() ?? null,
    createdAt: d.createdAt.toISOString(),
  };
}

const DELIVERY_LABELS: Record<z.output<typeof deliveryUpdateInputSchema>['status'], string> = {
  IN_TRANSIT: 'In transit',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Delivered',
  RETURNED: 'Returned to origin',
};
