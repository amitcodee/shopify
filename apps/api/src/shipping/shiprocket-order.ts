import { addressSchema, gstStateFor } from '@repo/contracts';
import type { ShiprocketOrder } from './shiprocket-client.js';

/** `Order.paymentProvider` of a cash-on-delivery order. */
const CASH_ON_DELIVERY = 'cod';

/** The parts of an order Shiprocket needs. Money is in paise. */
export interface OrderForShipping {
  number: number;
  email: string;
  createdAt: Date;
  total: number;
  shippingTotal: number;
  giftCardAmount: number;
  paymentProvider: string | null;
  financialStatus: string;
  shippingAddress: unknown;
  customerPhone: string | null;
  lines: {
    title: string;
    variantTitle: string;
    sku: string | null;
    unitPrice: number;
    quantity: number;
    discountTotal: number;
    requiresShipping: boolean;
    weightGrams: number;
    hsCode?: string | null;
  }[];
}

export interface ParcelDefaults {
  pickupLocation: string;
  defaultWeightGrams: number;
  lengthCm: number;
  breadthCm: number;
  heightCm: number;
}

/** Thrown with words for the merchant when the order cannot go to Shiprocket as it is. */
export class OrderNotShippable extends Error {}

const rupees = (paise: number) => Math.round(paise) / 100;

/** "2026-09-04 11:30" in Indian time, which is what Shiprocket's panel shows. */
function istDate(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  return `${get('year')}-${get('month')}-${get('day')} ${get('hour')}:${get('minute')}`;
}

/** The ten digits of an Indian mobile number, without country code or leading zero. */
function indianMobile(value: string | null | undefined): string | null {
  const digits = (value ?? '').replace(/\D/g, '').replace(/^0+/, '');
  const ten = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
  return /^[6-9]\d{9}$/.test(ten) ? ten : null;
}

/** Shiprocket refuses a few characters in ids and takes no HTML in names. */
function clean(value: string, max: number): string {
  return value.replace(/[<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

function skuOf(value: string | null, index: number): string {
  const sku = (value ?? '').replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
  return (sku || `ITEM-${index + 1}`).slice(0, 50);
}

/** Turns an order into Shiprocket's "create order" body, or says why it cannot be sent. */
export function toShiprocketOrder(
  order: OrderForShipping,
  parcel: ParcelDefaults,
): ShiprocketOrder {
  const parsed = addressSchema.safeParse(order.shippingAddress);
  if (!parsed.success) throw new OrderNotShippable('The order has no complete shipping address.');
  const address = parsed.data;
  if (address.country !== 'IN') {
    throw new OrderNotShippable('Only orders shipping within India can be sent to Shiprocket.');
  }
  if (!/^[1-9]\d{5}$/.test(address.postalCode.replace(/\s+/g, ''))) {
    throw new OrderNotShippable('The PIN code must have six digits.');
  }
  const phone = indianMobile(address.phone) ?? indianMobile(order.customerPhone);
  if (!phone) {
    throw new OrderNotShippable('The order needs a 10-digit Indian mobile number for the courier.');
  }
  const state = gstStateFor(address.region)?.name ?? address.region;
  if (!state) throw new OrderNotShippable('The shipping address has no state.');
  const lines = order.lines.filter((l) => l.requiresShipping && l.quantity > 0);
  if (lines.length === 0) throw new OrderNotShippable('Nothing in this order needs shipping.');

  const [first = '', ...rest] = clean(address.name, 100).split(' ');
  const line1 = clean(address.line1, 190);
  const line2 = clean(address.line2 ?? '', Math.max(0, 189 - line1.length));
  if ((line1 + line2).length < 3) {
    throw new OrderNotShippable('The shipping address is too short for the courier.');
  }

  const used = new Set<string>();
  const items = lines.map((l, index) => {
    // The same SKU cannot appear twice in one Shiprocket order.
    let sku = skuOf(l.sku, index);
    for (let n = 2; used.has(sku); n++) sku = `${skuOf(l.sku, index).slice(0, 46)}-${n}`;
    used.add(sku);
    const discount = rupees(l.discountTotal / l.quantity);
    const hsn = (l.hsCode ?? '').replace(/\D/g, '').slice(0, 15);
    return {
      name: clean(
        l.variantTitle && l.variantTitle !== 'Default' ? `${l.title} - ${l.variantTitle}` : l.title,
        200,
      ),
      sku,
      units: l.quantity,
      selling_price: rupees(l.unitPrice),
      ...(discount > 0 ? { discount: Math.min(discount, rupees(l.unitPrice)) } : {}),
      ...(hsn ? { hsn } : {}),
    };
  });

  const cod = order.paymentProvider === CASH_ON_DELIVERY && order.financialStatus === 'PENDING';
  const grams = lines.reduce((sum, l) => sum + l.weightGrams * l.quantity, 0);
  return {
    order_id: String(order.number),
    order_date: istDate(order.createdAt),
    pickup_location: parcel.pickupLocation,
    billing_customer_name: first || 'Customer',
    billing_last_name: rest.join(' '),
    billing_address: line1,
    ...(line2 ? { billing_address_2: line2 } : {}),
    billing_city: clean(address.city, 30),
    billing_pincode: address.postalCode.replace(/\s+/g, ''),
    billing_state: state,
    billing_country: 'India',
    billing_email: order.email,
    billing_phone: phone,
    shipping_is_billing: true,
    order_items: items,
    payment_method: cod ? 'COD' : 'Prepaid',
    shipping_charges: rupees(order.shippingTotal),
    // What the courier collects on a COD order is this plus the shipping charge: the order
    // total less anything already paid by gift card.
    sub_total: rupees(Math.max(0, order.total - order.giftCardAmount - order.shippingTotal)),
    length: parcel.lengthCm,
    breadth: parcel.breadthCm,
    height: parcel.heightCm,
    weight: Math.max(0.01, (grams > 0 ? grams : parcel.defaultWeightGrams) / 1000),
  };
}
