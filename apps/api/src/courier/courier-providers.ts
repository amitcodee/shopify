import {
  type CourierProvider,
  type CourierStatus,
  customCourierUpdateSchema,
} from '@repo/contracts';

/** One parcel update, in our own terms, whatever courier or tool sent it. */
export interface CourierUpdate {
  trackingNumber: string | null;
  /** The store's order number, when the sender knows it. */
  orderNumber: number | null;
  courier: string | null;
  trackingUrl: string | null;
  /** The status in the sender's words (shown to the merchant). */
  rawStatus: string | null;
  /** Null: a status that changes nothing for the shopper (label printed, pickup booked). */
  status: CourierStatus | null;
}

/** Thrown for a body that is not an update of this provider at all. */
export class CourierPayloadError extends Error {}

/**
 * Shiprocket shipment status ids (apidocs.shiprocket.in, "Tracking statuses"). Ids are compared,
 * never labels: the labels differ between Shiprocket's webhook and its API.
 */
const SHIPROCKET_STATUS: Record<number, CourierStatus> = {
  6: 'SHIPPED',
  42: 'SHIPPED', // Picked up
  18: 'IN_TRANSIT',
  22: 'IN_TRANSIT', // Delayed
  38: 'IN_TRANSIT', // Reached destination hub
  39: 'IN_TRANSIT', // Misrouted
  90: 'IN_TRANSIT', // En route to the destination
  17: 'OUT_FOR_DELIVERY',
  7: 'DELIVERED',
  10: 'RETURNED', // RTO delivered
  14: 'RETURNED', // RTO acknowledged
};

function str(value: unknown, max = 100): string | null {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : null;
}

/** "1004", "#1004" or 1004: the store's order number. Anything else is another system's id. */
function orderNumber(value: unknown): number | null {
  const text = str(value, 20)?.replace(/^#/, '');
  if (!text || !/^\d{1,9}$/.test(text)) return null;
  const number = Number(text);
  return number > 0 ? number : null;
}

/** Shiprocket's tracking webhook body. Unknown fields are ignored; it adds new ones freely. */
function fromShiprocket(body: unknown): CourierUpdate {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new CourierPayloadError('Expected a JSON object.');
  }
  const b = body as Record<string, unknown>;
  const awb = str(b.awb);
  const id = Number(b.shipment_status_id);
  // A reverse pickup (a customer return) is not the delivery of this order.
  const isReturn = Number(b.is_return) === 1;
  return {
    trackingNumber: awb,
    orderNumber: orderNumber(b.order_id),
    courier: str(b.courier_name),
    // Shiprocket's public tracking page for an AWB.
    trackingUrl: awb ? `https://shiprocket.co/tracking/${encodeURIComponent(awb)}` : null,
    rawStatus: str(b.shipment_status) ?? str(b.current_status),
    status: isReturn || !Number.isInteger(id) ? null : (SHIPROCKET_STATUS[id] ?? null),
  };
}

const CUSTOM_STATUS: Record<string, CourierStatus> = {
  shipped: 'SHIPPED',
  in_transit: 'IN_TRANSIT',
  out_for_delivery: 'OUT_FOR_DELIVERY',
  delivered: 'DELIVERED',
  returned: 'RETURNED',
};

function fromCustom(body: unknown): CourierUpdate {
  const parsed = customCourierUpdateSchema.safeParse(body);
  if (!parsed.success) {
    throw new CourierPayloadError(parsed.error.issues.map((i) => i.message).join(' '));
  }
  const v = parsed.data;
  return {
    trackingNumber: v.trackingNumber ?? null,
    orderNumber: v.orderNumber ?? null,
    courier: v.courier ?? null,
    trackingUrl: v.trackingUrl ?? null,
    rawStatus: v.status,
    status: CUSTOM_STATUS[v.status] ?? null,
  };
}

/** Reads a provider's webhook body. A new courier is one more function here. */
export function parseCourierUpdate(provider: CourierProvider, body: unknown): CourierUpdate {
  switch (provider) {
    case 'shiprocket':
      return fromShiprocket(body);
    case 'custom':
      return fromCustom(body);
  }
}
