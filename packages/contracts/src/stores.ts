import { z } from 'zod';
import { currencyCodeSchema, emailSchema } from './common.js';
import { permissionSchema, type StoreRole, storeRoleSchema } from './permissions.js';
import type { Theme } from './settings.js';

export const RESERVED_SUBDOMAINS = [
  'www',
  'admin',
  'api',
  'app',
  'mail',
  'platform',
  'static',
  'cdn',
  'assets',
  'support',
  'help',
  'status',
  'billing',
] as const;

export const subdomainSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'Use at least 3 characters')
  .max(40, 'Use at most 40 characters')
  .regex(
    /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/,
    'Use lowercase letters, numbers and hyphens (not at the start or end)',
  )
  .refine((value) => !(RESERVED_SUBDOMAINS as readonly string[]).includes(value), {
    message: 'This address is reserved',
  });

/** Answer to "can I use this store address?" while a merchant types it. */
export interface SubdomainCheck {
  /** The address as it would be saved (trimmed, lower case). */
  subdomain: string;
  available: boolean;
  /** Why it cannot be used, when it cannot. */
  reason: string | null;
}

/** Turns a store name into a store address suggestion, e.g. "Priya's Kurtis" → "priyas-kurtis". */
export function suggestSubdomain(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/g, '');
}

export const storeStatusSchema = z.enum(['ACTIVE', 'SUSPENDED', 'CLOSED']);

/** Onboarding questions: where the merchant heard of the platform, and their business. */
export const ONBOARDING_SOURCES = [
  { id: 'google', label: 'Google search' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'whatsapp', label: 'WhatsApp' },
  { id: 'friend', label: 'A friend or colleague' },
  { id: 'ai', label: 'ChatGPT or another AI' },
  { id: 'other', label: 'Somewhere else' },
] as const;
export const ONBOARDING_STAGES = [
  { id: 'starting', label: 'Just starting', text: 'I have an idea or products, not yet selling.' },
  { id: 'offline', label: 'Selling in person', text: 'I have a shop, stall or sell at events.' },
  {
    id: 'social',
    label: 'Selling on social media',
    text: 'Instagram, WhatsApp or Facebook orders.',
  },
  { id: 'online', label: 'Selling online already', text: 'Marketplaces or another website.' },
] as const;
export const ONBOARDING_CHANNELS = [
  { id: 'website', label: 'My own website' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'whatsapp', label: 'WhatsApp' },
  { id: 'marketplace', label: 'Amazon, Flipkart or Meesho' },
  { id: 'shop', label: 'A physical shop' },
  { id: 'none', label: 'Nowhere yet' },
] as const;
const ids = <T extends readonly { id: string }[]>(list: T) =>
  list.map((x) => x.id) as unknown as [T[number]['id'], ...T[number]['id'][]];

export const onboardingAnswersSchema = z.strictObject({
  heardFrom: z.enum(ids(ONBOARDING_SOURCES)).optional(),
  stage: z.enum(ids(ONBOARDING_STAGES)).optional(),
  channels: z
    .array(z.enum(ids(ONBOARDING_CHANNELS)))
    .max(ONBOARDING_CHANNELS.length)
    .optional(),
  industry: z.string().trim().max(40).optional(),
});
export type OnboardingAnswers = z.infer<typeof onboardingAnswersSchema>;

export const createStoreInputSchema = z.strictObject({
  name: z.string().trim().min(1, 'Enter a store name').max(100),
  subdomain: subdomainSchema,
  contactEmail: emailSchema,
  currency: currencyCodeSchema.default('USD'),
  onboarding: onboardingAnswersSchema.optional(),
});
export type CreateStoreInput = z.infer<typeof createStoreInputSchema>;

/** Hours before an abandoned-checkout email; null turns recovery emails off. */
export const ABANDONED_CHECKOUT_DELAYS = [1, 6, 10, 24] as const;
export const abandonedCheckoutDelaySchema = z
  .number()
  .int()
  .refine((h) => (ABANDONED_CHECKOUT_DELAYS as readonly number[]).includes(h), {
    message: `Choose ${ABANDONED_CHECKOUT_DELAYS.join(', ')} hours`,
  })
  .nullable();

export const updateStoreInputSchema = z.strictObject({
  name: z.string().trim().min(1).max(100).optional(),
  contactEmail: emailSchema.optional(),
  currency: currencyCodeSchema.optional(),
  timezone: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .refine((tz) => {
      try {
        new Intl.DateTimeFormat('en-US', { timeZone: tz });
        return true;
      } catch {
        return false;
      }
    }, 'Pick a time zone from the list')
    .optional(),
  abandonedCheckoutDelayHours: abandonedCheckoutDelaySchema.optional(),
});
export type UpdateStoreInput = z.infer<typeof updateStoreInputSchema>;

export const storeSummarySchema = z.object({
  id: z.uuid(),
  name: z.string(),
  subdomain: z.string(),
  status: storeStatusSchema,
  role: storeRoleSchema,
});
export type StoreSummary = z.infer<typeof storeSummarySchema>;

export const storeDetailSchema = storeSummarySchema.extend({
  contactEmail: z.string(),
  currency: z.string(),
  timezone: z.string(),
  abandonedCheckoutDelayHours: z.number().int().nullable(),
  permissions: z.array(permissionSchema),
  /** Billing lapsed: the storefront is offline and only billing pages work. */
  billingLocked: z.boolean(),
  /** When the free trial ends (null when not on a trial). */
  trialEndsAt: z.iso.datetime().nullable(),
  /** What the owner must do about billing: subscribe, authorise a mandate, fix a payment. */
  billingAction: z.enum(['subscribe', 'authorize', 'update_payment']).nullable(),
  closedAt: z.iso.datetime().nullable(),
  /** A closed store's data is permanently erased at this time unless it is reopened. */
  deletionScheduledAt: z.iso.datetime().nullable(),
  /** When the viewer is platform support inside the store (not a member): when access ends. */
  supportAccessEndsAt: z.iso.datetime().nullable().optional(),
  createdAt: z.iso.datetime(),
});
export type StoreDetail = z.infer<typeof storeDetailSchema>;

/** Days a closed store can still be reopened before its data is erased. */
export const STORE_DELETION_GRACE_DAYS = 30;

export const closeStoreInputSchema = z.strictObject({
  /** The owner types the store's address (subdomain) to confirm. */
  confirmSubdomain: z.string().trim().toLowerCase().min(1).max(63),
});

/**
 * One card on the store picker. Every number is gated by the same permission as the page it comes
 * from, so a field is null when this member may not see it (or the store is suspended).
 */
export interface StoreOverview extends StoreSummary {
  createdAt: string;
  currency: string;
  timezone: string;
  passwordProtected: boolean;
  /** The published theme and up to four product photos, to draw a preview of the store. */
  theme: Theme;
  photos: { url: string; alt: string }[];
  metrics: {
    /** Products on sale now. */
    products: number | null;
    customers: number | null;
    /** Paid orders, all time. */
    orders: number | null;
    lastOrderAt: string | null;
    /** Gross sales from orders paid in the last 30 days, in minor units. */
    sales30d: number | null;
  };
  /** Up to five names, earliest member first; `count` is the whole team. */
  team: { count: number; members: { name: string; role: StoreRole }[] } | null;
  plan: { name: string; status: string; trialEndsAt: string | null } | null;
}
