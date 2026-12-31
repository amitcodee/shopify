import { formatMoney } from '@repo/contracts';
import type { EmailMessage } from '../email/email.js';

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

/** Store look for emails: brand colour, logo and links. Every field is optional. */
export interface EmailBrand {
  /** Hex colour for buttons and accents (theme brand colour). */
  color?: string;
  /** Absolute https/http link to the store logo. */
  logoUrl?: string;
  /** Storefront home page. */
  storeUrl?: string;
  /** Where shoppers can write with questions. */
  supportEmail?: string;
  /** Store time zone for dates (IANA name). */
  timeZone?: string;
}

const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const MUTED = '#6b7280';

function safeColor(hex: string | undefined): string {
  return hex && /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : '#111827';
}

/** Black or white, whichever reads better on `hex`. */
function onColor(hex: string): string {
  const c = (i: number) => {
    const v = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * c(0) + 0.7152 * c(1) + 0.0722 * c(2) > 0.179 ? '#111111' : '#ffffff';
}

function safeHref(url: string | undefined): string | null {
  return url && /^https?:\/\/[^\s"<>]+$/i.test(url) ? url : null;
}

/** A bulletproof button (a padded table cell works in Outlook too). */
function button(label: string, url: string, brand?: EmailBrand): string {
  const bg = safeColor(brand?.color);
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0"><tr><td style="border-radius:8px;background:${bg}"><a href="${escapeHtml(url)}" style="display:inline-block;padding:13px 26px;font-family:${FONT};font-size:15px;font-weight:600;color:${onColor(bg)};text-decoration:none;border-radius:8px">${escapeHtml(label)}</a></td></tr></table>`;
}

/**
 * The shared email frame: store logo or name, a white card and a quiet footer. Table layout
 * and inline styles only, because email clients drop <style> blocks and flex/grid.
 */
function layout(
  storeName: string,
  bodyHtml: string,
  brand?: EmailBrand,
  preheader?: string,
): string {
  const color = safeColor(brand?.color);
  const storeUrl = safeHref(brand?.storeUrl);
  const logo = safeHref(brand?.logoUrl);
  const name = escapeHtml(storeName);
  const mark = logo
    ? `<img src="${escapeHtml(logo)}" alt="${name}" height="40" style="display:block;height:40px;max-width:200px;width:auto;border:0">`
    : `<span style="font-family:${FONT};font-size:22px;font-weight:700;color:${color};letter-spacing:-0.3px">${name}</span>`;
  const header = storeUrl
    ? `<a href="${escapeHtml(storeUrl)}" style="text-decoration:none">${mark}</a>`
    : mark;
  const support = brand?.supportEmail
    ? `Questions? Reply to this email or write to <a href="mailto:${escapeHtml(brand.supportEmail)}" style="color:${MUTED}">${escapeHtml(brand.supportEmail)}</a>.<br>`
    : '';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${name}</title></head>
<body style="margin:0;padding:0;background:#f4f4f5;-webkit-text-size-adjust:100%">
${preheader ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(preheader)}</div>` : ''}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f4f4f5"><tr><td align="center" style="padding:32px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px">
<tr><td style="padding:0 8px 20px">${header}</td></tr>
<tr><td style="background:#ffffff;border-radius:14px;border:1px solid #e5e7eb;padding:32px 28px;font-family:${FONT};font-size:15px;line-height:1.6;color:#111827">${bodyHtml}</td></tr>
<tr><td style="padding:20px 8px;font-family:${FONT};font-size:12px;line-height:1.6;color:${MUTED}">${support}This email was sent by ${storeUrl ? `<a href="${escapeHtml(storeUrl)}" style="color:${MUTED}">${name}</a>` : name}.</td></tr>
</table></td></tr></table></body></html>`;
}

/** "9 Dec 2026" in the store's time zone (falls back to UTC for unknown zones). */
function formatDay(date: Date, timeZone: string | undefined): string {
  const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' };
  try {
    return date.toLocaleDateString('en-IN', { ...options, timeZone });
  } catch {
    return date.toLocaleDateString('en-IN', options);
  }
}

function heading(text: string): string {
  return `<h1 style="margin:0 0 8px;font-size:22px;line-height:1.3;font-weight:700;color:#111827">${text}</h1>`;
}

export interface OrderEmailData {
  storeName: string;
  orderNumber: number;
  currency: string;
  total: number;
  lines: {
    title: string;
    variantTitle: string;
    quantity: number;
    total: number;
    /** Personalisation ("Engraving: For Sam"). */
    properties?: { label: string; value: string }[];
    /** Small product photo. */
    imageUrl?: string | null;
  }[];
  statusUrl?: string;
  // Optional detail for the richer order emails; older callers may leave these out.
  subtotal?: number;
  discountTotal?: number;
  discountCode?: string | null;
  shippingTotal?: number;
  shippingMethod?: string | null;
  taxTotal?: number;
  taxesIncluded?: boolean;
  giftCardAmount?: number;
  /** Address lines, already formatted. */
  shippingAddress?: string[];
  /** "Paid online", "Cash on delivery" … */
  paymentLabel?: string;
  customerName?: string;
  customerEmail?: string;
  placedAt?: Date;
  brand?: EmailBrand;
}

function propertyText(l: OrderEmailData['lines'][number]): string {
  return (l.properties ?? []).map((p) => `${p.label}: ${p.value}`).join(', ');
}

function lineText(order: OrderEmailData): string {
  return order.lines
    .map(
      (l) =>
        `- ${l.title}${l.variantTitle !== 'Default' ? ` (${l.variantTitle})` : ''} × ${l.quantity}: ${formatMoney(l.total, order.currency)}${
          propertyText(l)
            ? `
  ${propertyText(l)}`
            : ''
        }`,
    )
    .join('\n');
}

/** The items table: photo, title, variant, quantity and price. */
function lineHtml(order: OrderEmailData): string {
  const rows = order.lines
    .map((l) => {
      const img = safeHref(l.imageUrl ?? undefined);
      const photo = img
        ? `<img src="${escapeHtml(img)}" alt="" width="56" height="56" style="display:block;width:56px;height:56px;object-fit:cover;border-radius:8px;border:1px solid #e5e7eb">`
        : `<div style="width:56px;height:56px;border-radius:8px;background:#f3f4f6"></div>`;
      const variant = l.variantTitle !== 'Default' ? escapeHtml(l.variantTitle) : '';
      const extra = propertyText(l) ? escapeHtml(propertyText(l)) : '';
      const sub = [variant, extra, `Qty ${l.quantity}`].filter(Boolean).join(' · ');
      return `<tr><td width="68" style="padding:12px 12px 12px 0;vertical-align:top">${photo}</td><td style="padding:12px 0;vertical-align:top"><div style="font-weight:600;color:#111827">${escapeHtml(l.title)}</div><div style="font-size:13px;color:${MUTED}">${sub}</div></td><td align="right" style="padding:12px 0 12px 12px;vertical-align:top;white-space:nowrap;font-weight:600">${escapeHtml(formatMoney(l.total, order.currency))}</td></tr>`;
    })
    .join('');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid #e5e7eb;border-bottom:1px solid #e5e7eb;margin:20px 0 8px">${rows}</table>`;
}

function totalRow(label: string, value: string, strong = false): string {
  const weight = strong ? 'font-weight:700;font-size:17px;color:#111827' : `color:#374151`;
  return `<tr><td style="padding:4px 0;${weight}">${label}</td><td align="right" style="padding:4px 0;white-space:nowrap;${weight}">${value}</td></tr>`;
}

/** Subtotal, discount, shipping, tax, gift card and total. */
/** What the shopper pays after any gift card. */
function amountDue(order: OrderEmailData): number {
  return Math.max(0, order.total - (order.giftCardAmount ?? 0));
}

function dueLabel(order: OrderEmailData): string {
  return order.paymentLabel === 'Cash on delivery' ? 'To pay on delivery' : 'Amount paid';
}

function totalsHtml(order: OrderEmailData): string {
  const m = (v: number) => escapeHtml(formatMoney(v, order.currency));
  const rows: string[] = [];
  if (order.subtotal !== undefined) rows.push(totalRow('Subtotal', m(order.subtotal)));
  if (order.discountTotal) {
    const code = order.discountCode ? ` (${escapeHtml(order.discountCode)})` : '';
    rows.push(totalRow(`Discount${code}`, `−${m(order.discountTotal)}`));
  }
  if (order.shippingTotal !== undefined && order.lines.length > 0) {
    const method = order.shippingMethod ? ` · ${escapeHtml(order.shippingMethod)}` : '';
    rows.push(
      totalRow(`Shipping${method}`, order.shippingTotal === 0 ? 'Free' : m(order.shippingTotal)),
    );
  }
  if (order.taxTotal) {
    rows.push(totalRow(order.taxesIncluded ? 'Taxes (included)' : 'Taxes', m(order.taxTotal)));
  }
  rows.push(totalRow('Total', m(order.total), true));
  if (order.giftCardAmount) {
    rows.push(totalRow('Gift card', `−${m(order.giftCardAmount)}`));
    rows.push(totalRow(dueLabel(order), m(amountDue(order)), true));
  }
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="font-size:14px">${rows.join('')}</table>`;
}

/** Shipping address and payment, side by side (stacks on narrow screens in most clients). */
function detailsHtml(order: OrderEmailData): string {
  const cells: string[] = [];
  if (order.shippingAddress && order.shippingAddress.length > 0) {
    cells.push(
      `<td valign="top" width="50%" style="padding:0 12px 0 0"><div style="font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.5px;color:${MUTED};margin-bottom:6px">Shipping to</div><div style="font-size:14px;color:#111827">${order.shippingAddress.map(escapeHtml).join('<br>')}</div></td>`,
    );
  }
  if (order.paymentLabel || order.placedAt) {
    const placed = order.placedAt ? formatDay(order.placedAt, order.brand?.timeZone) : '';
    cells.push(
      `<td valign="top" width="50%"><div style="font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.5px;color:${MUTED};margin-bottom:6px">Payment</div><div style="font-size:14px;color:#111827">${order.paymentLabel ? escapeHtml(order.paymentLabel) : ''}${placed ? `<br><span style="color:${MUTED}">Placed ${escapeHtml(placed)}</span>` : ''}</div></td>`,
    );
  }
  if (cells.length === 0) return '';
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:24px;padding-top:20px;border-top:1px solid #e5e7eb"><tr>${cells.join('')}</tr></table>`;
}

/** Totals and details as plain text. */
function summaryText(order: OrderEmailData): string {
  const m = (v: number) => formatMoney(v, order.currency);
  const parts: string[] = [];
  if (order.subtotal !== undefined) parts.push(`Subtotal: ${m(order.subtotal)}`);
  if (order.discountTotal)
    parts.push(
      `Discount${order.discountCode ? ` (${order.discountCode})` : ''}: -${m(order.discountTotal)}`,
    );
  if (order.shippingTotal !== undefined)
    parts.push(`Shipping: ${order.shippingTotal === 0 ? 'Free' : m(order.shippingTotal)}`);
  if (order.taxTotal)
    parts.push(`${order.taxesIncluded ? 'Taxes (included)' : 'Taxes'}: ${m(order.taxTotal)}`);
  parts.push(`Total: ${m(order.total)}`);
  if (order.giftCardAmount) {
    parts.push(`Gift card: -${m(order.giftCardAmount)}`);
    parts.push(`${dueLabel(order)}: ${m(amountDue(order))}`);
  }
  if (order.shippingAddress?.length)
    parts.push(`\nShipping to:\n${order.shippingAddress.join('\n')}`);
  if (order.paymentLabel) parts.push(`Payment: ${order.paymentLabel}`);
  return parts.join('\n');
}

export function orderConfirmationEmail(to: string, order: OrderEmailData): EmailMessage {
  const total = formatMoney(order.total, order.currency);
  const first = order.customerName?.trim().split(/\s+/)[0];
  const greeting = first ? `Thank you, ${escapeHtml(first)}!` : 'Thank you for your order!';
  return {
    to,
    fromName: order.storeName,
    replyTo: order.brand?.supportEmail,
    subject: `Order #${order.orderNumber} confirmed — ${order.storeName}`,
    text: `${first ? `Thank you, ${first}!` : 'Thanks for your order!'}\n\nWe've received order #${order.orderNumber} and are getting it ready. We'll email you again when it ships.\n\n${lineText(order)}\n\n${summaryText(order)}\n${order.statusUrl ? `\nView your order: ${order.statusUrl}\n` : ''}`,
    html: layout(
      order.storeName,
      `<p style="margin:0 0 4px;font-size:13px;color:${MUTED}">Order #${order.orderNumber}</p>${heading(greeting)}<p style="margin:0;color:#374151">We've received your order and are getting it ready. We'll email you again when it ships.</p>${
        order.statusUrl ? button('View your order', order.statusUrl, order.brand) : ''
      }${lineHtml(order)}${totalsHtml(order)}${detailsHtml(order)}`,
      order.brand,
      `Order #${order.orderNumber} confirmed · ${total}`,
    ),
  };
}

export function merchantNewOrderEmail(
  to: string,
  order: OrderEmailData,
  adminUrl: string,
): EmailMessage {
  const total = formatMoney(order.total, order.currency);
  const items = order.lines.reduce((n, l) => n + l.quantity, 0);
  const who = [order.customerName, order.customerEmail].filter(Boolean).join(' · ');
  return {
    to,
    subject: `[${order.storeName}] New order #${order.orderNumber} — ${total}`,
    text: `You have a new order #${order.orderNumber}${who ? ` from ${who}` : ''}.\n\n${lineText(order)}\n\n${summaryText(order)}\n\nOpen it in your admin: ${adminUrl}`,
    html: layout(
      order.storeName,
      `<p style="margin:0 0 4px;font-size:13px;color:${MUTED}">New order · ${items} item${items === 1 ? '' : 's'}</p>${heading(`Order #${order.orderNumber} · ${escapeHtml(total)}`)}${
        who ? `<p style="margin:0;color:#374151">From ${escapeHtml(who)}</p>` : ''
      }${button('Open order in admin', adminUrl, order.brand)}${lineHtml(order)}${totalsHtml(order)}${detailsHtml(order)}`,
      // The merchant is the support contact, so no "write to us" line in their own copy.
      order.brand ? { ...order.brand, supportEmail: undefined } : undefined,
      `New order #${order.orderNumber} · ${total}`,
    ),
  };
}

export function shippingConfirmationEmail(
  to: string,
  data: {
    storeName: string;
    orderNumber: number;
    trackingCompany?: string | null;
    trackingNumber?: string | null;
    trackingUrl?: string | null;
    statusUrl?: string;
    brand?: EmailBrand;
  },
): EmailMessage {
  const tracking = [data.trackingCompany, data.trackingNumber].filter(Boolean).join(' ');
  return {
    to,
    fromName: data.storeName,
    replyTo: data.brand?.supportEmail,
    subject: `Order #${data.orderNumber} is on its way`,
    text: `Good news — your order #${data.orderNumber} has shipped.${tracking ? `\nTracking: ${tracking}` : ''}${data.trackingUrl ? `\n${data.trackingUrl}` : ''}`,
    html: layout(
      data.storeName,
      `<p style="margin:0 0 4px;font-size:13px;color:${MUTED}">Order #${data.orderNumber}</p>${heading('Your order is on its way')}<p style="margin:0;color:#374151">Good news: your order has shipped.</p>${
        tracking
          ? `<p style="margin:16px 0 0;padding:12px 14px;background:#f9fafb;border-radius:8px;font-size:14px">Tracking: <strong>${escapeHtml(tracking)}</strong></p>`
          : ''
      }${
        safeHref(data.trackingUrl ?? undefined)
          ? button('Track your package', data.trackingUrl!, data.brand)
          : data.statusUrl
            ? button('View your order', data.statusUrl, data.brand)
            : ''
      }`,
      data.brand,
      `Order #${data.orderNumber} has shipped`,
    ),
  };
}

export function deliveryUpdateEmail(
  to: string,
  data: {
    storeName: string;
    orderNumber: number;
    status: 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'IN_TRANSIT' | 'RETURNED';
    statusUrl?: string;
    brand?: EmailBrand;
  },
): EmailMessage {
  const delivered = data.status === 'DELIVERED';
  const subject = delivered
    ? `Order #${data.orderNumber} was delivered`
    : `Order #${data.orderNumber} is out for delivery`;
  const title = delivered ? 'Your order was delivered' : 'Out for delivery today';
  const body = delivered
    ? 'Your order has been delivered. We hope you love it! If anything is wrong, reply to this email.'
    : 'Your order is out for delivery and should reach you today. Please keep your phone handy.';
  return {
    to,
    fromName: data.storeName,
    replyTo: data.brand?.supportEmail,
    subject,
    text: `${body}${
      data.statusUrl
        ? `
${data.statusUrl}`
        : ''
    }`,
    html: layout(
      data.storeName,
      `<p style="margin:0 0 4px;font-size:13px;color:${MUTED}">Order #${data.orderNumber}</p>${heading(title)}<p style="margin:0;color:#374151">${body}</p>${
        data.statusUrl ? button('View your order', data.statusUrl, data.brand) : ''
      }`,
      data.brand,
      subject,
    ),
  };
}

export function refundEmail(
  to: string,
  data: { storeName: string; orderNumber: number; amount: number; currency: string },
): EmailMessage {
  const amount = formatMoney(data.amount, data.currency);
  return {
    to,
    fromName: data.storeName,
    subject: `Refund for order #${data.orderNumber}`,
    text: `We've refunded ${amount} for order #${data.orderNumber}. It may take a few days to appear on your statement.`,
    html: layout(
      data.storeName,
      `<p style="margin:0 0 4px;font-size:13px;color:${MUTED}">Order #${data.orderNumber}</p>${heading(`Refund of ${escapeHtml(amount)} issued`)}<p style="margin:0;color:#374151">We've refunded <strong>${escapeHtml(amount)}</strong> to your original payment method. It may take 5–7 working days to appear on your statement.</p>`,
    ),
  };
}

export function orderCancelledEmail(
  to: string,
  data: { storeName: string; orderNumber: number },
): EmailMessage {
  return {
    to,
    fromName: data.storeName,
    subject: `Order #${data.orderNumber} was cancelled`,
    text: `Your order #${data.orderNumber} has been cancelled. If you were charged, a refund has been issued.`,
    html: layout(
      data.storeName,
      `<p style="margin:0 0 4px;font-size:13px;color:${MUTED}">Order #${data.orderNumber}</p>${heading('Your order was cancelled')}<p style="margin:0;color:#374151">Your order #${data.orderNumber} has been cancelled. If you were charged, a refund has been issued to your original payment method.</p>`,
    ),
  };
}

/** To the store: a shopper cancelled their own order before it shipped. */
export function merchantOrderCancelledEmail(
  to: string,
  data: { storeName: string; orderNumber: number; adminUrl: string },
): EmailMessage {
  const subject = `Order #${data.orderNumber} was cancelled by the customer`;
  return {
    to,
    fromName: data.storeName,
    subject,
    text: `The customer cancelled order #${data.orderNumber} before it shipped. Stock was put back.
${data.adminUrl}`,
    html: layout(
      data.storeName,
      `${heading(`Order #${data.orderNumber} was cancelled`)}<p style="margin:0;color:#374151">The customer cancelled this order before it shipped. Its items were put back in stock, so there is nothing to pack.</p>${button('View order', data.adminUrl)}`,
    ),
  };
}

export function customerLinkEmail(
  to: string,
  data: { storeName: string; purpose: 'ACTIVATE' | 'RESET_PASSWORD'; url: string },
): EmailMessage {
  const activate = data.purpose === 'ACTIVATE';
  const subject = activate
    ? `Confirm your email for ${data.storeName}`
    : `Reset your ${data.storeName} password`;
  const intro = activate
    ? 'Confirm your email address to finish creating your account. Open this link on the device you signed up on and you are signed in straight away.'
    : 'Someone asked to reset your password. If it was you, choose a new one below.';
  return {
    to,
    fromName: data.storeName,
    subject,
    text: `${intro}\n\n${data.url}\n\nThis link expires in 24 hours. If you did not request this, ignore this email.`,
    html: layout(
      data.storeName,
      `${heading(activate ? 'Confirm your email' : 'Reset your password')}<p style="margin:0;color:#374151">${intro}</p>${button(activate ? 'Confirm email' : 'Reset password', data.url)}<p style="margin:0;font-size:13px;color:${MUTED}">This link expires in 24 hours. If you did not ask for this, you can ignore this email.</p>`,
    ),
  };
}

export function disputeEmail(
  to: string,
  data: { storeName: string; orderNumber: number; message: string; orderUrl: string },
): EmailMessage {
  return {
    to,
    subject: `[${data.storeName}] Chargeback update on order #${data.orderNumber}`,
    text: `${data.message}\n\nOpen the order: ${data.orderUrl}`,
    html: layout(
      data.storeName,
      `<p>${escapeHtml(data.message)}</p><p><a href="${escapeHtml(data.orderUrl)}">Open order #${data.orderNumber}</a></p>`,
    ),
  };
}

export function codConfirmationEmail(
  to: string,
  data: OrderEmailData & { confirmUrl: string; hours: number },
): EmailMessage {
  const total = formatMoney(amountDue(data), data.currency);
  return {
    to,
    fromName: data.storeName,
    replyTo: data.brand?.supportEmail,
    subject: `Confirm your cash on delivery order #${data.orderNumber} — ${data.storeName}`,
    text: `Please confirm your order #${data.orderNumber} so we can ship it. You will pay ${total} in cash on delivery.

${lineText(data)}
To pay on delivery: ${total}

Confirm your order: ${data.confirmUrl}

If you do not confirm within ${data.hours} hours, the order is cancelled automatically. Didn't place this order? Ignore this email.`,
    html: layout(
      data.storeName,
      `<p style="margin:0 0 4px;font-size:13px;color:${MUTED}">Order #${data.orderNumber} · Cash on delivery</p>${heading('Please confirm your order')}<p style="margin:0;color:#374151">One click and we start packing. You will pay <strong>${escapeHtml(total)}</strong> in cash when it arrives.</p>${button('Confirm my order', data.confirmUrl, data.brand)}${lineHtml(data)}${totalsHtml(data)}${detailsHtml(data)}<p style="margin:20px 0 0;color:${MUTED};font-size:13px">If you do not confirm within ${data.hours} hours, the order is cancelled automatically. Didn't place this order? Ignore this email.</p>`,
      data.brand,
      `Confirm order #${data.orderNumber} to get it shipped`,
    ),
  };
}

export function abandonedCheckoutEmail(
  to: string,
  data: {
    storeName: string;
    currency: string;
    lines: OrderEmailData['lines'];
    recoverUrl: string;
  },
): EmailMessage {
  const order = { ...data, orderNumber: 0, total: 0 };
  return {
    to,
    fromName: data.storeName,
    subject: `You left something in your cart at ${data.storeName}`,
    text: `Your checkout wasn't completed, so we saved your items:

${lineText(order)}

Pick up where you left off: ${data.recoverUrl}

Prices and availability are confirmed when you check out.`,
    html: layout(
      data.storeName,
      `${heading('You left something behind')}<p style="margin:0;color:#374151">Your checkout wasn't completed, so we saved your items for you.</p>${lineHtml(order)}${button('Return to your cart', data.recoverUrl)}<p style="margin:0;color:${MUTED};font-size:13px">Prices and availability are confirmed when you check out.</p>`,
    ),
  };
}

export function draftInvoiceEmail(
  to: string,
  data: {
    storeName: string;
    number: number;
    currency: string;
    total: number;
    lines: OrderEmailData['lines'];
    message: string | null;
    payUrl: string;
  },
): EmailMessage {
  const order = { ...data, orderNumber: data.number };
  const total = formatMoney(data.total, data.currency);
  return {
    to,
    fromName: data.storeName,
    subject: `Invoice #D${data.number} from ${data.storeName}`,
    text: `${
      data.message
        ? `${data.message}

`
        : ''
    }${lineText(order)}
Total: ${total}

Pay securely online: ${data.payUrl}`,
    html: layout(
      data.storeName,
      `<p style="margin:0 0 4px;font-size:13px;color:${MUTED}">Invoice #D${data.number}</p>${heading(`${escapeHtml(total)} due`)}${data.message ? `<p style="margin:0;color:#374151">${escapeHtml(data.message)}</p>` : ''}${button('Pay now', data.payUrl)}${lineHtml(order)}${totalsHtml(order)}`,
    ),
  };
}

export function giftCardIssuedEmail(
  to: string,
  data: {
    storeName: string;
    code: string;
    value: number;
    currency: string;
    expiresOn: string | null;
    shopUrl: string;
  },
): EmailMessage {
  const value = formatMoney(data.value, data.currency);
  const expiry = data.expiresOn ? `It is valid until ${data.expiresOn}.` : 'It does not expire.';
  return {
    to,
    fromName: data.storeName,
    subject: `Your ${value} gift card for ${data.storeName}`,
    text: `You have a ${value} gift card for ${data.storeName}.

Gift card code: ${data.code}
${expiry}

Enter the code at checkout: ${data.shopUrl}`,
    html: layout(
      data.storeName,
      `${heading(`Your ${escapeHtml(value)} gift card`)}<p style="margin:0;color:#374151">Enter this code at checkout to use it.</p><p style="margin:20px 0;padding:18px;text-align:center;border:2px dashed #d1d5db;border-radius:10px;font-size:22px;letter-spacing:3px;font-weight:700;font-family:ui-monospace,Menlo,Consolas,monospace">${escapeHtml(data.code)}</p><p style="margin:0;color:${MUTED};font-size:13px">${escapeHtml(expiry)}</p>${button('Start shopping', data.shopUrl)}`,
    ),
  };
}

export function returnUpdateEmail(
  to: string,
  data: { storeName: string; orderNumber: number; message: string },
): EmailMessage {
  return {
    to,
    fromName: data.storeName,
    subject: `[${data.storeName}] Return for order #${data.orderNumber}`,
    text: `${data.message}
`,
    html: layout(data.storeName, `<p>${escapeHtml(data.message)}</p>`),
  };
}

export function reviewRequestEmail(
  to: string,
  data: {
    storeName: string;
    orderNumber: number;
    products: { title: string; url: string }[];
    unsubscribeUrl: string;
  },
): EmailMessage {
  const list = data.products.map((p) => `- ${p.title}: ${p.url}`).join('\n');
  return {
    to,
    fromName: data.storeName,
    subject: `How was your order from ${data.storeName}?`,
    text: `Thanks again for your order #${data.orderNumber}. If you have a minute, tell other shoppers what you think:

${list}

Sign in with this email address to write a review. You can say what you liked and what you didn't: honest reviews help everyone.

Don't want these emails? ${data.unsubscribeUrl}`,
    html: layout(
      data.storeName,
      `<p>Thanks again for your order <strong>#${data.orderNumber}</strong>. If you have a minute, tell other shoppers what you think:</p><ul>${data.products
        .map(
          (p) =>
            `<li style="margin:6px 0"><a href="${escapeHtml(p.url)}">${escapeHtml(p.title)}</a> &middot; <a href="${escapeHtml(p.url)}">Write a review</a></li>`,
        )
        .join(
          '',
        )}</ul><p style="color:#666;font-size:13px">Sign in with this email address to write a review. You can say what you liked and what you didn't: honest reviews help everyone.</p><p style="color:#666;font-size:12px"><a href="${escapeHtml(data.unsubscribeUrl)}" style="color:#666">Stop review request emails</a></p>`,
    ),
  };
}
