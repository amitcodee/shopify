import { ConflictException, Inject, Injectable, Logger } from '@nestjs/common';
import type { OrderLine, Prisma, PrismaClient, TenantTx } from '@repo/db';
import { DiscountRules } from '../commerce/commerce-rules.js';
import { PLATFORM_DB, TenantDb } from '../database/database.module.js';
import { allocate, changeLevel, defaultLocation } from '../catalog/inventory-levels.js';
import { refreshBundlesContaining } from '../catalog/bundles.js';
import { type BundleSnapshot, parseBundleSnapshot } from './line-extras.js';
import { GiftCardLedger } from '../gift-cards/gift-card-ledger.js';
import { WebhookEmitter } from '../webhooks/webhooks.service.js';
import { OutboxService } from '../outbox/outbox.service.js';
import { addressSchema, formatMoney, parseLineProperties, parseTheme } from '@repo/contracts';
import { MediaUrls } from '../storage/storage.module.js';
import type { EmailBrand } from '../outbox/templates.js';
import {
  codConfirmationEmail,
  disputeEmail,
  giftCardIssuedEmail,
  merchantNewOrderEmail,
  merchantOrderCancelledEmail,
  orderCancelledEmail,
  orderConfirmationEmail,
  type OrderEmailData,
} from '../outbox/templates.js';
import type { DisputeUpdate } from '../payments/payment-provider.js';
import { ShippingNotifier } from '../shipping/shipping-notifier.js';
import { WhatsappNotifier } from '../whatsapp/whatsapp-notifier.js';
import { StoreUrls } from './store-urls.js';
import { TaxInvoiceIssuer } from './tax-invoices.js';

type OrderWithLines = Prisma.OrderGetPayload<{ include: { lines: true } }>;

const COUNTRY_NAMES = new Intl.DisplayNames(['en'], { type: 'region' });
/** "IN" -> "India" for addresses in emails (the code itself when unknown). */
function countryName(code: string): string {
  try {
    return COUNTRY_NAMES.of(code) ?? code;
  } catch {
    return code;
  }
}

export interface PaidOutcome {
  amount: number;
  currency: string;
  providerPaymentId: string | null;
}

/**
 * Order state transitions shared by checkout, payment webhooks, the admin, and background
 * jobs. Every transition runs inside a tenant transaction and writes an order event.
 */
/** Provider name of payments collected outside the platform (see markPaidManually). */
export const MANUAL_PAYMENT = 'manual';
/** Order.paymentProvider of orders the shopper pays in cash when they are delivered. */
export const CASH_ON_DELIVERY = 'cod';
/** Hours a shopper has to confirm a cash-on-delivery order before it is cancelled. */
export const COD_CONFIRMATION_HOURS = 12;
/** Provider name of the part of an order paid with a gift card (settled at checkout). */
export const GIFT_CARD_PAYMENT = 'gift_card';

/**
 * Locks the variants' rows in id order before any stock changes, so a checkout and a
 * cancel/restock over the same variants always queue instead of deadlocking (audit DB-10).
 */
async function lockVariants(tx: TenantTx, storeId: string, variantIds: string[]): Promise<void> {
  const ids = [...new Set(variantIds)].sort();
  if (ids.length < 2) return;
  await tx.$queryRaw`
    SELECT id FROM "ProductVariant"
    WHERE id = ANY(${ids}::uuid[]) AND "storeId" = ${storeId}::uuid
    ORDER BY id FOR NO KEY UPDATE`;
}

@Injectable()
export class OrderLifecycle {
  private readonly logger = new Logger(OrderLifecycle.name);

  constructor(
    private readonly tenantDb: TenantDb,
    private readonly outbox: OutboxService,
    private readonly urls: StoreUrls,
    private readonly discounts: DiscountRules,
    private readonly giftCards: GiftCardLedger,
    private readonly webhooks: WebhookEmitter,
    @Inject(PLATFORM_DB) private readonly platformDb: PrismaClient,
    private readonly invoices: TaxInvoiceIssuer,
    private readonly media: MediaUrls,
    private readonly whatsapp: WhatsappNotifier,
    private readonly shipping: ShippingNotifier,
  ) {}

  /**
   * Issues the GST invoice when the store is registered (paid, or first shipped for cash on
   * delivery). Does nothing for unregistered stores or orders that already have one.
   */
  /** A refund on an invoiced order gets a GST credit note (and a timeline entry). */
  async issueCreditNote(
    tx: TenantTx,
    storeId: string,
    orderId: string,
    refund: {
      id: string;
      amount: number;
      reason: string | null;
      items?: { lineId: string; quantity: number }[];
    },
  ): Promise<void> {
    const note = await this.invoices.issueCreditNote(tx, storeId, orderId, refund);
    if (note) {
      await this.event(
        tx,
        storeId,
        orderId,
        'credit_note_issued',
        `Credit note ${note.number} issued.`,
      );
    }
  }

  async issueInvoice(tx: TenantTx, storeId: string, orderId: string): Promise<void> {
    const { invoice, created } = await this.invoices.issueNew(tx, storeId, orderId);
    if (invoice && created) {
      await this.event(
        tx,
        storeId,
        orderId,
        'invoice_issued',
        `Tax invoice ${invoice.number} issued.`,
      );
    }
  }

  async event(
    tx: TenantTx,
    storeId: string,
    orderId: string,
    type: string,
    message: string,
    extra: { actorUserId?: string | null; data?: Prisma.InputJsonValue } = {},
  ): Promise<void> {
    await tx.orderEvent.create({
      data: {
        storeId,
        orderId,
        type,
        message,
        actorUserId: extra.actorUserId ?? null,
        data: extra.data,
      },
    });
  }

  /** Next sequential order number for the store (first order is #1001). */
  async allocateOrderNumber(tx: TenantTx, storeId: string): Promise<number> {
    const [counter] = await tx.$queryRaw<{ number: number }[]>`
      INSERT INTO "OrderCounter" ("storeId", "next") VALUES (${storeId}::uuid, 1002)
      ON CONFLICT ("storeId") DO UPDATE SET "next" = "OrderCounter"."next" + 1
      RETURNING "next" - 1 AS number`;
    if (!counter) throw new Error('Could not allocate an order number');
    return counter.number;
  }

  /**
   * Takes stock for an order's lines with atomic conditional decrements, so concurrent
   * checkouts can never oversell. A bundle line takes its components' stock instead (recorded
   * on the line so restocks return it); bundles sharing those components are then recomputed.
   */
  async reserveStock(
    tx: TenantTx,
    storeId: string,
    orderId: string,
    lines: Pick<OrderLine, 'id' | 'variantId' | 'title' | 'quantity' | 'stockReserved'>[],
  ): Promise<void> {
    const reserved = lines.filter((l) => l.stockReserved && l.variantId);
    const parts = await tx.bundleComponent.findMany({
      where: { storeId, bundleVariantId: { in: reserved.map((l) => l.variantId!) } },
      orderBy: { componentVariantId: 'asc' },
      include: {
        component: {
          select: {
            title: true,
            sku: true,
            trackInventory: true,
            product: { select: { title: true } },
          },
        },
      },
    });
    const byBundle = new Map<string, typeof parts>();
    for (const part of parts) {
      byBundle.set(part.bundleVariantId, [...(byBundle.get(part.bundleVariantId) ?? []), part]);
    }
    await lockVariants(
      tx,
      storeId,
      reserved.flatMap((l) =>
        byBundle.has(l.variantId!)
          ? byBundle.get(l.variantId!)!.map((p) => p.componentVariantId)
          : [l.variantId!],
      ),
    );
    const touched = new Set<string>();
    for (const line of reserved) {
      const variantId = line.variantId!;
      const components = byBundle.get(variantId);
      if (!components) {
        const locationId = await this.takeStock(
          tx,
          storeId,
          orderId,
          variantId,
          line.quantity,
          line.title,
        );
        await tx.orderLine.update({ where: { id: line.id }, data: { locationId } });
        touched.add(variantId);
        continue;
      }
      const snapshot: BundleSnapshot[] = [];
      for (const part of components) {
        if (!part.component.trackInventory) continue;
        const locationId = await this.takeStock(
          tx,
          storeId,
          orderId,
          part.componentVariantId,
          part.quantity * line.quantity,
          line.title,
        );
        touched.add(part.componentVariantId);
        snapshot.push({
          variantId: part.componentVariantId,
          title: `${part.component.product.title}${part.component.title === 'Default' ? '' : ` — ${part.component.title}`}`,
          sku: part.component.sku,
          quantity: part.quantity,
          locationId,
        });
      }
      await tx.orderLine.update({
        where: { id: line.id },
        data: {
          components: snapshot as unknown as Prisma.InputJsonValue,
          locationId: snapshot[0]?.locationId ?? null,
        },
      });
    }
    await refreshBundlesContaining(tx, storeId, touched);
  }

  /** One conditional decrement plus its location allocation and ledger entry. */
  private async takeStock(
    tx: TenantTx,
    storeId: string,
    orderId: string,
    variantId: string,
    quantity: number,
    title: string,
  ): Promise<string> {
    const rows = await tx.$queryRaw<{ inventoryQuantity: number }[]>`
      UPDATE "ProductVariant"
      SET "inventoryQuantity" = "inventoryQuantity" - ${quantity}, "updatedAt" = now()
      WHERE id = ${variantId}::uuid AND "storeId" = ${storeId}::uuid
        AND ("inventoryQuantity" >= ${quantity} OR "allowBackorder")
      RETURNING "inventoryQuantity"`;
    const row = rows[0];
    if (!row) throw new ConflictException(`${title} just sold out. Please review your cart.`);
    const locationId = await allocate(tx, storeId, variantId, quantity);
    await tx.inventoryAdjustment.create({
      data: {
        storeId,
        variantId,
        delta: -quantity,
        quantityAfter: row.inventoryQuantity,
        reason: 'ORDER',
        referenceId: orderId,
        locationId,
      },
    });
    return locationId;
  }

  /** Returns reserved/sold units to stock for the given lines (quantities default to the rest). */
  async restock(
    tx: TenantTx,
    storeId: string,
    lines: OrderLine[],
    quantities: Map<string, number> | null,
    reason: 'ORDER_CANCELLED' | 'RETURN',
    actorUserId: string | null,
    orderId: string,
  ): Promise<void> {
    await lockVariants(
      tx,
      storeId,
      lines
        .filter((l) => l.stockReserved && l.variantId)
        .flatMap((l) => {
          const parts = parseBundleSnapshot(l.components);
          return parts.length > 0 ? parts.map((c) => c.variantId) : [l.variantId!];
        }),
    );
    const touched = new Set<string>();
    for (const line of lines) {
      if (!line.stockReserved || !line.variantId) continue;
      const remaining = line.quantity - line.restockedQuantity;
      const qty = Math.min(remaining, quantities ? (quantities.get(line.id) ?? 0) : remaining);
      if (qty <= 0) continue;
      const components = parseBundleSnapshot(line.components);
      const returns =
        components.length > 0
          ? components.map((c) => ({
              variantId: c.variantId,
              qty: qty * c.quantity,
              locationId: c.locationId,
            }))
          : [{ variantId: line.variantId, qty, locationId: line.locationId }];
      for (const item of returns) {
        await this.putBack(
          tx,
          storeId,
          item.variantId,
          item.qty,
          item.locationId,
          reason,
          actorUserId,
          orderId,
        );
        touched.add(item.variantId);
      }
      await tx.orderLine.update({
        where: { id: line.id },
        data: { restockedQuantity: { increment: qty } },
      });
    }
    await refreshBundlesContaining(tx, storeId, touched);
  }

  private async putBack(
    tx: TenantTx,
    storeId: string,
    variantId: string,
    qty: number,
    lineLocationId: string | null,
    reason: 'ORDER_CANCELLED' | 'RETURN',
    actorUserId: string | null,
    orderId: string,
  ): Promise<void> {
    const updated = await tx.$queryRaw<{ inventoryQuantity: number }[]>`
      UPDATE "ProductVariant" SET "inventoryQuantity" = "inventoryQuantity" + ${qty}, "updatedAt" = now()
      WHERE id = ${variantId}::uuid AND "storeId" = ${storeId}::uuid AND "trackInventory"
      RETURNING "inventoryQuantity"`;
    const row = updated[0];
    if (!row) return;
    // Back to where it was taken from (or the default location for older orders).
    const locationId = lineLocationId ?? (await defaultLocation(tx, storeId)).id;
    await changeLevel(tx, storeId, variantId, locationId, qty);
    await tx.inventoryAdjustment.create({
      data: {
        storeId,
        variantId,
        delta: qty,
        quantityAfter: row.inventoryQuantity,
        reason,
        actorUserId,
        referenceId: orderId,
        locationId,
      },
    });
  }

  /**
   * Locks an order for a status change: its payments first, then the order row, the same order
   * markPaid takes them in (Payment, then Order), so a cancel and a late capture queue instead
   * of deadlocking (audit REGRESSION-02).
   */
  async lockOrderForChange(tx: TenantTx, storeId: string, orderId: string): Promise<void> {
    await tx.$queryRaw`SELECT id FROM "Payment" WHERE "orderId" = ${orderId}::uuid AND "storeId" = ${storeId}::uuid ORDER BY id FOR UPDATE`;
    await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${orderId}::uuid AND "storeId" = ${storeId}::uuid FOR UPDATE`;
  }

  /** Cancels an order inside the caller's transaction (idempotent). */
  async cancelInTx(
    tx: TenantTx,
    storeId: string,
    orderId: string,
    options: { reason: string; restock: boolean; actorUserId: string | null },
  ): Promise<OrderWithLines> {
    // Under the locks a concurrent cancel (or payment) has finished before we read the status.
    await this.lockOrderForChange(tx, storeId, orderId);
    const order = await tx.order.findFirstOrThrow({
      where: { id: orderId, storeId },
      include: { lines: true },
    });
    if (order.status === 'CANCELLED') return order;
    // Lock order below matches checkout (discount code, then stock, then gift card) so the two
    // cannot deadlock (audit REGRESSION-04).
    // An open order redeemed its discount code (paid or COD confirmed); give the use back. An
    // unpaid one only held it, and the hold ends with the PENDING_PAYMENT status.
    if (order.status === 'OPEN' && order.discountCode) {
      await this.discounts.release(tx, storeId, order.discountCode);
    }
    if (options.restock) {
      await this.restock(
        tx,
        storeId,
        order.lines,
        null,
        'ORDER_CANCELLED',
        options.actorUserId,
        orderId,
      );
    }
    await tx.payment.updateMany({
      where: { orderId, storeId, status: 'PENDING' },
      data: { status: 'CANCELLED' },
    });
    // An unpaid order hands its gift card reservation back.
    if (order.financialStatus === 'PENDING' && order.giftCardId && order.giftCardAmount > 0) {
      await this.giftCards.credit(tx, storeId, order.giftCardId, order.giftCardAmount, 'RESTORED', {
        orderId,
        actorUserId: options.actorUserId,
      });
      await tx.payment.updateMany({
        where: { orderId, storeId, provider: GIFT_CARD_PAYMENT, status: 'SUCCEEDED' },
        data: { status: 'CANCELLED' },
      });
    }
    const updated = await tx.order.update({
      where: { id: orderId },
      data: {
        status: 'CANCELLED',
        cancelledAt: new Date(),
        cancelReason: options.reason,
        expiresAt: null,
        financialStatus: order.financialStatus === 'PENDING' ? 'VOIDED' : order.financialStatus,
      },
      include: { lines: true },
    });
    await this.webhooks.emitOrder(tx, storeId, 'orders/cancelled', orderId);
    await this.event(tx, storeId, orderId, 'cancelled', `Order cancelled (${options.reason}).`, {
      actorUserId: options.actorUserId,
      data: { restocked: options.restock },
    });
    const note = await this.invoices.creditCancelledOrder(
      tx,
      storeId,
      orderId,
      `Order cancelled (${options.reason})`,
    );
    if (note) {
      await this.event(
        tx,
        storeId,
        orderId,
        'credit_note_issued',
        `Credit note ${note.number} issued.`,
      );
    }
    return updated;
  }

  /**
   * Mirrors a provider dispute (chargeback) onto the order: upserts the Dispute, and on every
   * status change writes a timeline event and emails the store. Idempotent per status.
   */
  /**
   * Settles a refund the provider first accepted as pending. A failed one no longer counts: the
   * order's refund status is recomputed and its GST credit note is cancelled (its number stays
   * used). Restocked items stay in stock; the timeline says so.
   */
  async applyRefundStatus(
    storeId: string,
    paymentId: string,
    refundRef: string,
    status: 'SUCCEEDED' | 'FAILED',
  ): Promise<void> {
    await this.tenantDb.run(storeId, async (tx) => {
      const refund = await tx.refund.findFirst({
        where: { storeId, paymentId, providerRef: refundRef },
      });
      // Pending refunds settle either way; a settled one can still fail later (Stripe), never
      // the reverse.
      if (!refund || refund.status === status) return;
      if (refund.status === 'FAILED' || (refund.status === 'SUCCEEDED' && status !== 'FAILED')) {
        return;
      }
      await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${refund.orderId}::uuid AND "storeId" = ${storeId}::uuid FOR UPDATE`;
      await tx.refund.update({ where: { id: refund.id }, data: { status } });
      const order = await tx.order.findUniqueOrThrow({
        where: { id: refund.orderId },
        select: { currency: true },
      });
      const amount = formatMoney(refund.amount, order.currency);
      if (status === 'SUCCEEDED') {
        await this.event(
          tx,
          storeId,
          refund.orderId,
          'refund_settled',
          `Refund of ${amount} completed.`,
          {
            data: { refundId: refund.id },
          },
        );
        return;
      }

      const [paid, refunds] = await Promise.all([
        tx.payment.aggregate({
          where: { storeId, orderId: refund.orderId, status: 'SUCCEEDED' },
          _sum: { amount: true },
        }),
        tx.refund.aggregate({
          where: { storeId, orderId: refund.orderId, status: { not: 'FAILED' } },
          _sum: { amount: true },
        }),
      ]);
      const refunded = refunds._sum.amount ?? 0;
      await tx.order.update({
        where: { id: refund.orderId },
        data: {
          financialStatus:
            refunded <= 0
              ? 'PAID'
              : refunded >= (paid._sum.amount ?? 0)
                ? 'REFUNDED'
                : 'PARTIALLY_REFUNDED',
        },
      });
      const cancelled = await tx.creditNote.updateMany({
        where: { storeId, refundId: refund.id, cancelledAt: null },
        data: { cancelledAt: new Date() },
      });
      const note =
        cancelled.count > 0
          ? await tx.creditNote.findFirst({
              where: { storeId, refundId: refund.id },
              select: { number: true },
            })
          : null;
      await this.event(
        tx,
        storeId,
        refund.orderId,
        'refund_failed',
        `Refund of ${amount} failed at the payment provider${note ? `; credit note ${note.number} was cancelled` : ''}. The customer was not paid back. Items already restocked stay in stock. Refund again, or pay the customer another way.`,
        { data: { refundId: refund.id } },
      );
    });
  }

  async applyDispute(storeId: string, paymentId: string, update: DisputeUpdate): Promise<void> {
    await this.tenantDb.run(storeId, async (tx) => {
      const payment = await tx.payment.findUniqueOrThrow({
        where: { id: paymentId },
        include: { order: true },
      });
      const existing = await tx.dispute.findUnique({
        where: {
          provider_providerDisputeId: { provider: payment.provider, providerDisputeId: update.id },
        },
      });
      if (existing?.status === update.status) return;
      const fields = {
        amount: update.amount,
        currency: update.currency,
        reason: update.reason,
        status: update.status,
        evidenceDueBy: update.evidenceDueBy,
      };
      if (existing) {
        await tx.dispute.update({ where: { id: existing.id }, data: fields });
      } else {
        await tx.dispute.create({
          data: {
            storeId,
            orderId: payment.orderId,
            paymentId,
            provider: payment.provider,
            providerDisputeId: update.id,
            ...fields,
          },
        });
      }

      const amount = formatMoney(update.amount, update.currency);
      const message =
        update.status === 'WON'
          ? `Chargeback of ${amount} resolved in your favour.`
          : update.status === 'LOST'
            ? `Chargeback of ${amount} lost: the funds were returned to the customer.`
            : update.status === 'UNDER_REVIEW'
              ? `Chargeback of ${amount} is under review by the card network.`
              : `Chargeback of ${amount} opened${update.reason ? ` (${update.reason.replaceAll('_', ' ')})` : ''}. Respond with evidence in your payment provider's dashboard${update.evidenceDueBy ? ` by ${update.evidenceDueBy.toISOString().slice(0, 10)}` : ''}.`;
      await this.event(
        tx,
        storeId,
        payment.orderId,
        `dispute_${update.status.toLowerCase()}`,
        message,
        {
          data: { disputeId: update.id, amount: update.amount, status: update.status },
        },
      );
      const store = await tx.store.findUniqueOrThrow({ where: { id: storeId } });
      await this.outbox.enqueueEmail(
        tx,
        storeId,
        disputeEmail(store.contactEmail, {
          storeName: store.name,
          orderNumber: payment.order.number,
          message,
          orderUrl: this.urls.adminOrderUrl(storeId, payment.orderId),
        }),
      );
    });
  }

  /** Applies a verified "payment succeeded" from the provider. Idempotent. */
  async markPaid(storeId: string, paymentId: string, outcome: PaidOutcome): Promise<void> {
    await this.tenantDb.run(storeId, async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Payment" WHERE id = ${paymentId}::uuid FOR UPDATE`;
      const payment = await tx.payment.findUniqueOrThrow({
        where: { id: paymentId },
        include: { order: { include: { lines: true } } },
      });
      if (payment.status === 'SUCCEEDED') return;
      const { order } = payment;

      if (outcome.amount !== payment.amount || outcome.currency !== payment.currency) {
        await tx.payment.update({ where: { id: paymentId }, data: { status: 'FAILED' } });
        await this.event(
          tx,
          storeId,
          order.id,
          'payment_mismatch',
          `Payment rejected: expected ${payment.amount} ${payment.currency}, provider reported ${outcome.amount} ${outcome.currency}.`,
        );
        this.logger.warn(`Payment amount mismatch on order ${order.id}`);
        return;
      }

      await tx.payment.update({
        where: { id: paymentId },
        data: { status: 'SUCCEEDED', providerPaymentId: outcome.providerPaymentId },
      });

      // A cancelled order does not use up its discount code, even when a late payment lands.
      if (order.status === 'CANCELLED') {
        await tx.order.update({
          where: { id: order.id },
          data: { financialStatus: 'PAID', paidAt: new Date() },
        });
        await this.event(
          tx,
          storeId,
          order.id,
          'paid_after_cancellation',
          'Payment arrived after the order was cancelled. Refund it from the order page.',
        );
        return;
      }

      // Each attempt has its own Payment row, so the row lock above does not stop a second
      // capture for the same order. Claim the order's single unpaid -> paid transition: a
      // concurrent claim waits on the order row, then matches nothing, so the side effects below
      // (discount use, invoice, gift cards, webhook, emails) run once per order.
      const claimed = await tx.order.updateMany({
        where: { id: order.id, storeId, paidAt: null, status: { not: 'CANCELLED' } },
        data: {
          status: 'OPEN',
          financialStatus: 'PAID',
          paidAt: new Date(),
          placedAt: new Date(),
          expiresAt: null,
        },
      });
      if (claimed.count === 0) {
        await this.event(
          tx,
          storeId,
          order.id,
          'duplicate_payment',
          'A second payment arrived for an order that is already paid. Refund it from the order page.',
        );
        this.logger.warn(`Duplicate payment ${paymentId} on order ${order.id}`);
        return;
      }
      if (order.discountCode) await this.discounts.redeem(tx, storeId, order.discountCode);
      if (order.cartId) await tx.cart.deleteMany({ where: { id: order.cartId, storeId } });
      await this.completeDraft(tx, storeId, order.id);
      await this.event(tx, storeId, order.id, 'paid', 'Payment received.');
      await this.issueInvoice(tx, storeId, order.id);
      await this.issuePurchasedGiftCards(tx, storeId, order);
      await this.webhooks.emitOrder(tx, storeId, 'orders/paid', order.id);
      await this.sendOrderEmails(tx, storeId, order);
    });
  }

  /** Marks a zero-total order as paid without a payment provider. */
  async markFreeOrderPaid(tx: TenantTx, storeId: string, order: OrderWithLines): Promise<void> {
    await tx.order.update({
      where: { id: order.id },
      data: {
        status: 'OPEN',
        financialStatus: 'PAID',
        paidAt: new Date(),
        placedAt: new Date(),
        expiresAt: null,
      },
    });
    if (order.discountCode) await this.discounts.redeem(tx, storeId, order.discountCode);
    if (order.cartId) await tx.cart.deleteMany({ where: { id: order.cartId, storeId } });
    await this.completeDraft(tx, storeId, order.id);
    await this.event(
      tx,
      storeId,
      order.id,
      'paid',
      order.giftCardAmount > 0
        ? 'Paid in full with a gift card.'
        : 'No payment required (order total is zero).',
    );
    await this.issueInvoice(tx, storeId, order.id);
    await this.issuePurchasedGiftCards(tx, storeId, order);
    await this.webhooks.emitOrder(tx, storeId, 'orders/paid', order.id);
    await this.sendOrderEmails(tx, storeId, order);
  }

  /** A cash-on-delivery order is confirmed right away and stays unpaid until the cash is in. */
  async confirmCashOnDelivery(
    tx: TenantTx,
    storeId: string,
    order: OrderWithLines,
    byShopper = false,
  ): Promise<void> {
    await tx.order.update({
      where: { id: order.id },
      data: { status: 'OPEN', placedAt: new Date(), expiresAt: null },
    });
    if (order.discountCode) await this.discounts.redeem(tx, storeId, order.discountCode);
    if (order.cartId) await tx.cart.deleteMany({ where: { id: order.cartId, storeId } });
    await this.event(
      tx,
      storeId,
      order.id,
      'cod_confirmed',
      byShopper
        ? 'Customer confirmed the order by email. Cash on delivery: payment is due on delivery.'
        : 'Cash on delivery: payment is due on delivery.',
    );
    await this.sendOrderEmails(tx, storeId, order);
  }

  /**
   * Fake-order protection: a cash-on-delivery order holds its stock only for
   * COD_CONFIRMATION_HOURS while the shopper confirms it from a link sent to their email. Unconfirmed
   * orders are cancelled and restocked by the unpaid-order expiry job.
   */
  async requestCashOnDeliveryConfirmation(
    tx: TenantTx,
    storeId: string,
    order: OrderWithLines,
  ): Promise<void> {
    await tx.order.update({
      where: { id: order.id },
      data: {
        expiresAt: new Date(Date.now() + COD_CONFIRMATION_HOURS * 60 * 60_000),
        // Not an abandoned checkout: no "you left something in your cart" email.
        recoveryStatus: 'SKIPPED',
      },
    });
    // The order is placed: empty the cart so the shopper does not order the same items twice
    // while the confirmation email is on its way.
    if (order.cartId) await tx.cart.deleteMany({ where: { id: order.cartId, storeId } });
    const store = await tx.store.findUniqueOrThrow({ where: { id: storeId } });
    const primary = await tx.domain.findFirst({
      where: { storeId, isPrimary: true, verifiedAt: { not: null } },
    });
    const origin = this.urls.storefrontOrigin(store.subdomain, primary?.hostname);
    await this.outbox.enqueueEmail(
      tx,
      storeId,
      codConfirmationEmail(order.email, {
        ...(await this.withLineImages(tx, order, {
          ...this.emailData(store.name, order),
          brand: this.emailBrand(store, origin),
        })),
        confirmUrl: `${origin}/orders/confirm/${this.urls.codConfirmationToken(order.id)}`,
        hours: COD_CONFIRMATION_HOURS,
      }),
    );
    await this.event(
      tx,
      storeId,
      order.id,
      'cod_confirmation_sent',
      `Cash on delivery: waiting for ${order.email} to confirm the order by email.`,
    );
    await this.whatsapp.notify(tx, storeId, order.id, 'cod_confirm');
  }

  /** The shopper clicked the confirmation link. Returns the order id, or null when not valid. */
  async confirmCashOnDeliveryByToken(
    tx: TenantTx,
    storeId: string,
    token: string,
  ): Promise<{ orderId: string; alreadyConfirmed: boolean } | null> {
    const orderId = this.urls.verifyCodConfirmationToken(token);
    if (!orderId) return null;
    const order = await tx.order.findFirst({
      where: { id: orderId, storeId, paymentProvider: CASH_ON_DELIVERY },
      include: { lines: true },
    });
    if (!order) return null;
    if (order.status === 'OPEN') return { orderId, alreadyConfirmed: true };
    if (order.status !== 'PENDING_PAYMENT' || (order.expiresAt && order.expiresAt < new Date())) {
      return null;
    }
    // Claim the transition so a double click cannot confirm twice.
    const claimed = await tx.order.updateMany({
      where: { id: order.id, storeId, status: 'PENDING_PAYMENT' },
      data: { status: 'OPEN', placedAt: new Date(), expiresAt: null },
    });
    if (claimed.count === 0) return { orderId, alreadyConfirmed: true };
    await this.confirmCashOnDelivery(tx, storeId, order, true);
    return { orderId, alreadyConfirmed: false };
  }

  /** The merchant received the cash for a cash-on-delivery order. */
  async recordCashCollected(
    tx: TenantTx,
    storeId: string,
    order: OrderWithLines,
    actorUserId: string,
  ): Promise<void> {
    await tx.payment.create({
      data: {
        storeId,
        orderId: order.id,
        provider: MANUAL_PAYMENT,
        providerRef: `cod-${order.id}`,
        amount: order.total - order.giftCardAmount,
        currency: order.currency,
        status: 'SUCCEEDED',
      },
    });
    await tx.order.update({
      where: { id: order.id },
      data: { financialStatus: 'PAID', paidAt: new Date() },
    });
    await this.event(tx, storeId, order.id, 'paid', 'Cash collected on delivery.', { actorUserId });
    await this.issueInvoice(tx, storeId, order.id);
    await this.webhooks.emitOrder(tx, storeId, 'orders/paid', order.id);
  }

  /**
   * Records a payment the merchant collected outside the platform (cash, bank transfer). It is
   * a "manual" payment: refunds against it are recorded but not sent to any provider.
   */
  async markPaidManually(
    tx: TenantTx,
    storeId: string,
    order: OrderWithLines,
    actorUserId: string,
  ): Promise<void> {
    await tx.payment.create({
      data: {
        storeId,
        orderId: order.id,
        provider: MANUAL_PAYMENT,
        providerRef: `manual-${order.id}`,
        amount: order.total,
        currency: order.currency,
        status: 'SUCCEEDED',
      },
    });
    await tx.order.update({
      where: { id: order.id },
      data: {
        status: 'OPEN',
        financialStatus: 'PAID',
        paidAt: new Date(),
        placedAt: new Date(),
        expiresAt: null,
      },
    });
    await this.completeDraft(tx, storeId, order.id);
    await this.event(
      tx,
      storeId,
      order.id,
      'paid',
      'Marked as paid (payment collected manually).',
      {
        actorUserId,
      },
    );
    await this.issueInvoice(tx, storeId, order.id);
    await this.issuePurchasedGiftCards(tx, storeId, order);
    await this.webhooks.emitOrder(tx, storeId, 'orders/paid', order.id);
    // Paid by cash or bank transfer: the email should not say "Paid online".
    await this.sendOrderEmails(tx, storeId, {
      ...order,
      paymentProvider: order.paymentProvider ?? MANUAL_PAYMENT,
    });
  }

  /**
   * Paying for gift card products issues one card per unit, worth its denomination, and emails
   * the codes to the buyer (they are not stored and cannot be shown again).
   */
  private async issuePurchasedGiftCards(
    tx: TenantTx,
    storeId: string,
    order: OrderWithLines,
  ): Promise<void> {
    const lines = order.lines.filter((l) => l.isGiftCard);
    if (lines.length === 0) return;
    const store = await tx.store.findUniqueOrThrow({ where: { id: storeId } });
    const primary = await tx.domain.findFirst({
      where: { storeId, isPrimary: true, verifiedAt: { not: null } },
    });
    const shopUrl = this.urls.storefrontOrigin(store.subdomain, primary?.hostname);
    let issued = 0;
    for (const line of lines) {
      for (let unit = 0; unit < line.quantity; unit++) {
        const { code } = await this.giftCards.issue(tx, {
          storeId,
          value: line.unitPrice,
          currency: order.currency,
          customerId: order.customerId,
          note: `Purchased in order #${order.number}`,
          sourceOrderId: order.id,
        });
        await this.outbox.enqueueEmail(
          tx,
          storeId,
          giftCardIssuedEmail(order.email, {
            storeName: store.name,
            code,
            value: line.unitPrice,
            currency: order.currency,
            expiresOn: null,
            shopUrl,
          }),
        );
        issued++;
      }
    }
    await this.event(
      tx,
      storeId,
      order.id,
      'gift_cards_issued',
      `${issued} gift card${issued === 1 ? '' : 's'} issued and emailed to ${order.email}.`,
    );
  }

  /** A draft order whose order was paid is complete. */
  private async completeDraft(tx: TenantTx, storeId: string, orderId: string): Promise<void> {
    await tx.draftOrder.updateMany({
      where: { storeId, orderId, status: { not: 'COMPLETED' } },
      data: { status: 'COMPLETED', completedAt: new Date() },
    });
  }

  async markFailed(storeId: string, paymentId: string): Promise<void> {
    await this.tenantDb.run(storeId, async (tx) => {
      const payment = await tx.payment.findUniqueOrThrow({ where: { id: paymentId } });
      if (payment.status !== 'PENDING') return;
      await tx.payment.update({ where: { id: paymentId }, data: { status: 'FAILED' } });
      await this.event(
        tx,
        storeId,
        payment.orderId,
        'payment_failed',
        'Payment failed or was declined.',
      );
      const order = await tx.order.findUniqueOrThrow({ where: { id: payment.orderId } });
      if (order.status === 'PENDING_PAYMENT') {
        await this.cancelInTx(tx, storeId, order.id, {
          reason: 'payment_failed',
          restock: true,
          actorUserId: null,
        });
      }
    });
  }

  /** Cancels unpaid orders past their payment window, releasing reserved stock. */
  async expireStaleOrders(limit = 50): Promise<number> {
    const stale = await this.platformDb.order.findMany({
      where: { status: 'PENDING_PAYMENT', expiresAt: { lt: new Date() } },
      select: { id: true, storeId: true, paymentProvider: true },
      take: limit,
    });
    for (const order of stale) {
      await this.tenantDb.run(order.storeId, (tx) =>
        this.cancelInTx(tx, order.storeId, order.id, {
          reason:
            order.paymentProvider === CASH_ON_DELIVERY ? 'cod_not_confirmed' : 'payment_timeout',
          restock: true,
          actorUserId: null,
        }),
      );
    }
    return stale.length;
  }

  emailData(storeName: string, order: OrderWithLines, statusUrl?: string): OrderEmailData {
    const address = addressSchema.safeParse(order.shippingAddress);
    const a = address.success ? address.data : null;
    return {
      storeName,
      orderNumber: order.number,
      currency: order.currency,
      total: order.total,
      lines: order.lines.map((l) => ({
        title: l.title,
        variantTitle: l.variantTitle,
        quantity: l.quantity,
        // Before the order discount: the totals show it once, as its own row.
        total: l.unitPrice * l.quantity,
        properties: parseLineProperties(l.properties),
      })),
      statusUrl,
      subtotal: order.subtotal,
      discountTotal: order.discountTotal,
      discountCode: order.discountCode,
      shippingTotal: order.lines.some((l) => l.requiresShipping) ? order.shippingTotal : undefined,
      shippingMethod: order.shippingMethod,
      taxTotal: order.taxTotal,
      taxesIncluded: order.taxesIncluded,
      giftCardAmount: order.giftCardAmount,
      shippingAddress: a
        ? [
            a.name,
            a.line1,
            a.line2,
            [a.city, a.region, a.postalCode].filter(Boolean).join(', '),
            countryName(a.country),
            a.phone ? `Phone: ${a.phone}` : undefined,
          ].filter((x): x is string => Boolean(x))
        : undefined,
      paymentLabel:
        order.paymentProvider === CASH_ON_DELIVERY
          ? 'Cash on delivery'
          : order.total - order.giftCardAmount <= 0
            ? order.giftCardAmount > 0
              ? 'Paid with gift card'
              : 'No payment needed'
            : order.paymentProvider === MANUAL_PAYMENT
              ? 'Paid'
              : 'Paid online',
      customerName: a?.name,
      customerEmail: order.email,
      placedAt: order.createdAt,
    };
  }

  /** Store logo, colour and links for emails. */
  emailBrand(
    store: { themePreset: string; themeSettings: unknown; contactEmail: string; timezone: string },
    storeUrl: string,
  ): EmailBrand {
    const { settings } = parseTheme(store.themePreset, store.themeSettings);
    return {
      color: settings.brandColor,
      logoUrl: settings.logoUrl || undefined,
      storeUrl,
      supportEmail: store.contactEmail,
      timeZone: store.timezone,
    };
  }

  /** Adds a small photo per line (the product's first image) to email data. */
  async withLineImages(
    tx: TenantTx,
    order: OrderWithLines,
    data: OrderEmailData,
  ): Promise<OrderEmailData> {
    const productIds = [
      ...new Set(order.lines.map((l) => l.productId).filter((id): id is string => !!id)),
    ];
    if (productIds.length === 0) return data;
    const images = await tx.productImage.findMany({
      where: { productId: { in: productIds } },
      orderBy: [{ productId: 'asc' }, { position: 'asc' }],
      select: { productId: true, storageKey: true, renditionWidths: true },
    });
    const first = new Map<string, string>();
    for (const img of images) {
      if (first.has(img.productId)) continue;
      // The smallest stored rendition that still looks sharp at 56 px on retina screens.
      const width = [...img.renditionWidths].sort((x, y) => x - y).find((w) => w >= 112);
      const key = width
        ? `${img.storageKey.replace(/\.webp$/, '')}_w${width}.webp`
        : img.storageKey;
      first.set(img.productId, this.media.url(key));
    }
    return {
      ...data,
      lines: data.lines.map((line, i) => {
        const productId = order.lines[i]?.productId;
        return { ...line, imageUrl: productId ? (first.get(productId) ?? null) : null };
      }),
    };
  }

  /**
   * The shopper cancels their own order (not shipped, nothing paid online): stock goes back,
   * the shopper gets the cancellation email and the store is told by email.
   */
  async cancelByShopper(tx: TenantTx, storeId: string, orderId: string): Promise<void> {
    const order = await this.cancelInTx(tx, storeId, orderId, {
      reason: 'customer',
      restock: true,
      actorUserId: null,
    });
    const store = await tx.store.findUniqueOrThrow({ where: { id: storeId } });
    await this.outbox.enqueueEmail(
      tx,
      storeId,
      orderCancelledEmail(order.email, { storeName: store.name, orderNumber: order.number }),
    );
    await this.outbox.enqueueEmail(
      tx,
      storeId,
      merchantOrderCancelledEmail(store.contactEmail, {
        storeName: store.name,
        orderNumber: order.number,
        adminUrl: this.urls.adminOrderUrl(storeId, order.id),
      }),
    );
    await this.whatsapp.notify(tx, storeId, order.id, 'cancelled');
  }

  private async sendOrderEmails(
    tx: TenantTx,
    storeId: string,
    order: OrderWithLines,
  ): Promise<void> {
    const store = await tx.store.findUniqueOrThrow({ where: { id: storeId } });
    const primary = await tx.domain.findFirst({
      where: { storeId, isPrimary: true, verifiedAt: { not: null } },
    });
    const origin = this.urls.storefrontOrigin(store.subdomain, primary?.hostname);
    const statusUrl = `${origin}/orders/${this.urls.orderAccessToken(order.id)}`;
    const data = await this.withLineImages(tx, order, {
      ...this.emailData(store.name, order, statusUrl),
      brand: this.emailBrand(store, origin),
    });
    await this.outbox.enqueueEmail(tx, storeId, orderConfirmationEmail(order.email, data));
    await this.outbox.enqueueEmail(
      tx,
      storeId,
      merchantNewOrderEmail(store.contactEmail, data, this.urls.adminOrderUrl(storeId, order.id)),
    );
    await this.whatsapp.notify(tx, storeId, order.id, 'order_confirmed');
    await this.shipping.orderConfirmed(tx, storeId, order.id);
  }
}
