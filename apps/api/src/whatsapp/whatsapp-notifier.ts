import { Injectable } from '@nestjs/common';
import {
  addressSchema,
  type WhatsappAccess,
  type WhatsappMessageKind,
  whatsappRecipient,
} from '@repo/contracts';
import type { PrismaClient, StoreWhatsappLink, TenantTx } from '@repo/db';
import { StoreUrls } from '../orders/store-urls.js';
import { whatsappOrderText } from './whatsapp-texts.js';

const CASH_ON_DELIVERY = 'cod';

export type NotifyResult =
  | { queued: true; messageId: string; phone: string }
  | {
      queued: false;
      reason:
        'not_linked' | 'not_in_plan' | 'turned_off' | 'no_phone' | 'not_applicable' | 'duplicate';
    };

function autoOn(link: StoreWhatsappLink, kind: WhatsappMessageKind): boolean {
  switch (kind) {
    case 'order_confirmed':
      return link.autoOrderConfirm;
    case 'cod_confirm':
      return link.autoCodConfirm;
    case 'shipped':
      return link.autoShipped;
    case 'out_for_delivery':
    case 'delivered':
      return link.autoDelivery;
    case 'cancelled':
      return link.autoCancelled;
  }
}

/** Subscriptions that count as paid (PAST_DUE is still inside its grace period). */
const PAID_STATUSES = ['ACTIVE', 'PAST_DUE'];

/**
 * WhatsApp order updates are a paid feature: the store's plan must include them and the
 * subscription must be paid for. Trials are left out on purpose: every linked number runs a
 * WhatsApp client on the gateway, and free trials must not be a way to send messages.
 */
export async function whatsappAccess(
  db: Pick<PrismaClient, 'subscription'> | TenantTx,
  storeId: string,
): Promise<WhatsappAccess> {
  const sub = await db.subscription.findUnique({
    where: { storeId },
    select: { status: true, plan: { select: { features: true } } },
  });
  if (!sub || !sub.plan.features.includes('whatsapp_updates')) return 'upgrade';
  return PAID_STATUSES.includes(sub.status) ? 'ok' : 'trial';
}

interface OrderState {
  status: string;
  fulfillmentStatus: string;
  paymentProvider: string | null;
  hasShipment: boolean;
}

/** The messages that make sense for an order as it stands (for manual sends). */
export function whatsappKindsFor(order: OrderState): WhatsappMessageKind[] {
  if (order.status === 'CANCELLED') return ['cancelled'];
  if (order.status === 'PENDING_PAYMENT') {
    return order.paymentProvider === CASH_ON_DELIVERY ? ['cod_confirm'] : [];
  }
  const kinds: WhatsappMessageKind[] = ['order_confirmed'];
  if (order.fulfillmentStatus === 'FULFILLED' && order.hasShipment) {
    kinds.push('shipped', 'out_for_delivery', 'delivered');
  }
  return kinds;
}

/**
 * Queues WhatsApp messages about orders, in the caller's transaction (so a rolled-back order
 * change sends nothing). Does nothing for stores without a linked number. Global, like the
 * webhook emitter, so the order code can call it from anywhere.
 */
@Injectable()
export class WhatsappNotifier {
  constructor(private readonly urls: StoreUrls) {}

  /**
   * An order event happened: queue the message when the store sends this kind automatically.
   * Never throws for a missing phone or link; order changes must not fail because of WhatsApp.
   */
  async notify(
    tx: TenantTx,
    storeId: string,
    orderId: string,
    kind: WhatsappMessageKind,
  ): Promise<NotifyResult> {
    const link = await tx.storeWhatsappLink.findUnique({ where: { storeId } });
    // A number must have been linked at least once; a dropped link is retried at send time.
    if (!link || !link.phone) return { queued: false, reason: 'not_linked' };
    if (!autoOn(link, kind)) return { queued: false, reason: 'turned_off' };
    // A store that left the plan keeps its link but sends nothing until it is back.
    if ((await whatsappAccess(tx, storeId)) !== 'ok')
      return { queued: false, reason: 'not_in_plan' };
    const sent = await tx.whatsappMessage.findFirst({
      where: { storeId, orderId, kind, manual: false, status: { not: 'FAILED' } },
      select: { id: true },
    });
    if (sent) return { queued: false, reason: 'duplicate' };
    return this.queue(tx, storeId, orderId, kind, { manual: false, actorUserId: null });
  }

  /** Queues one message whatever the automatic settings say (the caller checked the link). */
  async queue(
    tx: TenantTx,
    storeId: string,
    orderId: string,
    kind: WhatsappMessageKind,
    by: { manual: boolean; actorUserId: string | null },
  ): Promise<NotifyResult> {
    const order = await tx.order.findFirst({
      where: { id: orderId, storeId },
      include: {
        lines: { select: { title: true, quantity: true }, orderBy: { id: 'asc' } },
        fulfillments: { orderBy: { createdAt: 'desc' }, take: 1 },
        customer: { select: { phone: true } },
      },
    });
    if (!order) return { queued: false, reason: 'not_applicable' };
    const kinds = whatsappKindsFor({
      status: order.status,
      fulfillmentStatus: order.fulfillmentStatus,
      paymentProvider: order.paymentProvider,
      hasShipment: order.fulfillments.length > 0,
    });
    if (!kinds.includes(kind)) return { queued: false, reason: 'not_applicable' };

    const address = addressSchema.safeParse(order.shippingAddress);
    const phone =
      whatsappRecipient(address.success ? address.data.phone : null) ??
      whatsappRecipient(order.customer?.phone);
    if (!phone) return { queued: false, reason: 'no_phone' };

    const store = await tx.store.findUniqueOrThrow({
      where: { id: storeId },
      select: { name: true, subdomain: true },
    });
    const primary = await tx.domain.findFirst({
      where: { storeId, isPrimary: true, verifiedAt: { not: null } },
      select: { hostname: true },
    });
    const origin = this.urls.storefrontOrigin(store.subdomain, primary?.hostname);
    const shipment = order.fulfillments[0];
    const body = whatsappOrderText(kind, {
      storeName: store.name,
      customerName: address.success ? address.data.name : null,
      orderNumber: order.number,
      currency: order.currency,
      total: order.total,
      cashOnDelivery: order.paymentProvider === CASH_ON_DELIVERY,
      lines: order.lines,
      statusUrl: `${origin}/orders/${this.urls.orderAccessToken(order.id)}`,
      confirmUrl: `${origin}/orders/confirm/${this.urls.codConfirmationToken(order.id)}`,
      trackingCompany: shipment?.trackingCompany,
      trackingNumber: shipment?.trackingNumber,
      trackingUrl: shipment?.trackingUrl,
    });
    const message = await tx.whatsappMessage.create({
      data: {
        storeId,
        orderId,
        kind,
        phone,
        body,
        manual: by.manual,
        actorUserId: by.actorUserId,
      },
      select: { id: true },
    });
    return { queued: true, messageId: message.id, phone };
  }
}
