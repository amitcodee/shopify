import { z } from 'zod';
import { tagsInputSchema } from './tags.js';
import { passwordSchema } from './auth.js';
import { emailSchema, paginated } from './common.js';
import {
  financialStatusSchema,
  fulfillmentStatusSchema,
  orderListItemSchema,
  orderStatusSchema,
} from './orders.js';
import { productCardSchema } from './storefront.js';

/**
 * A mobile number. A bare 10-digit Indian mobile (starting 6-9) gets +91; other numbers need
 * their country code. Stored as "+<country code> <number>", e.g. "+91 9876543210".
 */
export const customerPhoneSchema = z
  .string()
  .trim()
  .max(30)
  .transform((raw, ctx) => {
    const compact = raw.replace(/[\s().-]/g, '');
    const local = compact.replace(/^0/, '');
    if (/^[6-9]\d{9}$/.test(local)) return `+91 ${local}`;
    const india = /^(?:\+?91)([6-9]\d{9})$/.exec(compact);
    if (india) return `+91 ${india[1]}`;
    if (/^\+\d{8,15}$/.test(compact)) return compact;
    ctx.addIssue({ code: 'custom', message: 'Enter a valid mobile number' });
    return z.NEVER;
  });

export const customerRegisterInputSchema = z.strictObject({
  name: z.string().trim().min(1, 'Enter your name').max(100),
  email: emailSchema,
  phone: customerPhoneSchema,
  password: passwordSchema,
  acceptsMarketing: z.boolean().default(false),
});

export const customerLoginInputSchema = z.strictObject({
  email: emailSchema,
  password: z.string().min(1).max(128),
});

export const customerTokenInputSchema = z.strictObject({
  token: z.string().min(10).max(200),
  password: passwordSchema,
});

/** Confirms a sign-up from the browser that made it: the emailed token plus that browser's claim. */
export const customerVerifyInputSchema = z.strictObject({
  token: z.string().min(10).max(200),
  claim: z.string().min(10).max(200),
});

export const customerEmailInputSchema = z.strictObject({ email: emailSchema });

export const customerSessionSchema = z.object({
  token: z.string(),
  expiresAt: z.iso.datetime(),
  customer: z.object({ id: z.uuid(), email: z.string(), name: z.string().nullable() }),
});
export type CustomerSession = z.infer<typeof customerSessionSchema>;

export const customerRegisterResultSchema = z.discriminatedUnion('status', [
  z.object({ status: z.literal('created'), session: customerSessionSchema }),
  /**
   * A link was emailed to prove the address (prevents takeover). `claim` stays in the browser
   * that signed up: with it, opening the link confirms the account with the password already
   * chosen. Without it (another device, or someone else's sign-up) the link asks for a password.
   */
  z.object({ status: z.literal('activation_sent'), claim: z.string() }),
]);
export type CustomerRegisterResult = z.infer<typeof customerRegisterResultSchema>;

export const customerAccountSchema = z.object({
  id: z.uuid(),
  email: z.string(),
  name: z.string().nullable(),
  phone: z.string().nullable(),
  acceptsMarketing: z.boolean(),
  createdAt: z.iso.datetime(),
  /** Gets "review your purchase" emails (Product reviews app); the customer can turn them off. */
  reviewEmails: z.boolean(),
  addressCount: z.number().int(),
  wishlistCount: z.number().int(),
  /** Placed orders in total (the list below holds the latest 50, or none with `?orders=0`). */
  orderCount: z.number().int(),
  orders: z.array(
    z.object({
      number: z.number().int(),
      status: orderStatusSchema,
      financialStatus: financialStatusSchema,
      fulfillmentStatus: fulfillmentStatusSchema,
      cashOnDelivery: z.boolean(),
      /** Where the latest shipment is, once shipped. */
      deliveryStatus: z
        .enum(['IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'RETURNED'])
        .nullable(),
      itemCount: z.number().int(),
      /** First few line titles, for the order list. */
      titles: z.array(z.string()),
      /** Thumbnails of the first few lines (lines without a photo are skipped). */
      images: z.array(z.string()),
      total: z.number().int(),
      currency: z.string(),
      createdAt: z.iso.datetime(),
    }),
  ),
});
export type CustomerAccount = z.infer<typeof customerAccountSchema>;

export const adminCustomerSchema = z.object({
  id: z.uuid(),
  email: z.string(),
  name: z.string().nullable(),
  phone: z.string().nullable(),
  hasAccount: z.boolean(),
  acceptsMarketing: z.boolean(),
  tags: z.array(z.string()),
  ordersCount: z.number().int(),
  totalSpent: z.number().int(),
  createdAt: z.iso.datetime(),
});
export type AdminCustomer = z.infer<typeof adminCustomerSchema>;

/** POST /admin/stores/:id/customers (create) and PUT …/customers/:customerId (edit). */
export const adminCustomerInputSchema = z.strictObject({
  email: z.email('Enter a valid email address.').trim().toLowerCase().max(254),
  name: z.string().trim().max(120).nullable().optional(),
  phone: z
    .string()
    .trim()
    .max(30)
    .nullable()
    .optional()
    .transform((v) => (v ? v : null))
    .pipe(customerPhoneSchema.nullable()),
  note: z.string().trim().max(5000).nullable().optional(),
  tags: tagsInputSchema.default([]),
  acceptsMarketing: z.boolean().default(false),
});
export type AdminCustomerInput = z.input<typeof adminCustomerInputSchema>;
export const adminCustomerListSchema = paginated(adminCustomerSchema);

/** PUT /storefront/customers/me/review-emails */
export const reviewEmailsInputSchema = z.strictObject({ enabled: z.boolean() });

/** PUT /storefront/customers/me */
export const customerProfileInputSchema = z.strictObject({
  name: z.string().trim().min(1, 'Enter your name').max(100),
  phone: customerPhoneSchema,
  acceptsMarketing: z.boolean().default(false),
});
export type CustomerProfileInput = z.infer<typeof customerProfileInputSchema>;

/** POST /storefront/customers/me/password */
export const customerPasswordChangeInputSchema = z.strictObject({
  currentPassword: z.string().min(1, 'Enter your current password').max(128),
  newPassword: passwordSchema,
});

/** A saved delivery address in the shopper's address book. */
export const customerAddressInputSchema = z.strictObject({
  label: z.string().trim().max(30).optional(),
  name: z.string().trim().min(1, 'Enter a name').max(100),
  phone: customerPhoneSchema,
  line1: z.string().trim().min(1, 'Enter an address').max(200),
  line2: z.string().trim().max(200).optional(),
  city: z.string().trim().min(1, 'Enter a city').max(100),
  region: z.string().trim().max(100).optional(),
  postalCode: z.string().trim().min(1, 'Enter a PIN / postal code').max(20),
  country: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2}$/, 'Use a 2-letter country code'),
  isDefault: z.boolean().default(false),
});
export type CustomerAddressInput = z.infer<typeof customerAddressInputSchema>;

export const customerAddressSchema = z.object({
  id: z.uuid(),
  label: z.string().nullable(),
  name: z.string(),
  phone: z.string(),
  line1: z.string(),
  line2: z.string().nullable(),
  city: z.string(),
  region: z.string().nullable(),
  postalCode: z.string(),
  country: z.string(),
  isDefault: z.boolean(),
});
export type CustomerAddress = z.infer<typeof customerAddressSchema>;

/** Most addresses one customer can save. */
export const MAX_CUSTOMER_ADDRESSES = 20;
/** Most products one customer can keep in the wishlist. */
export const MAX_WISHLIST_ITEMS = 200;

export const customerWishlistSchema = z.object({
  productIds: z.array(z.uuid()),
  items: z.array(productCardSchema),
});
export type CustomerWishlist = z.infer<typeof customerWishlistSchema>;

export const adminCustomerDetailSchema = adminCustomerSchema.extend({
  note: z.string().nullable(),
  addresses: z.array(customerAddressSchema),
  /** Products the customer saved (live ones). */
  wishlist: z.array(
    z.object({
      id: z.uuid(),
      title: z.string(),
      handle: z.string(),
      imageUrl: z.string().nullable(),
    }),
  ),
  orders: z.array(orderListItemSchema),
  /** When the customer turned off review request emails; only they can turn them back on. */
  reviewEmailsOptOutAt: z.iso.datetime().nullable(),
});
export type AdminCustomerDetail = z.infer<typeof adminCustomerDetailSchema>;
