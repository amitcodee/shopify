import { randomInt } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import {
  addressSchema,
  type WhatsappAccess,
  type WhatsappMessageKind,
  whatsappRecipient,
} from '@repo/contracts';
import type { PrismaClient, StoreWhatsappLink, TenantTx } from '@repo/db';
import { lineImageKey, lineImageUrls } from '../orders/line-images.js';
import { StoreUrls } from '../orders/store-urls.js';
import { whatsappInvoiceText, whatsappOrderText, whatsappPreview } from './whatsapp-texts.js';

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
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
const CODE_LENGTH = 10;

/** WhatsApp shows photos about this wide in a chat; the nearest stored copy at least this big. */
const PHOTO_MIN_WIDTH = 600;

/** Storage key of the photo of the first product in the order that has one, else null. */
async function firstLineImageKey(
  tx: TenantTx,
  lines: { productId: string | null; variantId: string | null }[],
): Promise<string | null> {
  // `lineImageUrls` builds URLs from keys; here the keys themselves are wanted.
  const keys = await lineImageUrls(tx, { url: (key: string) => key }, lines, PHOTO_MIN_WIDTH);
  for (const line of lines) {
    const key = keys.get(lineImageKey(line));
    if (key) return key;
  }
  return null;
}

export type OrderShortLinkPurpose = 'status' | 'confirm';

function randomCode(): string {
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i++) code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return code;
}

/**
 * The short code of an order's page, made on first use and the same afterwards. Ten random
 * characters without look-alikes (about 58 bits): the code is the secret, like the long token.
 */
export async function orderShortCode(
  tx: TenantTx,
  storeId: string,
  orderId: string,
  purpose: OrderShortLinkPurpose,
): Promise<string> {
  const existing = await tx.orderShortLink.findUnique({
    where: { orderId_purpose: { orderId, purpose } },
    select: { code: true },
  });
  if (existing) return existing.code;
  const created = await tx.orderShortLink.create({
    data: { storeId, orderId, purpose, code: randomCode() },
    select: { code: true },
  });
  return created.code;
}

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
        lines: {
          select: { title: true, quantity: true, productId: true, variantId: true },
          orderBy: { id: 'asc' },
        },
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
    // Short links: the long signed ones fill half a WhatsApp message.
    const statusUrl = `${origin}/o/${await orderShortCode(tx, storeId, order.id, 'status')}`;
    const confirmUrl =
      kind === 'cod_confirm'
        ? `${origin}/o/${await orderShortCode(tx, storeId, order.id, 'confirm')}`
        : undefined;
    const preview = whatsappPreview(kind, order.number, { statusUrl, confirmUrl });
    const body = whatsappOrderText(kind, {
      storeName: store.name,
      customerName: address.success ? address.data.name : null,
      orderNumber: order.number,
      currency: order.currency,
      total: order.total,
      cashOnDelivery: order.paymentProvider === CASH_ON_DELIVERY,
      lines: order.lines,
      statusUrl,
      confirmUrl,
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
        imageKey: await firstLineImageKey(tx, order.lines),
        previewUrl: preview?.url ?? null,
        previewTitle: preview?.title ?? null,
        manual: by.manual,
        actorUserId: by.actorUserId,
      },
      select: { id: true },
    });
    return { queued: true, messageId: message.id, phone };
  }

  /**
   * The invoice of a draft order, sent because the merchant pressed "Send invoice". Quietly does
   * nothing when WhatsApp is not linked, not in the plan, or the draft has no mobile number.
   */
  async invoice(
    tx: TenantTx,
    storeId: string,
    draft: {
      id: string;
      number: number;
      currency: string;
      total: number;
      customerName: string | null;
      phone: string | null;
      lines: {
        title: string;
        quantity: number;
        productId: string | null;
        variantId: string | null;
      }[];
    },
    options: { origin: string; storeName: string; note: string | null; actorUserId: string | null },
  ): Promise<NotifyResult> {
    const link = await tx.storeWhatsappLink.findUnique({ where: { storeId } });
    if (!link || !link.phone) return { queued: false, reason: 'not_linked' };
    if ((await whatsappAccess(tx, storeId)) !== 'ok')
      return { queued: false, reason: 'not_in_plan' };
    const phone = whatsappRecipient(draft.phone);
    if (!phone) return { queued: false, reason: 'no_phone' };

    const existing = await tx.orderShortLink.findFirst({
      where: { storeId, draftOrderId: draft.id, purpose: 'invoice' },
      select: { code: true },
    });
    const code =
      existing?.code ??
      (
        await tx.orderShortLink.create({
          data: { storeId, draftOrderId: draft.id, purpose: 'invoice', code: randomCode() },
          select: { code: true },
        })
      ).code;
    const payUrl = `${options.origin}/o/${code}`;
    const message = await tx.whatsappMessage.create({
      data: {
        storeId,
        kind: 'invoice',
        phone,
        body: whatsappInvoiceText({
          storeName: options.storeName,
          customerName: draft.customerName,
          number: draft.number,
          currency: draft.currency,
          total: draft.total,
          lines: draft.lines,
          note: options.note,
          payUrl,
        }),
        imageKey: await firstLineImageKey(tx, draft.lines),
        previewUrl: payUrl,
        previewTitle: `Tap to pay invoice #D${draft.number}`,
        manual: true,
        actorUserId: options.actorUserId,
      },
      select: { id: true },
    });
    return { queued: true, messageId: message.id, phone };
  }
}
