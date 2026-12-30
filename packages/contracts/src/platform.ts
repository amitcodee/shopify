import { z } from 'zod';
import { paginated } from './common.js';

// ── Plans & billing ────────────────────────────────────────────────────────────

const limit = z.number().int().min(0).max(10_000_000).nullable();

/** Paid capabilities a plan can unlock. */
export const PLAN_FEATURES = [
  {
    key: 'developer_api',
    label: 'Developer API',
    description: 'Admin API access tokens for custom apps and scripts.',
  },
  {
    key: 'webhooks',
    label: 'Webhooks',
    description: "Signed event notifications to the merchant's own URLs.",
  },
  {
    key: 'integrations',
    label: 'Integrations',
    description: 'Third-party connections such as live Google Sheets feeds.',
  },
  {
    key: 'premium_templates',
    label: 'Premium templates',
    description: 'Every premium template design included, with no per-template purchase.',
  },
  {
    key: 'custom_themes',
    label: 'Design your own themes',
    description: 'Build and save your own themes from blocks in the theme editor.',
  },
  {
    key: 'whatsapp_updates',
    label: 'WhatsApp order updates',
    description:
      "Order confirmations and shipping updates from the merchant's own WhatsApp number (paid subscriptions only, not during the trial).",
  },
] as const;
export const planFeatureSchema = z.enum([
  'developer_api',
  'webhooks',
  'integrations',
  'premium_templates',
  'custom_themes',
  'whatsapp_updates',
]);
export type PlanFeature = z.infer<typeof planFeatureSchema>;

export const planInputSchema = z.strictObject({
  code: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{2,30}$/, 'Use lowercase letters, numbers and hyphens'),
  name: z.string().trim().min(1).max(60),
  priceMonthly: z.number().int().min(0).max(10_000_000),
  /** Price for a year paid at once (null = monthly only). No intro price applies to it. */
  priceYearly: z.number().int().min(100).max(100_000_000).nullable().default(null),
  currency: z.enum(['INR', 'USD']).default('INR'),
  /** Free days before the first charge; 0 = no trial. */
  trialDays: z.number().int().min(0).max(90).default(7),
  /** Introductory monthly price for the first `introCycles` months (null = none). */
  introPrice: z.number().int().min(100).max(10_000_000).nullable().default(null),
  introCycles: z.number().int().min(0).max(24).default(0),
  /** Razorpay subscription offer (created in its Dashboard) that applies the intro discount. */
  razorpayOfferId: z
    .string()
    .trim()
    .regex(/^offer_[A-Za-z0-9]{14}$/, 'Paste the offer id from the Razorpay Dashboard (offer_…)')
    .nullable()
    .default(null),
  maxProducts: limit,
  maxStaff: limit,
  maxOrdersPerMonth: limit,
  transactionFeeBps: z.number().int().min(0).max(10_000).default(0),
  features: z.array(planFeatureSchema).max(10).default([]),
  active: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(1000).default(0),
});
export type PlanInput = z.input<typeof planInputSchema>;

export const planSchema = z.object({
  id: z.uuid(),
  code: z.string(),
  name: z.string(),
  priceMonthly: z.number().int(),
  priceYearly: z.number().int().nullable(),
  currency: z.string(),
  trialDays: z.number().int(),
  introPrice: z.number().int().nullable(),
  introCycles: z.number().int(),
  razorpayOfferId: z.string().nullable(),
  maxProducts: z.number().int().nullable(),
  maxStaff: z.number().int().nullable(),
  maxOrdersPerMonth: z.number().int().nullable(),
  transactionFeeBps: z.number().int(),
  features: z.array(planFeatureSchema),
  active: z.boolean(),
  isDefault: z.boolean(),
  sortOrder: z.number().int(),
});
export type Plan = z.infer<typeof planSchema>;

export const subscriptionStatusSchema = z.enum([
  'TRIALING',
  'ACTIVE',
  'PAST_DUE',
  'CANCELLED',
  'EXPIRED',
]);
export type SubscriptionStatus = z.infer<typeof subscriptionStatusSchema>;

/**
 * What the merchant must do next: start a subscription (trial running or ended), authorise the
 * payment mandate (e.g. after the intro months on their own mandate), or fix a failing payment.
 */
export const billingActionSchema = z.enum(['subscribe', 'authorize', 'update_payment']);
export type BillingAction = z.infer<typeof billingActionSchema>;

export const usageSchema = z.object({
  products: z.number().int(),
  staff: z.number().int(),
  ordersThisMonth: z.number().int(),
});
export type Usage = z.infer<typeof usageSchema>;

export const billingIntervalSchema = z.enum(['month', 'year']);
export type BillingInterval = z.infer<typeof billingIntervalSchema>;

/** GST on MakeeShop's own charges (plans and premium templates), added on top of the price. */
export const PLATFORM_GST_PERCENT = 18;

/** GST added to a MakeeShop price, in minor units. Only rupee prices carry GST. */
export function platformGst(price: number, currency: string): number {
  return currency === 'INR' ? Math.round((price * PLATFORM_GST_PERCENT) / 100) : 0;
}

/** What is charged for a MakeeShop price: ₹99 becomes ₹116.82. */
export function withPlatformGst(price: number, currency: string): number {
  return price + platformGst(price, currency);
}

/** What a year costs against twelve monthly payments, in whole percent (0 when no saving). */
export function yearlySavingPercent(plan: { priceMonthly: number; priceYearly: number | null }) {
  if (!plan.priceYearly || plan.priceMonthly <= 0) return 0;
  return Math.max(0, Math.round((1 - plan.priceYearly / (plan.priceMonthly * 12)) * 100));
}

export const billingOverviewSchema = z.object({
  plan: planSchema,
  /** How the current plan is charged. */
  interval: billingIntervalSchema,
  status: subscriptionStatusSchema,
  currentPeriodEnd: z.iso.datetime(),
  trialEndsAt: z.iso.datetime().nullable(),
  pendingPlan: planSchema.nullable(),
  provider: z.string(),
  /** The storefront is offline and the admin is limited to billing until the store pays. */
  locked: z.boolean(),
  /** Payment is failing: the store keeps working until this time. */
  graceEndsAt: z.iso.datetime().nullable(),
  cancelAtPeriodEnd: z.boolean(),
  /** The store can still get the introductory price (never used before). */
  introAvailable: z.boolean(),
  /** Billed at the intro price right now. */
  onIntroPrice: z.boolean(),
  /**
   * The current payment mandate charges GST on top of the plan price. False for mandates set up
   * while prices included GST: they keep their amount until the merchant subscribes again.
   */
  gstAdded: z.boolean(),
  /** The store's GSTIN, printed on MakeeShop's invoices to it (null = none saved). */
  gstin: z.string().nullable(),
  action: billingActionSchema.nullable(),
  usage: usageSchema,
  plans: z.array(planSchema),
  invoices: z.array(
    z.object({
      id: z.uuid(),
      /** Printed invoice number, e.g. MES/2026-27/000001. */
      number: z.string(),
      planName: z.string(),
      amount: z.number().int(),
      currency: z.string(),
      status: z.enum(['OPEN', 'PAID', 'VOID']),
      periodStart: z.iso.datetime(),
      periodEnd: z.iso.datetime(),
      createdAt: z.iso.datetime(),
    }),
  ),
});
export type BillingOverview = z.infer<typeof billingOverviewSchema>;

export const changePlanInputSchema = z.strictObject({
  planId: z.uuid(),
  interval: billingIntervalSchema.default('month'),
});

/** Opens Razorpay Checkout in the admin to authorise a subscription mandate. */
export const razorpayCheckoutSchema = z.object({
  provider: z.literal('razorpay'),
  keyId: z.string(),
  subscriptionId: z.string(),
  /** Hosted page for the same authorisation, used when Checkout cannot open. */
  shortUrl: z.string().nullable(),
  name: z.string(),
  description: z.string(),
  email: z.string(),
  /**
   * The launch offer is attached. Razorpay offers name one payment method (the platform's is
   * UPI) and refuse the others, so Checkout shows only that method.
   */
  upiOnly: z.boolean().default(false),
});
export type RazorpayCheckout = z.infer<typeof razorpayCheckoutSchema>;

export const changePlanResultSchema = z.object({
  /** Set when the provider needs the merchant to complete payment on a hosted page. */
  checkoutUrl: z.string().nullable(),
  /** Set when the merchant authorises the payment in Razorpay Checkout inside the admin. */
  checkout: razorpayCheckoutSchema.nullable(),
  billing: billingOverviewSchema,
});

export const confirmRazorpaySubscriptionInputSchema = z.strictObject({
  paymentId: z
    .string()
    .trim()
    .regex(/^pay_[A-Za-z0-9]{6,30}$/),
  subscriptionId: z
    .string()
    .trim()
    .regex(/^sub_[A-Za-z0-9]{6,30}$/),
  signature: z
    .string()
    .trim()
    .regex(/^[a-f0-9]{64}$/),
});
export type ChangePlanResult = z.infer<typeof changePlanResultSchema>;

// ── Platform admin ─────────────────────────────────────────────────────────────

export const platformOverviewSchema = z.object({
  stores: z.object({
    total: z.number().int(),
    active: z.number().int(),
    suspended: z.number().int(),
  }),
  users: z.number().int(),
  merchants: z.number().int(),
  /** Monthly recurring revenue from paid, active subscriptions (minor units of `mrrCurrency`). */
  mrr: z.number().int(),
  mrrCurrency: z.string(),
  paidOrders30d: z.number().int(),
  /** Gross merchandise volume per currency in the last 30 days. */
  gmv30d: z.array(z.object({ currency: z.string(), amount: z.number().int() })),
  /** Platform transaction fees collected on paid orders in the last 30 days, per currency. */
  fees30d: z.array(z.object({ currency: z.string(), amount: z.number().int() })),
  /** Stores whose payout account can accept payments. */
  storesAcceptingPayments: z.number().int(),
  planBreakdown: z.array(z.object({ plan: z.string(), stores: z.number().int() })),
  /** Stores by billing state. `comped` = plan assigned by the platform (no charge). */
  funnel: z.object({
    trialing: z.number().int(),
    paying: z.number().int(),
    comped: z.number().int(),
    pastDue: z.number().int(),
    expired: z.number().int(),
    cancelled: z.number().int(),
  }),
  newStores30d: z.number().int(),
  newStoresPrev30d: z.number().int(),
  /** New stores per UTC day, oldest first: the last 30 days, then the 30 before them. */
  signups: z.object({
    current: z.array(z.object({ date: z.string(), count: z.number().int() })),
    previous: z.array(z.object({ date: z.string(), count: z.number().int() })),
  }),
  /** Live (non-sandbox) amounts only. */
  platformRevenue30d: z.array(z.object({ currency: z.string(), amount: z.number().int() })),
  platformRevenuePrev30d: z.array(z.object({ currency: z.string(), amount: z.number().int() })),
  liveGmv30d: z.array(z.object({ currency: z.string(), amount: z.number().int() })),
  liveGmvPrev30d: z.array(z.object({ currency: z.string(), amount: z.number().int() })),
  /** Things an operator should look at today; each is a count with a link target. */
  attention: z.object({
    billingLocked: z.number().int(),
    pastDue: z.number().int(),
    trialsEndingSoon: z.number().int(),
    suspended: z.number().int(),
    lockedUsers: z.number().int(),
    failedEmails: z.number().int(),
    failedWebhooks: z.number().int(),
    stuckRefunds: z.number().int(),
  }),
  recentStores: z.array(
    z.object({
      id: z.uuid(),
      name: z.string(),
      subdomain: z.string(),
      ownerEmail: z.string(),
      plan: z.string(),
      subscriptionStatus: subscriptionStatusSchema,
      createdAt: z.iso.datetime(),
    }),
  ),
});
export type PlatformOverview = z.infer<typeof platformOverviewSchema>;

export const platformStoreSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  subdomain: z.string(),
  status: z.enum(['ACTIVE', 'SUSPENDED', 'CLOSED']),
  suspendedReason: z.string().nullable(),
  ownerEmail: z.string(),
  plan: z.string(),
  subscriptionStatus: subscriptionStatusSchema,
  /** Payout account status, or null when the store has not connected one. */
  paymentsStatus: z.enum(['ONBOARDING', 'ACTIVE', 'RESTRICTED', 'DISCONNECTED']).nullable(),
  usage: usageSchema,
  createdAt: z.iso.datetime(),
});
export type PlatformStore = z.infer<typeof platformStoreSchema>;
export const platformStoreListSchema = paginated(platformStoreSchema);

/** Billing filters for the platform store list. */
export const platformStoreBillingFilterSchema = z.enum([
  'trialing',
  'trial_ending',
  'paying',
  'comped',
  'past_due',
  'expired',
  'cancelled',
  'locked',
]);
export type PlatformStoreBillingFilter = z.infer<typeof platformStoreBillingFilterSchema>;

export const platformStoreQuerySchema = z.strictObject({
  q: z.string().trim().max(100).optional(),
  status: z.enum(['ACTIVE', 'SUSPENDED', 'CLOSED']).optional(),
  billing: platformStoreBillingFilterSchema.optional(),
  planId: z.uuid().optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});

export const suspendStoreInputSchema = z.strictObject({
  reason: z.string().trim().min(3).max(500),
});

export const setStorePlanInputSchema = z.strictObject({
  planId: z.uuid(),
  status: subscriptionStatusSchema.default('ACTIVE'),
});

export const platformUserSchema = z.object({
  id: z.uuid(),
  email: z.string(),
  name: z.string(),
  platformRole: z.enum(['NONE', 'SUPPORT', 'SUPER_ADMIN']),
  disabled: z.boolean(),
  stores: z.number().int(),
  createdAt: z.iso.datetime(),
});
export type PlatformUser = z.infer<typeof platformUserSchema>;
export const platformUserListSchema = paginated(platformUserSchema);

export const platformSettingsSchema = z.strictObject({
  signupsEnabled: z.boolean().default(true),
  supportEmail: z.email().default('support@example.com'),
  /** Optional banner shown in the merchant admin. */
  adminNotice: z.string().trim().max(300).default(''),
  /** The operator's legal identity, shown on the marketing site's legal and contact pages. */
  legalName: z.string().trim().max(200).default(''),
  registeredAddress: z.string().trim().max(500).default(''),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^$|^[0-9]{2}[A-Z0-9]{13}$/, 'Enter a 15-character GSTIN')
    .default(''),
  supportPhone: z.string().trim().max(30).default(''),
  /** Grievance Officer (India: IT Rules 2021, Consumer Protection (E-Commerce) Rules 2020). */
  grievanceOfficerName: z.string().trim().max(120).default(''),
  grievanceOfficerEmail: z.union([z.literal(''), z.email()]).default(''),
});
export type PlatformSettings = z.output<typeof platformSettingsSchema>;

/** What the marketing site may show publicly about the operator. Empty values are null. */
export const publicContactSchema = z.object({
  supportEmail: z.email().nullable(),
  legalName: z.string().nullable(),
  registeredAddress: z.string().nullable(),
  gstin: z.string().nullable(),
  supportPhone: z.string().nullable(),
  grievanceOfficerName: z.string().nullable(),
  grievanceOfficerEmail: z.email().nullable(),
});
export type PublicContact = z.infer<typeof publicContactSchema>;

export const platformAuditEntrySchema = z.object({
  id: z.uuid(),
  actor: z.object({ id: z.uuid(), email: z.string() }).nullable(),
  action: z.string(),
  targetType: z.string(),
  targetId: z.string().nullable(),
  data: z.unknown().nullable(),
  createdAt: z.iso.datetime(),
});
export type PlatformAuditEntry = z.infer<typeof platformAuditEntrySchema>;
export const platformAuditPageSchema = paginated(platformAuditEntrySchema);

// ── Platform admin: details and payments ───────────────────────────────────────

const moneyByCurrencySchema = z.array(z.object({ currency: z.string(), amount: z.number().int() }));

export const platformStoreDetailSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  subdomain: z.string(),
  contactEmail: z.string(),
  currency: z.string(),
  timezone: z.string(),
  status: z.enum(['ACTIVE', 'SUSPENDED', 'CLOSED']),
  suspendedReason: z.string().nullable(),
  billingLocked: z.boolean(),
  closedAt: z.iso.datetime().nullable(),
  deletionScheduledAt: z.iso.datetime().nullable(),
  template: z.string(),
  codEnabled: z.boolean(),
  gstin: z.string().nullable(),
  /** Answers from the onboarding wizard (where they heard of us, business stage, channels). */
  onboarding: z
    .object({
      heardFrom: z.string().optional(),
      stage: z.string().optional(),
      channels: z.array(z.string()).optional(),
      industry: z.string().optional(),
    })
    .nullable(),
  createdAt: z.iso.datetime(),
  owner: z.object({ id: z.uuid(), email: z.string(), name: z.string() }),
  domains: z.array(z.object({ hostname: z.string(), verified: z.boolean() })),
  subscription: z
    .object({
      plan: z.string(),
      status: subscriptionStatusSchema,
      provider: z.string(),
      providerRef: z.string().nullable(),
      currentPeriodStart: z.iso.datetime(),
      currentPeriodEnd: z.iso.datetime(),
      trialEndsAt: z.iso.datetime().nullable(),
      graceEndsAt: z.iso.datetime().nullable(),
      cancelAtPeriodEnd: z.boolean(),
      lastSyncedAt: z.iso.datetime().nullable(),
    })
    .nullable(),
  /** Merchant-owned payment gateways (keys are never returned). */
  gateways: z.array(
    z.object({
      provider: z.string(),
      mode: z.string(),
      keyHint: z.string(),
      active: z.boolean(),
      verifiedAt: z.iso.datetime(),
    }),
  ),
  payoutAccount: z
    .object({
      provider: z.string(),
      status: z.string(),
      chargesEnabled: z.boolean(),
      payoutsEnabled: z.boolean(),
    })
    .nullable(),
  members: z.array(
    z.object({
      userId: z.uuid(),
      email: z.string(),
      name: z.string(),
      role: z.enum(['OWNER', 'ADMIN', 'STAFF']),
      joinedAt: z.iso.datetime(),
    }),
  ),
  counts: z.object({
    products: z.number().int(),
    customers: z.number().int(),
    orders: z.number().int(),
    paidOrders: z.number().int(),
    reviews: z.number().int(),
  }),
  salesAllTime: moneyByCurrencySchema,
  sales30d: moneyByCurrencySchema,
  refundedAllTime: moneyByCurrencySchema,
  recentOrders: z.array(
    z.object({
      id: z.uuid(),
      number: z.number().int(),
      total: z.number().int(),
      currency: z.string(),
      status: z.string(),
      financialStatus: z.string(),
      paymentProvider: z.string(),
      test: z.boolean(),
      createdAt: z.iso.datetime(),
    }),
  ),
  invoices: z.array(
    z.object({
      id: z.uuid(),
      planName: z.string(),
      amount: z.number().int(),
      currency: z.string(),
      status: z.enum(['OPEN', 'PAID', 'VOID']),
      periodStart: z.iso.datetime(),
      periodEnd: z.iso.datetime(),
      createdAt: z.iso.datetime(),
    }),
  ),
  templatePurchases: z.array(
    z.object({
      id: z.uuid(),
      styleLabel: z.string(),
      amount: z.number().int(),
      currency: z.string(),
      status: z.string(),
      createdAt: z.iso.datetime(),
      paidAt: z.iso.datetime().nullable(),
    }),
  ),
  audit: z.array(
    z.object({
      action: z.string(),
      actorEmail: z.string().nullable(),
      createdAt: z.iso.datetime(),
    }),
  ),
});
export type PlatformStoreDetail = z.infer<typeof platformStoreDetailSchema>;

export const platformUserDetailSchema = z.object({
  id: z.uuid(),
  email: z.string(),
  name: z.string(),
  platformRole: z.enum(['NONE', 'SUPPORT', 'SUPER_ADMIN']),
  disabled: z.boolean(),
  emailVerified: z.boolean(),
  twoFactorEnabled: z.boolean(),
  lockedUntil: z.iso.datetime().nullable(),
  failedLoginCount: z.number().int(),
  createdAt: z.iso.datetime(),
  lastActiveAt: z.iso.datetime().nullable(),
  stores: z.array(
    z.object({
      id: z.uuid(),
      name: z.string(),
      subdomain: z.string(),
      role: z.enum(['OWNER', 'ADMIN', 'STAFF']),
      status: z.enum(['ACTIVE', 'SUSPENDED', 'CLOSED']),
      plan: z.string(),
      subscriptionStatus: subscriptionStatusSchema,
    }),
  ),
  sessions: z.array(
    z.object({
      createdAt: z.iso.datetime(),
      lastUsedAt: z.iso.datetime(),
      expiresAt: z.iso.datetime(),
      ipAddress: z.string().nullable(),
      userAgent: z.string().nullable(),
    }),
  ),
  apiTokens: z.number().int(),
});
export type PlatformUserDetail = z.infer<typeof platformUserDetailSchema>;

export const platformPaymentKindSchema = z.enum(['subscriptions', 'templates', 'sales']);
export type PlatformPaymentKind = z.infer<typeof platformPaymentKindSchema>;

export const platformPaymentQuerySchema = z.strictObject({
  kind: platformPaymentKindSchema.default('subscriptions'),
  q: z.string().trim().max(100).optional(),
  status: z.string().trim().max(30).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});

/** One money movement: a subscription invoice, a template purchase or a store's sale. */
export const platformPaymentSchema = z.object({
  id: z.uuid(),
  kind: platformPaymentKindSchema,
  store: z.object({ id: z.uuid(), name: z.string(), subdomain: z.string() }).nullable(),
  description: z.string(),
  amount: z.number().int(),
  currency: z.string(),
  status: z.string(),
  provider: z.string().nullable(),
  providerRef: z.string().nullable(),
  /** Platform fee taken on a sale (0 when the store uses its own gateway). */
  fee: z.number().int(),
  refunded: z.number().int(),
  createdAt: z.iso.datetime(),
});
export type PlatformPayment = z.infer<typeof platformPaymentSchema>;

export const platformPaymentSummarySchema = z.object({
  /** What the platform earned: paid subscription invoices and template purchases. */
  platformRevenueAllTime: moneyByCurrencySchema,
  platformRevenue30d: moneyByCurrencySchema,
  /** Merchants' successful live sales through any gateway (sandbox payments not counted). */
  salesAllTime: moneyByCurrencySchema,
  sales30d: moneyByCurrencySchema,
  refundsAllTime: moneyByCurrencySchema,
  counts: z.object({
    subscriptions: z.number().int(),
    templates: z.number().int(),
    sales: z.number().int(),
  }),
});
export type PlatformPaymentSummary = z.infer<typeof platformPaymentSummarySchema>;

export const platformPaymentPageSchema = paginated(platformPaymentSchema).extend({
  summary: platformPaymentSummarySchema,
});
export type PlatformPaymentPage = z.infer<typeof platformPaymentPageSchema>;

// ── Platform admin: system health ──────────────────────────────────────────────

export const platformSystemSchema = z.object({
  generatedAt: z.iso.datetime(),
  /** Transactional outbox (emails and other side effects). */
  outbox: z.object({
    pending: z.number().int(),
    failed: z.number().int(),
    sent24h: z.number().int(),
    oldestPendingAt: z.iso.datetime().nullable(),
    recentFailures: z.array(
      z.object({
        id: z.uuid(),
        type: z.string(),
        attempts: z.number().int(),
        lastError: z.string().nullable(),
        createdAt: z.iso.datetime(),
      }),
    ),
  }),
  /** Merchants' outgoing webhooks. */
  webhooks: z.object({
    pending: z.number().int(),
    failed: z.number().int(),
    delivered24h: z.number().int(),
    recentFailures: z.array(
      z.object({
        id: z.uuid(),
        store: z.object({ id: z.uuid(), name: z.string() }).nullable(),
        topic: z.string(),
        attempts: z.number().int(),
        lastStatusCode: z.number().int().nullable(),
        lastError: z.string().nullable(),
        createdAt: z.iso.datetime(),
      }),
    ),
  }),
  /** Incoming payment-provider events in the last 24 hours. */
  providerEvents: z.array(
    z.object({
      provider: z.string(),
      received24h: z.number().int(),
      unprocessed: z.number().int(),
      lastReceivedAt: z.iso.datetime().nullable(),
    }),
  ),
  /** Refunds still pending at the provider after an hour. */
  stuckRefunds: z.array(
    z.object({
      id: z.uuid(),
      store: z.object({ id: z.uuid(), name: z.string() }).nullable(),
      amount: z.number().int(),
      currency: z.string(),
      createdAt: z.iso.datetime(),
    }),
  ),
  billing: z.object({
    lastSyncedAt: z.iso.datetime().nullable(),
    /** Provider-billed subscriptions not synced in the last 24 hours. */
    staleSubscriptions: z.number().int(),
  }),
});
export type PlatformSystem = z.infer<typeof platformSystemSchema>;
