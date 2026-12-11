import { z } from 'zod';
import { paginated } from './common.js';
import { returnSchema, returnStatusSchema } from './returns.js';
import { linePropertySchema } from './customizations.js';
import { tagsInputSchema } from './tags.js';

export const deliveryStatusSchema = z.enum([
  'IN_TRANSIT',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'RETURNED',
]);
export type DeliveryStatus = z.infer<typeof deliveryStatusSchema>;

export const orderStatusSchema = z.enum(['PENDING_PAYMENT', 'OPEN', 'CANCELLED']);
export const financialStatusSchema = z.enum([
  'PENDING',
  'PAID',
  'PARTIALLY_REFUNDED',
  'REFUNDED',
  'VOIDED',
]);
export const fulfillmentStatusSchema = z.enum(['UNFULFILLED', 'FULFILLED']);
export type OrderStatus = z.infer<typeof orderStatusSchema>;
export type FinancialStatus = z.infer<typeof financialStatusSchema>;
export type FulfillmentStatus = z.infer<typeof fulfillmentStatusSchema>;

/** POST /admin/stores/:id/orders/:orderId/fulfillments/:fulfillmentId/delivery */
export const deliveryUpdateInputSchema = z.strictObject({
  status: deliveryStatusSchema,
  notifyCustomer: z.boolean().default(true),
});

const addressShape = z.object({
  name: z.string(),
  line1: z.string(),
  line2: z.string().optional(),
  city: z.string(),
  region: z.string().optional(),
  postalCode: z.string(),
  country: z.string(),
  phone: z.string().optional(),
});

export const orderListItemSchema = z.object({
  id: z.uuid(),
  number: z.number().int(),
  email: z.string(),
  customerName: z.string().nullable(),
  status: orderStatusSchema,
  financialStatus: financialStatusSchema,
  fulfillmentStatus: fulfillmentStatusSchema,
  currency: z.string(),
  total: z.number().int(),
  itemCount: z.number().int(),
  /** Paid in cash on delivery: unpaid until the merchant records the cash. */
  cashOnDelivery: z.boolean(),
  /** Where the latest shipment is, once shipped. */
  deliveryStatus: deliveryStatusSchema.nullable(),
  tags: z.array(z.string()),
  createdAt: z.iso.datetime(),
});
export type OrderListItem = z.infer<typeof orderListItemSchema>;
export const orderListSchema = paginated(orderListItemSchema);

export const orderListQuerySchema = z.strictObject({
  q: z.string().trim().max(100).optional(),
  status: orderStatusSchema.optional(),
  financialStatus: financialStatusSchema.optional(),
  fulfillmentStatus: fulfillmentStatusSchema.optional(),
  /** cod: cash on delivery; prepaid: paid (or to be paid) online. */
  payment: z.enum(['cod', 'prepaid']).optional(),
  delivery: deliveryStatusSchema.optional(),
  tag: z.string().trim().toLowerCase().max(40).optional(),
  /** Placed on or after / on or before this day (YYYY-MM-DD, India time). */
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export type OrderListQuery = z.infer<typeof orderListQuerySchema>;

/** PUT /admin/stores/:id/orders/:orderId/tags */
export const orderTagsInputSchema = z.strictObject({ tags: tagsInputSchema });

/** POST /admin/stores/:id/orders/:orderId/comments — a staff note on the timeline. */
export const orderCommentInputSchema = z.strictObject({
  message: z.string().trim().min(1, 'Write a note.').max(2000),
});

export const ORDER_BULK_ACTIONS = ['fulfill', 'deliver', 'addTag', 'removeTag'] as const;

/** POST /admin/stores/:id/orders/bulk */
export const orderBulkInputSchema = z
  .strictObject({
    orderIds: z.array(z.uuid()).min(1, 'Select at least one order.').max(100),
    action: z.enum(ORDER_BULK_ACTIONS),
    /** "gift, urgent" adds or removes both, parsed the same way as the order's own tag editor. */
    tag: tagsInputSchema.optional(),
    notifyCustomer: z.boolean().default(false),
  })
  .refine((v) => (v.action !== 'addTag' && v.action !== 'removeTag') || Boolean(v.tag?.length), {
    message: 'Enter a tag.',
    path: ['tag'],
  });

/** `?ids=a,b,c`: distinct order ids, at most 100 (bulk packing slips). */
export const orderIdsQuerySchema = z.object({
  ids: z
    .string()
    .transform((v) => [
      ...new Set(
        v
          .split(',')
          .map((id) => id.trim())
          .filter(Boolean),
      ),
    ])
    .pipe(z.array(z.uuid()).min(1, 'Select at least one order.').max(100)),
});

export const orderBulkResultSchema = z.object({
  updated: z.number().int(),
  /** Orders the action did not apply to, and why. */
  skipped: z.array(z.object({ number: z.number().int(), reason: z.string() })),
});
export type OrderBulkResult = z.infer<typeof orderBulkResultSchema>;

export const orderLineSchema = z.object({
  id: z.uuid(),
  productId: z.uuid().nullable(),
  variantId: z.uuid().nullable(),
  title: z.string(),
  variantTitle: z.string(),
  sku: z.string().nullable(),
  unitPrice: z.number().int(),
  quantity: z.number().int(),
  discountTotal: z.number().int(),
  total: z.number().int(),
  restockedQuantity: z.number().int(),
  /** How many units can still be returned to stock. */
  restockable: z.number().int(),
  /** Shopper customizations (engraving text, gift wrap, ...); prices are in unitPrice. */
  properties: z.array(linePropertySchema),
  /** Bundle lines: the items packed per bundle. */
  components: z.array(
    z.object({ title: z.string(), sku: z.string().nullable(), quantity: z.number().int() }),
  ),
});

export const disputeStatusSchema = z.enum(['NEEDS_RESPONSE', 'UNDER_REVIEW', 'WON', 'LOST']);
export type DisputeStatus = z.infer<typeof disputeStatusSchema>;

/** A chargeback raised by the shopper's bank, mirrored from the payment provider. */
export const disputeSchema = z.object({
  id: z.uuid(),
  orderId: z.uuid(),
  orderNumber: z.number().int(),
  amount: z.number().int(),
  currency: z.string(),
  reason: z.string().nullable(),
  status: disputeStatusSchema,
  evidenceDueBy: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
});
export type Dispute = z.infer<typeof disputeSchema>;

export const orderDetailSchema = orderListItemSchema.extend({
  /** Paid in cash on delivery: unpaid until the merchant records the cash. */
  cashOnDelivery: z.boolean(),
  subtotal: z.number().int(),
  discountTotal: z.number().int(),
  shippingTotal: z.number().int(),
  taxTotal: z.number().int(),
  /** Prices already include taxTotal (tax-inclusive pricing); it is not added to the total. */
  taxesIncluded: z.boolean().default(false),
  /** Buyer's GSTIN for a B2B tax invoice (India). */
  buyerGstin: z.string().nullable().default(null),
  buyerLegalName: z.string().nullable().default(null),
  /** Part of the total paid with a gift card. */
  giftCardAmount: z.number().int(),
  discountCode: z.string().nullable(),
  shippingMethod: z.string().nullable(),
  shippingAddress: addressShape,
  note: z.string().nullable(),
  paidAt: z.iso.datetime().nullable(),
  cancelledAt: z.iso.datetime().nullable(),
  cancelReason: z.string().nullable(),
  customer: z.object({ id: z.uuid(), email: z.string(), name: z.string().nullable() }).nullable(),
  lines: z.array(orderLineSchema),
  payments: z.array(
    z.object({
      id: z.uuid(),
      provider: z.string(),
      amount: z.number().int(),
      status: z.string(),
      createdAt: z.iso.datetime(),
    }),
  ),
  refunds: z.array(
    z.object({
      id: z.uuid(),
      amount: z.number().int(),
      reason: z.string().nullable(),
      status: z.string(),
      createdAt: z.iso.datetime(),
    }),
  ),
  disputes: z.array(disputeSchema),
  fulfillments: z.array(
    z.object({
      id: z.uuid(),
      trackingCompany: z.string().nullable(),
      trackingNumber: z.string().nullable(),
      trackingUrl: z.string().nullable(),
      deliveryStatus: deliveryStatusSchema,
      deliveredAt: z.iso.datetime().nullable(),
      createdAt: z.iso.datetime(),
    }),
  ),
  events: z.array(
    z.object({
      id: z.uuid(),
      type: z.string(),
      message: z.string(),
      createdAt: z.iso.datetime(),
    }),
  ),
  /** Amount that can still be refunded (paid minus refunded). */
  refundableAmount: z.number().int(),
  returns: z.array(returnSchema),
});
export type OrderDetail = z.infer<typeof orderDetailSchema>;

export const refundInputSchema = z.strictObject({
  amount: z.number().int().min(1),
  reason: z.string().trim().max(200).optional(),
  restock: z
    .array(z.strictObject({ lineId: z.uuid(), quantity: z.number().int().min(1) }))
    .max(100)
    .default([]),
  /**
   * Makes a retry safe: a second request with the same key returns the order instead of
   * refunding again (double clicks, retries after a lost response).
   */
  idempotencyKey: z.uuid().optional(),
});
export type RefundInput = z.input<typeof refundInputSchema>;

export const fulfillInputSchema = z.strictObject({
  trackingCompany: z.string().trim().max(100).optional(),
  trackingNumber: z.string().trim().max(100).optional(),
  trackingUrl: z
    .url({ protocol: /^https?$/ })
    .max(500)
    .optional(),
  notifyCustomer: z.boolean().default(true),
});
export type FulfillInput = z.input<typeof fulfillInputSchema>;

export const cancelOrderInputSchema = z.strictObject({
  reason: z.enum(['CUSTOMER', 'FRAUD', 'INVENTORY', 'DECLINED', 'OTHER']).default('OTHER'),
  restock: z.boolean().default(true),
  refund: z.boolean().default(true),
});
export type CancelOrderInput = z.input<typeof cancelOrderInputSchema>;

/** What the order-status page and customer accounts may see. */
export const publicOrderSchema = z.object({
  cashOnDelivery: z.boolean(),
  number: z.number().int(),
  storeName: z.string(),
  status: orderStatusSchema,
  financialStatus: financialStatusSchema,
  fulfillmentStatus: fulfillmentStatusSchema,
  currency: z.string(),
  subtotal: z.number().int(),
  discountTotal: z.number().int(),
  shippingTotal: z.number().int(),
  taxTotal: z.number().int(),
  /** Prices already include taxTotal (tax-inclusive pricing); it is not added to the total. */
  taxesIncluded: z.boolean().default(false),
  total: z.number().int(),
  giftCardAmount: z.number().int(),
  shippingMethod: z.string().nullable(),
  shippingAddress: addressShape,
  lines: z.array(
    z.object({
      id: z.uuid(),
      title: z.string(),
      variantTitle: z.string(),
      quantity: z.number().int(),
      unitPrice: z.number().int(),
      total: z.number().int(),
      properties: z.array(linePropertySchema).optional(),
      /** Product photo thumbnail, when the product still has one. */
      imageUrl: z.string().nullable().optional(),
      /** Units that can still be returned (not in a pending or completed return). */
      returnableQuantity: z.number().int(),
    }),
  ),
  /** True while the customer may request a return (paid, within the return window). */
  returnable: z.boolean(),
  returns: z.array(
    z.object({
      status: returnStatusSchema,
      declineReason: z.string().nullable(),
      lines: z.array(z.object({ title: z.string(), quantity: z.number().int() })),
      createdAt: z.iso.datetime(),
    }),
  ),
  fulfillments: z.array(
    z.object({
      trackingCompany: z.string().nullable(),
      trackingNumber: z.string().nullable(),
      trackingUrl: z.string().nullable(),
      deliveryStatus: deliveryStatusSchema,
      deliveredAt: z.iso.datetime().nullable(),
      createdAt: z.iso.datetime(),
    }),
  ),
  createdAt: z.iso.datetime(),
  cancelledAt: z.iso.datetime().nullable().optional(),
  /** The shopper may cancel it themselves (not shipped, nothing paid online). */
  canCancel: z.boolean().optional(),
  /** Order-status link path (account views use it for the invoice). */
  statusPath: z.string().optional(),
});
export type PublicOrder = z.infer<typeof publicOrderSchema>;

/** An unpaid checkout that expired (the shopper never paid). */
export const abandonedCheckoutSchema = z.object({
  id: z.uuid(),
  email: z.string(),
  currency: z.string(),
  total: z.number().int(),
  itemCount: z.number().int(),
  createdAt: z.iso.datetime(),
  recoveryStatus: z.enum(['PENDING', 'SENT', 'SKIPPED']),
  recoveryEmailSentAt: z.iso.datetime().nullable(),
  /** A later paid order from the same email, if any. */
  recoveredOrder: z.object({ id: z.uuid(), number: z.number().int() }).nullable(),
});
export type AbandonedCheckout = z.infer<typeof abandonedCheckoutSchema>;
export const abandonedCheckoutListSchema = paginated(abandonedCheckoutSchema);

export const recoverCartInputSchema = z.strictObject({ token: z.string().min(10).max(200) });
