import { formatMoney, type WhatsappMessageKind } from '@repo/contracts';

/** Everything a message about an order can mention. */
export interface WhatsappOrderFacts {
  storeName: string;
  customerName: string | null;
  orderNumber: number;
  currency: string;
  total: number;
  cashOnDelivery: boolean;
  lines: { title: string; quantity: number }[];
  statusUrl: string;
  /** Only for `cod_confirm`. */
  confirmUrl?: string;
  trackingCompany?: string | null;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
}

const MAX_LINES = 5;

/** WhatsApp formatting marks in names would break the bold store name. */
function plain(value: string): string {
  return value.replace(/[*_~`]/g, '').trim();
}

function money(amount: number, currency: string): string {
  return formatMoney(amount, currency, currency === 'INR' ? 'en-IN' : 'en-US');
}

function greeting(facts: WhatsappOrderFacts): string {
  const first = facts.customerName ? plain(facts.customerName).split(/\s+/)[0] : '';
  return first ? `Hi ${first},` : 'Hi,';
}

function items(facts: WhatsappOrderFacts): string[] {
  const shown = facts.lines.slice(0, MAX_LINES).map((l) => `• ${plain(l.title)} × ${l.quantity}`);
  const more = facts.lines.length - MAX_LINES;
  return more > 0 ? [...shown, `• and ${more} more`] : shown;
}

/** Bold order line with what was bought under it. */
function summary(facts: WhatsappOrderFacts): string[] {
  return [`🧾 *Order #${facts.orderNumber}*`, ...items(facts)];
}

/**
 * The message for one order event, in WhatsApp's own formatting: a bold heading, the order, then
 * one short link on its own line (easy to tap). Sent as the caption of the product photo when the
 * order has one, so it stays under WhatsApp's 1024 characters for captions.
 */
export function whatsappOrderText(kind: WhatsappMessageKind, facts: WhatsappOrderFacts): string {
  const store = `*${plain(facts.storeName)}*`;
  const total = money(facts.total, facts.currency);
  switch (kind) {
    case 'order_confirmed':
      return [
        '✅ *Order confirmed*',
        '',
        `${greeting(facts)} thank you for shopping at ${store}.`,
        '',
        ...summary(facts),
        '',
        `💰 Total: *${total}*`,
        ...(facts.cashOnDelivery ? ['💵 Payment: Cash on delivery'] : []),
        '',
        'We will message you when it ships.',
        '',
        '👉 See your order:',
        facts.statusUrl,
      ].join('\n');
    case 'cod_confirm':
      return [
        '🛍️ *Please confirm your order*',
        '',
        `${greeting(facts)} we got your cash on delivery order at ${store}.`,
        '',
        ...summary(facts),
        '',
        `💰 Total: *${total}* (pay on delivery)`,
        '',
        '👉 Tap to confirm, so we can pack it:',
        facts.confirmUrl ?? facts.statusUrl,
        '',
        '_Orders that are not confirmed are cancelled automatically._',
      ].join('\n');
    case 'shipped': {
      const tracking = [
        facts.trackingCompany ? `Courier: ${plain(facts.trackingCompany)}` : null,
        facts.trackingNumber ? `Tracking number: ${plain(facts.trackingNumber)}` : null,
        facts.trackingUrl ? `Courier tracking: ${facts.trackingUrl}` : null,
      ].filter((line): line is string => line !== null);
      return [
        '🚚 *Your order is on the way*',
        '',
        `${greeting(facts)} order *#${facts.orderNumber}* from ${store} has been shipped.`,
        ...(tracking.length > 0 ? ['', ...tracking] : []),
        '',
        '👉 Track your order:',
        facts.statusUrl,
      ].join('\n');
    }
    case 'out_for_delivery':
      return [
        '📦 *Out for delivery today*',
        '',
        `${greeting(facts)} order *#${facts.orderNumber}* from ${store} is out for delivery today.`,
        ...(facts.cashOnDelivery
          ? ['', `💵 Please keep *${total}* ready to pay on delivery.`]
          : []),
        '',
        '👉 See your order:',
        facts.statusUrl,
      ].join('\n');
    case 'delivered':
      return [
        '🎉 *Delivered*',
        '',
        `${greeting(facts)} order *#${facts.orderNumber}* from ${store} has been delivered. Thank you for shopping with us.`,
        '',
        '👉 Order details:',
        facts.statusUrl,
      ].join('\n');
    case 'cancelled':
      return [
        '❌ *Order cancelled*',
        '',
        `${greeting(facts)} order *#${facts.orderNumber}* at ${store} has been cancelled. If you did not ask for this, reply to this message.`,
      ].join('\n');
  }
}

/**
 * The card WhatsApp shows under the text for the message's link: tapping it opens the page, so
 * the shopper does not have to hit the small link. Null for messages without a link.
 */
export function whatsappPreview(
  kind: WhatsappMessageKind,
  orderNumber: number,
  urls: { statusUrl: string; confirmUrl?: string },
): { url: string; title: string } | null {
  switch (kind) {
    case 'cod_confirm':
      return {
        url: urls.confirmUrl ?? urls.statusUrl,
        title: `Tap to confirm order #${orderNumber}`,
      };
    case 'order_confirmed':
    case 'out_for_delivery':
      return { url: urls.statusUrl, title: `Tap to see order #${orderNumber}` };
    case 'shipped':
      return { url: urls.statusUrl, title: `Tap to track order #${orderNumber}` };
    case 'delivered':
      return { url: urls.statusUrl, title: `Order #${orderNumber} details` };
    case 'cancelled':
      return null;
  }
}

export function whatsappTestText(storeName: string): string {
  return `This is a test message from *${plain(storeName)}*. WhatsApp order updates are working.`;
}

export interface WhatsappInvoiceFacts {
  storeName: string;
  customerName: string | null;
  number: number;
  currency: string;
  total: number;
  lines: { title: string; quantity: number }[];
  /** The merchant's own note for this customer, if any. */
  note: string | null;
  payUrl: string;
}

/** The message for a draft order's invoice: what was ordered, the amount, one link to pay. */
export function whatsappInvoiceText(facts: WhatsappInvoiceFacts): string {
  const first = facts.customerName ? plain(facts.customerName).split(/\s+/)[0] : '';
  const shown = facts.lines.slice(0, MAX_LINES).map((l) => `• ${plain(l.title)} × ${l.quantity}`);
  const more = facts.lines.length - shown.length;
  const note = facts.note ? plain(facts.note).slice(0, 300) : '';
  return [
    '🧾 *Your invoice*',
    '',
    `${first ? `Hi ${first},` : 'Hi,'} here is your order from *${plain(facts.storeName)}*.`,
    '',
    `🧾 *Invoice #D${facts.number}*`,
    ...shown,
    ...(more > 0 ? [`• and ${more} more`] : []),
    '',
    `💰 To pay: *${money(facts.total, facts.currency)}*`,
    ...(note ? ['', note] : []),
    '',
    '👉 Pay securely here:',
    facts.payUrl,
  ].join('\n');
}
