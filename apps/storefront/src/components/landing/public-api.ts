import 'server-only';
import { PLATFORM_GST_PERCENT } from '@repo/contracts';
import { z } from 'zod';

const publicPlanSchema = z.object({
  code: z.string(),
  name: z.string(),
  priceMonthly: z.number().int(),
  priceYearly: z.number().int().nullable().default(null),
  currency: z.string().default('INR'),
  trialDays: z.number().int().default(0),
  introPrice: z.number().int().nullable().default(null),
  introCycles: z.number().int().default(0),
  introUpiOnly: z.boolean().default(false),
  maxProducts: z.number().int().nullable(),
  maxStaff: z.number().int().nullable(),
  maxOrdersPerMonth: z.number().int().nullable(),
  transactionFeeBps: z.number().int(),
  features: z.array(z.string()).default([]),
});
export type PublicPlan = z.infer<typeof publicPlanSchema>;

const MEMO_MS = 30_000;
const memo = new Map<string, { at: number; value: Promise<unknown> }>();

/**
 * GET an unauthenticated `/api/v1/public/*` resource; null on any failure (callers fail soft).
 *
 * These are values the operator edits in the admin (plans, contact details), so they bypass
 * Next's data cache (which kept serving old plans long after an edit) and are memoised in
 * memory for 30 seconds instead: an admin change shows on the marketing site within half a
 * minute. A failed fetch is not memoised.
 */
async function getPublic<T>(path: string, schema: z.ZodType<T>): Promise<T | null> {
  const hit = memo.get(path);
  if (hit && Date.now() - hit.at < MEMO_MS) return hit.value as Promise<T | null>;
  const value = fetchPublic(path, schema);
  memo.set(path, { at: Date.now(), value });
  const result = await value;
  if (result === null) memo.delete(path);
  return result;
}

async function fetchPublic<T>(path: string, schema: z.ZodType<T>): Promise<T | null> {
  const apiUrl = process.env.API_URL ?? 'http://localhost:4000';
  try {
    const res = await fetch(`${apiUrl}/api/v1/public/${path}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return null;
    const parsed = schema.safeParse(await res.json());
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** "₹799" / "₹7,990" / "₹99.50": whole rupees without decimals. */
export const formatMoney = (minor: number, currency: string) =>
  new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: minor % 100 === 0 ? 0 : 2,
  }).format(minor / 100);

/** A plan's price journey, from the live plan so marketing copy never drifts from billing. */
export interface PlanTerms {
  trialDays: number;
  /** "free for 7 days, then ₹99/month for 3 months, then ₹799/month" (no capital, no period). */
  phrase: string;
  /** No platform fee on sales. */
  noSalesFee: boolean;
  /** GST is added to these prices at checkout (rupee plans). */
  gst: boolean;
  /** Platform fee on payments through built-in payments, in basis points (250 = 2.5%). */
  salesFeeBps: number;
}

export function planTerms(plan: PublicPlan): PlanTerms {
  const parts: string[] = [];
  if (plan.trialDays > 0) parts.push(`free for ${plan.trialDays} days`);
  if (plan.introPrice !== null && plan.introCycles > 0 && plan.introPrice < plan.priceMonthly)
    parts.push(
      `${formatMoney(plan.introPrice, plan.currency)}/month for ${plan.introCycles} month${plan.introCycles === 1 ? '' : 's'}${plan.introUpiOnly ? ' with UPI AutoPay' : ''}`,
    );
  parts.push(`${formatMoney(plan.priceMonthly, plan.currency)}/month`);
  return {
    trialDays: plan.trialDays,
    phrase: parts.join(', then '),
    noSalesFee: plan.transactionFeeBps === 0,
    gst: plan.currency === 'INR',
    salesFeeBps: plan.transactionFeeBps,
  };
}

/** Terms of the first (entry) plan; null when the API is unreachable. */
export async function fetchPlanTerms(): Promise<PlanTerms | null> {
  const plans = await fetchPublicPlans();
  return plans?.[0] ? planTerms(plans[0]) : null;
}

/** "Free for 7 days, then …/month, plus 18% GST." or a neutral fallback. */
export function termsSentence(terms: PlanTerms | null): string {
  if (!terms) return 'Start with a free trial. See pricing for details.';
  return `${terms.phrase.charAt(0).toUpperCase()}${terms.phrase.slice(1)}${terms.gst ? `, plus ${PLATFORM_GST_PERCENT}% GST` : ''}.`;
}

/** Active plans for pricing; null when the API is unreachable (pricing is hidden). */
export async function fetchPublicPlans(): Promise<PublicPlan[] | null> {
  const plans = await getPublic('plans', z.array(publicPlanSchema));
  return plans && plans.length > 0 ? plans : null;
}

const contactSchema = z.object({
  supportEmail: z.email().nullable(),
  legalName: z.string().nullable().default(null),
  registeredAddress: z.string().nullable().default(null),
  gstin: z.string().nullable().default(null),
  supportPhone: z.string().nullable().default(null),
  grievanceOfficerName: z.string().nullable().default(null),
  grievanceOfficerEmail: z.email().nullable().default(null),
});
export type PlatformContact = z.infer<typeof contactSchema>;

const NO_CONTACT: PlatformContact = {
  supportEmail: null,
  legalName: null,
  registeredAddress: null,
  gstin: null,
  supportPhone: null,
  grievanceOfficerName: null,
  grievanceOfficerEmail: null,
};

/** The operator's public contact and legal identity; every field null when unset or unavailable. */
export async function fetchContact(): Promise<PlatformContact> {
  return (await getPublic('contact', contactSchema)) ?? NO_CONTACT;
}

/** The platform support address for the contact page; null when unset or unavailable. */
export async function fetchSupportEmail(): Promise<string | null> {
  return (await fetchContact()).supportEmail;
}
