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

/**
 * The plain-text message for one order event. Short on purpose, with one link: the order status
 * page (or the confirmation link for cash on delivery).
 */
export function whatsappOrderText(kind: WhatsappMessageKind, facts: WhatsappOrderFacts): string {
  const store = `*${plain(facts.storeName)}*`;
  const order = `Order #${facts.orderNumber}`;
  const total = money(facts.total, facts.currency);
  switch (kind) {
    case 'order_confirmed':
      return [
        `${greeting(facts)} thank you for your order at ${store}. It is confirmed.`,
        '',
        order,
        ...items(facts),
        `Total: ${total}${facts.cashOnDelivery ? ' (cash on delivery)' : ''}`,
        '',
        `Order status: ${facts.statusUrl}`,
      ].join('\n');
    case 'cod_confirm':
      return [
        `${greeting(facts)} we got your cash on delivery order at ${store}.`,
        '',
        order,
        `Total: ${total}`,
        '',
        `Please confirm it here so we can pack it: ${facts.confirmUrl ?? facts.statusUrl}`,
        'Orders that are not confirmed are cancelled automatically.',
      ].join('\n');
    case 'shipped': {
      const tracking = [
        facts.trackingCompany ? `Courier: ${plain(facts.trackingCompany)}` : null,
        facts.trackingNumber ? `Tracking number: ${plain(facts.trackingNumber)}` : null,
        facts.trackingUrl ? `Track it: ${facts.trackingUrl}` : null,
      ].filter((line): line is string => line !== null);
      return [
        `${greeting(facts)} your order #${facts.orderNumber} from ${store} has been shipped.`,
        ...(tracking.length > 0 ? ['', ...tracking] : []),
        '',
        `Order status: ${facts.statusUrl}`,
      ].join('\n');
    }
    case 'out_for_delivery':
      return [
        `${greeting(facts)} your order #${facts.orderNumber} from ${store} is out for delivery today.`,
        ...(facts.cashOnDelivery ? [`Please keep ${total} ready to pay on delivery.`] : []),
        '',
        `Order status: ${facts.statusUrl}`,
      ].join('\n');
    case 'delivered':
      return [
        `${greeting(facts)} your order #${facts.orderNumber} from ${store} has been delivered. Thank you for shopping with us.`,
        '',
        `Order details: ${facts.statusUrl}`,
      ].join('\n');
    case 'cancelled':
      return `${greeting(facts)} your order #${facts.orderNumber} at ${store} has been cancelled. If you did not ask for this, reply to this message.`;
  }
}

export function whatsappTestText(storeName: string): string {
  return `This is a test message from *${plain(storeName)}*. WhatsApp order updates are working.`;
}
