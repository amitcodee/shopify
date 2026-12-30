import { z } from 'zod';

/**
 * Shipping accounts: the store's own account with a shipping service. Confirmed orders are sent
 * there, so the merchant books the courier without retyping the order; where the parcel is comes
 * back through courier updates (see courier-updates.ts).
 */
export const SHIPPING_PROVIDERS = ['shiprocket'] as const;
export const shippingProviderSchema = z.enum(SHIPPING_PROVIDERS);
export type ShippingProvider = z.infer<typeof shippingProviderSchema>;

/** PUT /admin/stores/:id/shipping-account: the service's API user (not the owner's own login). */
export const shippingConnectInputSchema = z.strictObject({
  email: z.email('Enter the API user\u2019s email').max(200),
  password: z.string().min(1, 'Enter the API user\u2019s password').max(200),
});
export type ShippingConnectInput = z.input<typeof shippingConnectInputSchema>;

/** PUT /admin/stores/:id/shipping-account/settings */
export const shippingSettingsInputSchema = z.strictObject({
  pickupLocation: z.string().trim().min(1, 'Choose a pickup address').max(100),
  autoPush: z.boolean(),
  defaultWeightGrams: z.coerce.number().int().min(1, 'Enter a weight').max(100_000),
  lengthCm: z.coerce.number().int().min(1).max(300),
  breadthCm: z.coerce.number().int().min(1).max(300),
  heightCm: z.coerce.number().int().min(1).max(300),
});
export type ShippingSettingsInput = z.input<typeof shippingSettingsInputSchema>;

export const shippingAccountSchema = z.object({
  provider: shippingProviderSchema,
  /** Masked login, e.g. "ap•••@shop.in". */
  accountHint: z.string(),
  pickupLocation: z.string().nullable(),
  /** Pickup addresses the account has at the service (empty when they could not be read). */
  pickupLocations: z.array(z.string()),
  autoPush: z.boolean(),
  defaultWeightGrams: z.number().int(),
  lengthCm: z.number().int(),
  breadthCm: z.number().int(),
  heightCm: z.number().int(),
  /** Why orders are not going out, in words for the merchant. */
  problem: z.string().nullable(),
  connectedAt: z.iso.datetime(),
});
export type ShippingAccount = z.infer<typeof shippingAccountSchema>;

export const SHIPPING_PUSH_STATUSES = ['PENDING', 'SENT', 'FAILED'] as const;

export const shippingPushSchema = z.object({
  id: z.uuid(),
  orderId: z.uuid(),
  orderNumber: z.number().int().nullable(),
  status: z.enum(SHIPPING_PUSH_STATUSES),
  manual: z.boolean(),
  error: z.string().nullable(),
  /** The service's own order and shipment ids. */
  externalOrderId: z.string().nullable(),
  externalShipmentId: z.string().nullable(),
  createdAt: z.iso.datetime(),
  sentAt: z.iso.datetime().nullable(),
});
export type ShippingPush = z.infer<typeof shippingPushSchema>;

export const shippingStatusSchema = z.object({
  account: shippingAccountSchema.nullable(),
  pushes: z.array(shippingPushSchema),
});
export type ShippingStatus = z.infer<typeof shippingStatusSchema>;

/** GET /admin/stores/:id/shipping-account/orders/:orderId */
export const shippingOrderInfoSchema = z.object({
  /** An account is connected and has a pickup address. */
  ready: z.boolean(),
  provider: shippingProviderSchema.nullable(),
  push: shippingPushSchema.nullable(),
  /** The order can be sent (again) now. */
  canSend: z.boolean(),
});
export type ShippingOrderInfo = z.infer<typeof shippingOrderInfoSchema>;
