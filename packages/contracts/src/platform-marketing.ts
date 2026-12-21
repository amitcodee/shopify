import { z } from 'zod';
import { emailSchema, paginated } from './common.js';
import { platformStoreRefSchema } from './platform-commerce.js';

/**
 * MakeeShop's own marketing: emails to people who use MakeeShop (platform users) and to uploaded
 * sales leads. Shoppers of merchants' stores are never an audience: they gave their address to
 * the store, not to MakeeShop.
 */

export const marketingAudienceSchema = z.enum([
  /** Opened a plan checkout in the last 30 days and did not finish it. */
  'checkout_abandoned',
  /** Owns a store, none of them on a paid plan. */
  'not_subscribed',
  /** Owns a store on a paid plan. */
  'subscribed',
  /** Signed up, no store yet. */
  'no_store',
  'all_users',
  /** Uploaded contacts who have not signed up. */
  'leads',
]);
export type MarketingAudience = z.infer<typeof marketingAudienceSchema>;

/** The text of a marketing email. `{{name}}` becomes the person's first name. */
export const marketingContentSchema = z.strictObject({
  subject: z.string().trim().min(3).max(150),
  heading: z.string().trim().min(3).max(150),
  /** Blank lines separate paragraphs. */
  body: z.string().trim().min(10).max(5000),
  buttonLabel: z.string().trim().min(2).max(40),
  buttonUrl: z.url({ protocol: /^https?$/ }).max(500),
});
export type MarketingContent = z.infer<typeof marketingContentSchema>;

export const sendCampaignInputSchema = marketingContentSchema.extend({
  audience: marketingAudienceSchema,
});

/** The reminder sent on its own to people who leave a plan checkout. */
export const checkoutReminderInputSchema = marketingContentSchema.extend({ enabled: z.boolean() });

export const marketingCampaignSchema = z.object({
  id: z.uuid(),
  audience: marketingAudienceSchema,
  subject: z.string(),
  status: z.enum(['SENDING', 'SENT', 'STOPPED']),
  recipients: z.number().int(),
  sent: z.number().int(),
  failed: z.number().int(),
  createdAt: z.iso.datetime(),
});
export type MarketingCampaign = z.infer<typeof marketingCampaignSchema>;

export const marketingOverviewSchema = z.object({
  audiences: z.array(
    z.object({
      id: marketingAudienceSchema,
      /** People who would get an email now (unsubscribed ones are left out). */
      count: z.number().int(),
      /** Ready-made text to start from. */
      draft: marketingContentSchema,
    }),
  ),
  reminder: marketingContentSchema.extend({
    enabled: z.boolean(),
    sent: z.number().int(),
  }),
  campaigns: z.array(marketingCampaignSchema),
  /** Emails still waiting to go out, and the most sent in 24 hours. */
  queued: z.number().int(),
  sentToday: z.number().int(),
  dailyLimit: z.number().int(),
  unsubscribed: z.number().int(),
});
export type MarketingOverview = z.infer<typeof marketingOverviewSchema>;

// ── Leads ────────────────────────────────────────────────────────────────────────────────────

export const LEAD_IMPORT_BATCH = 500;

export const importLeadsInputSchema = z.strictObject({
  /** Where the list came from, e.g. "Delhi expo 2026". */
  source: z.string().trim().min(2).max(100),
  /** The admin confirms these people agreed to be emailed. */
  consent: z.literal(true),
  rows: z
    .array(
      z.strictObject({
        email: emailSchema,
        name: z.string().trim().max(100).nullable(),
        phone: z.string().trim().max(30).nullable(),
      }),
    )
    .min(1)
    .max(LEAD_IMPORT_BATCH),
});
export const importLeadsResultSchema = z.object({
  added: z.number().int(),
  /** Already on the list. */
  duplicates: z.number().int(),
  /** Already a MakeeShop user, so not a lead. */
  existingUsers: z.number().int(),
});
export type ImportLeadsResult = z.infer<typeof importLeadsResultSchema>;

export const leadQuerySchema = z.strictObject({
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});

export const marketingLeadSchema = z.object({
  id: z.uuid(),
  email: z.string(),
  name: z.string().nullable(),
  phone: z.string().nullable(),
  source: z.string(),
  /** `joined` = signed up since, so they now count as a user. */
  state: z.enum(['lead', 'joined', 'unsubscribed']),
  createdAt: z.iso.datetime(),
});
export type MarketingLead = z.infer<typeof marketingLeadSchema>;
export const marketingLeadPageSchema = paginated(marketingLeadSchema);
export type MarketingLeadPage = z.infer<typeof marketingLeadPageSchema>;

// ── Invoices ─────────────────────────────────────────────────────────────────────────────────

export const platformInvoiceQuerySchema = z.strictObject({
  /** `platform`: MakeeShop's invoices to stores. `merchant`: stores' paid orders. */
  side: z.enum(['platform', 'merchant']).default('platform'),
  /** Store name or address. */
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});

export const platformInvoiceRowSchema = z.object({
  id: z.uuid(),
  /** Null when the store is not GST-registered and issued no invoice for the order. */
  number: z.string().nullable(),
  store: platformStoreRefSchema.nullable(),
  /** The plan, or the order and its buyer. */
  description: z.string(),
  /** Total paid, tax included. */
  amount: z.number().int(),
  tax: z.number().int(),
  currency: z.string(),
  status: z.string(),
  /** Paid in a sandbox: no real money moved. */
  test: z.boolean(),
  createdAt: z.iso.datetime(),
});
export type PlatformInvoiceRow = z.infer<typeof platformInvoiceRowSchema>;

const money = z.array(z.object({ currency: z.string(), amount: z.number().int() }));
export const platformInvoicePageSchema = paginated(platformInvoiceRowSchema).extend({
  revenue: z.object({
    platformAllTime: money,
    platform30d: money,
    merchantAllTime: money,
    merchant30d: money,
  }),
});
export type PlatformInvoicePage = z.infer<typeof platformInvoicePageSchema>;
