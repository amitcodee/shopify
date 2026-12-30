import type {
  DeliveryStatus,
  FinancialStatus,
  FulfillmentStatus,
  OrderStatus,
} from '@repo/contracts';
import { Badge, type BadgeTone } from '@/components/ui';

const FINANCIAL: Record<FinancialStatus, [string, BadgeTone]> = {
  PENDING: ['Payment pending', 'yellow'],
  PAID: ['Paid', 'green'],
  PARTIALLY_REFUNDED: ['Partially refunded', 'blue'],
  REFUNDED: ['Refunded', 'gray'],
  VOIDED: ['Voided', 'gray'],
};

export function FinancialBadge({ status }: { status: FinancialStatus }) {
  const [label, tone] = FINANCIAL[status];
  return <Badge tone={tone}>{label}</Badge>;
}

export function FulfillmentBadge({ status }: { status: FulfillmentStatus }) {
  return status === 'FULFILLED' ? (
    <Badge tone="green">Fulfilled</Badge>
  ) : (
    <Badge tone="yellow">Unfulfilled</Badge>
  );
}

export function OrderStatusBadge({
  status,
  cashOnDelivery = false,
}: {
  status: OrderStatus;
  cashOnDelivery?: boolean;
}) {
  if (status === 'CANCELLED') return <Badge tone="red">Cancelled</Badge>;
  // A cash-on-delivery order waits for the customer's confirmation, not for a payment.
  if (status === 'PENDING_PAYMENT' && !cashOnDelivery) {
    return <Badge tone="gray">Awaiting payment</Badge>;
  }
  return null;
}

/** Cash on delivery, and whether the customer has confirmed the order yet. */
export function CodBadge({ status }: { status: OrderStatus }) {
  return (
    <>
      <Badge>COD</Badge>
      {status === 'PENDING_PAYMENT' ? (
        <Badge tone="yellow">Not confirmed</Badge>
      ) : status === 'CANCELLED' ? null : (
        <Badge tone="green">Confirmed</Badge>
      )}
    </>
  );
}

const DELIVERY_BADGE: Record<DeliveryStatus, [string, BadgeTone]> = {
  IN_TRANSIT: ['Shipped', 'blue'],
  OUT_FOR_DELIVERY: ['Out for delivery', 'yellow'],
  DELIVERED: ['Delivered', 'green'],
  RETURNED: ['Returned to origin', 'red'],
};

/** Where the parcel is once shipped; before that, whether the order is fulfilled. */
export function ShippingStageBadge({
  fulfillmentStatus,
  deliveryStatus,
}: {
  fulfillmentStatus: FulfillmentStatus;
  deliveryStatus: DeliveryStatus | null;
}) {
  if (!deliveryStatus) return <FulfillmentBadge status={fulfillmentStatus} />;
  const [label, tone] = DELIVERY_BADGE[deliveryStatus];
  return <Badge tone={tone}>{label}</Badge>;
}
