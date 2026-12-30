import { z } from 'zod';

/**
 * WhatsApp order updates: the store links its own WhatsApp number (by QR or pairing code) and
 * order messages go out from that number, automatically or by hand from the order page. Not the
 * storefront "WhatsApp chat" button (see apps.ts), which is only a link.
 */

/** The messages a store can send about an order. */
export const WHATSAPP_MESSAGE_KINDS = [
  'order_confirmed',
  'cod_confirm',
  'shipped',
  'out_for_delivery',
  'delivered',
  'cancelled',
] as const;
export const whatsappMessageKindSchema = z.enum(WHATSAPP_MESSAGE_KINDS);
export type WhatsappMessageKind = z.infer<typeof whatsappMessageKindSchema>;

export const WHATSAPP_MESSAGE_LABELS: Record<WhatsappMessageKind, string> = {
  order_confirmed: 'Order confirmation',
  cod_confirm: 'Cash on delivery: confirm your order',
  shipped: 'Shipped, with tracking',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
  cancelled: 'Order cancelled',
};

/** Which messages go out on their own. Everything off = manual only (send from the order). */
export const whatsappAutoSchema = z.strictObject({
  orderConfirmed: z.boolean(),
  codConfirm: z.boolean(),
  shipped: z.boolean(),
  delivery: z.boolean(),
  cancelled: z.boolean(),
});
export type WhatsappAuto = z.infer<typeof whatsappAutoSchema>;

export const WHATSAPP_AUTO_DEFAULTS: WhatsappAuto = {
  orderConfirmed: true,
  codConfirm: true,
  shipped: true,
  delivery: true,
  cancelled: true,
};

/**
 * - `not_connected`: no number linked yet
 * - `connecting`: the link is starting, or WhatsApp is signing in
 * - `scan`: waiting for the QR scan or the pairing code
 * - `ready`: linked, messages can go out
 * - `disconnected`: the link dropped (phone removed the device, or WhatsApp logged it out)
 * - `failed`: the link could not start
 */
export const WHATSAPP_LINK_STATES = [
  'not_connected',
  'connecting',
  'scan',
  'ready',
  'disconnected',
  'failed',
] as const;
export type WhatsappLinkState = (typeof WHATSAPP_LINK_STATES)[number];

/**
 * Whether the store may use WhatsApp order updates:
 * - `ok`: its plan includes them and the subscription is paid
 * - `upgrade`: the plan does not include them
 * - `trial`: the plan includes them, but only once the first payment is made
 */
export const WHATSAPP_ACCESS = ['ok', 'upgrade', 'trial'] as const;
export type WhatsappAccess = (typeof WHATSAPP_ACCESS)[number];

export const whatsappStatusSchema = z.object({
  access: z.enum(WHATSAPP_ACCESS),
  /** False when the platform has no WhatsApp gateway set up: the feature cannot be used. */
  available: z.boolean(),
  state: z.enum(WHATSAPP_LINK_STATES),
  /** The linked number, digits with country code ("919876543210"), once known. */
  phone: z.string().nullable(),
  /** Why the link is not working, in plain words, when known. */
  problem: z.string().nullable(),
  auto: whatsappAutoSchema,
});
export type WhatsappStatus = z.infer<typeof whatsappStatusSchema>;

export const whatsappQrSchema = z.object({
  state: z.enum(WHATSAPP_LINK_STATES),
  /** PNG data URL of the QR to scan, when one is on offer. */
  qr: z.string().nullable(),
});
export type WhatsappQr = z.infer<typeof whatsappQrSchema>;

const digits = (value: string) => value.replace(/\D/g, '');

/** A WhatsApp number with its country code; a bare 10-digit Indian mobile gets 91. */
export const whatsappPhoneSchema = z
  .string()
  .trim()
  .max(30)
  .transform((raw, ctx) => {
    const d = digits(raw).replace(/^0+/, '');
    if (/^[6-9]\d{9}$/.test(d)) return `91${d}`;
    if (/^\d{8,15}$/.test(d)) return d;
    ctx.addIssue({ code: 'custom', message: 'Enter the mobile number with its country code' });
    return z.NEVER;
  });

/** Chat id digits for a phone as typed at checkout, or null when it is not a usable mobile. */
export function whatsappRecipient(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const parsed = whatsappPhoneSchema.safeParse(phone);
  return parsed.success ? parsed.data : null;
}

export const whatsappPairingInputSchema = z.strictObject({ phone: whatsappPhoneSchema });
export const whatsappPairingSchema = z.object({ code: z.string() });
export type WhatsappPairing = z.infer<typeof whatsappPairingSchema>;

export const whatsappSettingsInputSchema = z.strictObject({ auto: whatsappAutoSchema });

export const whatsappTestInputSchema = z.strictObject({ phone: whatsappPhoneSchema });

/** POST /admin/stores/:id/orders/:orderId/whatsapp: send one message by hand. */
export const whatsappSendInputSchema = z.strictObject({ kind: whatsappMessageKindSchema });

export const WHATSAPP_MESSAGE_STATUSES = ['PENDING', 'SENT', 'FAILED'] as const;

export const whatsappMessageSchema = z.object({
  id: z.string(),
  orderId: z.string().nullable(),
  orderNumber: z.number().nullable(),
  /** A message kind, or "test". */
  kind: z.string(),
  phone: z.string(),
  status: z.enum(WHATSAPP_MESSAGE_STATUSES),
  manual: z.boolean(),
  error: z.string().nullable(),
  createdAt: z.string(),
  sentAt: z.string().nullable(),
});
export type WhatsappMessage = z.infer<typeof whatsappMessageSchema>;

/** What the order page needs: can a message go out, and to which number. */
export const whatsappOrderInfoSchema = z.object({
  /** False when the platform has no WhatsApp gateway: hide the feature. */
  available: z.boolean(),
  ready: z.boolean(),
  /** The shopper's number as WhatsApp digits, or null when the order has no usable mobile. */
  recipient: z.string().nullable(),
  kinds: z.array(whatsappMessageKindSchema),
  messages: z.array(whatsappMessageSchema),
});
export type WhatsappOrderInfo = z.infer<typeof whatsappOrderInfoSchema>;
