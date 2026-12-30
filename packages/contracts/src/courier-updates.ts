import { z } from 'zod';

/**
 * Courier updates: a courier or shipping tool reports where a parcel is, and the order moves to
 * shipped, out for delivery and delivered without the merchant touching it.
 *
 * `shiprocket`: Shiprocket's own tracking webhook. `custom`: our small JSON format, for any other
 * courier panel, script or automation tool that can post to a URL.
 */
export const COURIER_PROVIDERS = ['shiprocket', 'custom'] as const;
export const courierProviderSchema = z.enum(COURIER_PROVIDERS);
export type CourierProvider = z.infer<typeof courierProviderSchema>;

export const COURIER_PROVIDER_LABELS: Record<CourierProvider, string> = {
  shiprocket: 'Shiprocket',
  custom: 'Other courier or tool',
};

/** What an update means for the order. `SHIPPED`: handed to the courier, on its way. */
export const COURIER_STATUSES = [
  'SHIPPED',
  'IN_TRANSIT',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'RETURNED',
] as const;
export const courierStatusSchema = z.enum(COURIER_STATUSES);
export type CourierStatus = z.infer<typeof courierStatusSchema>;

/**
 * What was done with an update. `applied`: the order changed. `unchanged`: it already said so.
 * `no_match`: no order with that tracking or order number. `ignored`: a status that means nothing
 * here (label printed, pickup scheduled), or one that would move the parcel backwards.
 * `not_ready`: the order cannot be shipped yet (unpaid, cancelled).
 */
export const COURIER_EVENT_RESULTS = [
  'applied',
  'unchanged',
  'no_match',
  'ignored',
  'not_ready',
] as const;
export const courierEventResultSchema = z.enum(COURIER_EVENT_RESULTS);
export type CourierEventResult = z.infer<typeof courierEventResultSchema>;

export const courierLinkSchema = z.object({
  id: z.uuid(),
  provider: courierProviderSchema,
  /** Where the courier posts updates. */
  webhookUrl: z.string(),
  /** Last characters of the token in use (the token itself is shown once). */
  tokenHint: z.string(),
  enabled: z.boolean(),
  notifyCustomer: z.boolean(),
  autoFulfill: z.boolean(),
  lastEventAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
});
export type CourierLink = z.infer<typeof courierLinkSchema>;

/** POST /admin/stores/:id/courier-updates */
export const courierConnectInputSchema = z.strictObject({ provider: courierProviderSchema });
export type CourierConnectInput = z.input<typeof courierConnectInputSchema>;

/** A new link or a new token: the only time the token is readable. */
export const courierSecretSchema = z.object({ link: courierLinkSchema, token: z.string() });
export type CourierSecret = z.infer<typeof courierSecretSchema>;

/** PUT /admin/stores/:id/courier-updates/:linkId */
export const courierSettingsInputSchema = z.strictObject({
  enabled: z.boolean(),
  notifyCustomer: z.boolean(),
  autoFulfill: z.boolean(),
});
export type CourierSettingsInput = z.input<typeof courierSettingsInputSchema>;

export const courierEventSchema = z.object({
  id: z.uuid(),
  provider: courierProviderSchema,
  orderId: z.uuid().nullable(),
  orderNumber: z.number().int().nullable(),
  trackingNumber: z.string().nullable(),
  courier: z.string().nullable(),
  rawStatus: z.string().nullable(),
  status: courierStatusSchema.nullable(),
  result: courierEventResultSchema,
  createdAt: z.iso.datetime(),
});
export type CourierEvent = z.infer<typeof courierEventSchema>;

export const courierOverviewSchema = z.object({
  links: z.array(courierLinkSchema),
  events: z.array(courierEventSchema),
});
export type CourierOverview = z.infer<typeof courierOverviewSchema>;

/**
 * The `custom` webhook's body. Give the tracking number of a shipped order, or the order number
 * of one that is not shipped yet (it is then marked shipped with this tracking).
 */
export const customCourierUpdateSchema = z
  .object({
    trackingNumber: z.string().trim().min(1).max(100).optional(),
    orderNumber: z.coerce.number().int().positive().optional(),
    status: z
      .string()
      .trim()
      .toLowerCase()
      .transform((value) => value.replace(/[\s-]+/g, '_'))
      .pipe(z.enum(['shipped', 'in_transit', 'out_for_delivery', 'delivered', 'returned'])),
    courier: z.string().trim().max(100).optional(),
    trackingUrl: z
      .url({ protocol: /^https?$/ })
      .max(500)
      .optional(),
  })
  .refine((v) => v.trackingNumber !== undefined || v.orderNumber !== undefined, {
    message: 'Send trackingNumber or orderNumber.',
  });
export type CustomCourierUpdate = z.input<typeof customCourierUpdateSchema>;
