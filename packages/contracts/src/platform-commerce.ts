import { z } from 'zod';
import { paginated } from './common.js';

/**
 * Platform console: read-only views of products, orders and customers across every store, for
 * platform staff monitoring the ecosystem. Merchants keep managing their own data in their store
 * admin; nothing here edits a store's catalog or orders.
 */

export const platformStoreRefSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  subdomain: z.string(),
});
export type PlatformStoreRef = z.infer<typeof platformStoreRefSchema>;

const pageQuery = {
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  storeId: z.uuid().optional(),
};

// ── Products ─────────────────────────────────────────────────────────────────────────────────

export const platformProductQuerySchema = z.strictObject({
  ...pageQuery,
  /** Title, vendor or SKU. */
  q: z.string().trim().max(100).optional(),
  status: z.enum(['ACTIVE', 'DRAFT', 'ARCHIVED']).optional(),
  /** The store's own product type ("category"); matched exactly, case ignored. */
  productType: z.string().trim().max(100).optional(),
});

export const platformProductSchema = z.object({
  id: z.uuid(),
  store: platformStoreRefSchema,
  title: z.string(),
  handle: z.string(),
  status: z.enum(['ACTIVE', 'DRAFT', 'ARCHIVED']),
  productType: z.string().nullable(),
  vendor: z.string().nullable(),
  imageUrl: z.string().nullable(),
  /** The first variant's SKU, or null when no variant has one. */
  sku: z.string().nullable(),
  variantCount: z.number().int(),
  /** Lowest and highest variant price, minor units of `currency` (the store's currency). */
  priceMin: z.number().int(),
  priceMax: z.number().int(),
  currency: z.string(),
  /** Units on hand across variants that track inventory; null when none track it. */
  inventory: z.number().int().nullable(),
  createdAt: z.iso.datetime(),
});
export type PlatformProduct = z.infer<typeof platformProductSchema>;

export const platformProductPageSchema = paginated(platformProductSchema).extend({
  /** Product types in use (for the filter), most common first. */
  productTypes: z.array(z.string()),
});
export type PlatformProductPage = z.infer<typeof platformProductPageSchema>;

// ── Orders ───────────────────────────────────────────────────────────────────────────────────

const orderStatus = z.enum(['PENDING_PAYMENT', 'OPEN', 'CANCELLED']);
const financialStatus = z.enum(['PENDING', 'PAID', 'PARTIALLY_REFUNDED', 'REFUNDED', 'VOIDED']);
const fulfillmentStatus = z.enum(['UNFULFILLED', 'FULFILLED']);

export const platformOrderQuerySchema = z.strictObject({
  ...pageQuery,
  /** Order number (with or without #) or buyer email. */
  q: z.string().trim().max(100).optional(),
  /** Checkouts still waiting for payment are hidden unless asked for with PENDING_PAYMENT. */
  status: orderStatus.optional(),
  financialStatus: financialStatus.optional(),
  fulfillmentStatus: fulfillmentStatus.optional(),
  customerId: z.uuid().optional(),
});

export const platformOrderSchema = z.object({
  id: z.uuid(),
  store: platformStoreRefSchema,
  number: z.number().int(),
  email: z.string(),
  customerName: z.string().nullable(),
  status: orderStatus,
  financialStatus,
  fulfillmentStatus,
  total: z.number().int(),
  currency: z.string(),
  itemCount: z.number().int(),
  paymentProvider: z.string(),
  /** Paid through a sandbox / test gateway: no real money moved. */
  test: z.boolean(),
  createdAt: z.iso.datetime(),
});
export type PlatformOrder = z.infer<typeof platformOrderSchema>;
export const platformOrderPageSchema = paginated(platformOrderSchema);
export type PlatformOrderPage = z.infer<typeof platformOrderPageSchema>;

export const platformOrderDetailSchema = platformOrderSchema.extend({
  subtotal: z.number().int(),
  discountTotal: z.number().int(),
  shippingTotal: z.number().int(),
  taxTotal: z.number().int(),
  taxesIncluded: z.boolean(),
  discountCode: z.string().nullable(),
  shippingMethod: z.string().nullable(),
  shippingAddress: z.record(z.string(), z.unknown()).nullable(),
  paidAt: z.iso.datetime().nullable(),
  cancelledAt: z.iso.datetime().nullable(),
  cancelReason: z.string().nullable(),
  customerId: z.uuid().nullable(),
  lines: z.array(
    z.object({
      id: z.uuid(),
      title: z.string(),
      variantTitle: z.string(),
      sku: z.string().nullable(),
      quantity: z.number().int(),
      unitPrice: z.number().int(),
      discountTotal: z.number().int(),
    }),
  ),
  payments: z.array(
    z.object({
      id: z.uuid(),
      provider: z.string(),
      status: z.enum(['PENDING', 'SUCCEEDED', 'FAILED', 'CANCELLED']),
      amount: z.number().int(),
      providerRef: z.string().nullable(),
      createdAt: z.iso.datetime(),
    }),
  ),
  refunds: z.array(
    z.object({
      id: z.uuid(),
      amount: z.number().int(),
      status: z.enum(['PENDING', 'SUCCEEDED', 'FAILED']),
      reason: z.string().nullable(),
      createdAt: z.iso.datetime(),
    }),
  ),
  fulfillments: z.array(
    z.object({
      id: z.uuid(),
      trackingCompany: z.string().nullable(),
      trackingNumber: z.string().nullable(),
      trackingUrl: z.string().nullable(),
      createdAt: z.iso.datetime(),
    }),
  ),
  /** The order timeline, oldest first. */
  events: z.array(
    z.object({
      id: z.uuid(),
      type: z.string(),
      message: z.string(),
      createdAt: z.iso.datetime(),
    }),
  ),
});
export type PlatformOrderDetail = z.infer<typeof platformOrderDetailSchema>;

// ── Customers ────────────────────────────────────────────────────────────────────────────────

export const platformCustomerQuerySchema = z.strictObject({
  ...pageQuery,
  /** Email or name. */
  q: z.string().trim().max(100).optional(),
  /** `account` = has a storefront login, `guest` = checked out without one, `disabled`. */
  state: z.enum(['account', 'guest', 'disabled']).optional(),
});

export const platformCustomerSchema = z.object({
  id: z.uuid(),
  store: platformStoreRefSchema,
  email: z.string(),
  name: z.string().nullable(),
  phone: z.string().nullable(),
  state: z.enum(['account', 'guest', 'disabled']),
  acceptsMarketing: z.boolean(),
  /** Paid orders (refunded ones included) and what the customer kept paying after refunds,
   * in the store's currency. */
  orders: z.number().int(),
  totalSpent: z.number().int(),
  currency: z.string(),
  lastOrderAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
});
export type PlatformCustomer = z.infer<typeof platformCustomerSchema>;
export const platformCustomerPageSchema = paginated(platformCustomerSchema);
export type PlatformCustomerPage = z.infer<typeof platformCustomerPageSchema>;

// ── Support access (impersonation) ───────────────────────────────────────────────────────────

/** How long one support access grant lasts. */
export const SUPPORT_ACCESS_MINUTES = 60;

export const supportAccessInputSchema = z.strictObject({
  /** Why support needs the store (shown to the owner in the email and the store's audit log). */
  reason: z.string().trim().min(10, 'Say why you need access (at least 10 characters)').max(500),
});

export const platformSupportAccessSchema = z.object({
  id: z.uuid(),
  user: z.object({ id: z.uuid(), name: z.string(), email: z.string() }).nullable(),
  reason: z.string(),
  createdAt: z.iso.datetime(),
  expiresAt: z.iso.datetime(),
  endedAt: z.iso.datetime().nullable(),
  /** Not ended and not expired. */
  active: z.boolean(),
});
export type PlatformSupportAccess = z.infer<typeof platformSupportAccessSchema>;
