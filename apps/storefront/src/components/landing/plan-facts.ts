/**
 * Live plan numbers for marketing copy.
 *
 * Blog articles, guides, legal pages and FAQs are written as static data, but the trial length,
 * prices and intro offer belong to the platform operator: they are edited in the admin
 * (Platform → Plans). So the copy never types those numbers; it uses tokens such as
 * `{{trial}}` or `{{std.price}}`, and this module fills them from the live public plans API.
 *
 * Each data module calls `livePlanText(...)` once on its exported objects. Every string slot that
 * holds a token is remembered with its template and rewritten in place whenever the plans change,
 * so every consumer (pages, metadata, JSON-LD, Markdown copies, llms.txt, feeds) keeps reading the
 * same exported constants and always sees current numbers. A server-side timer refreshes the
 * values every 30 seconds; `ensurePlanFacts()` lets a render wait for fresh values.
 *
 * Tokens:
 *   {{trial}}              trial length in days ("5")
 *   {{std.price}}          Standard monthly price ("₹799")
 *   {{std.yearly}}         Standard yearly price ("₹7,990")
 *   {{std.intro}}          Standard intro monthly price ("₹99")
 *   {{std.introMonths}}    number of intro months ("2")
 *   {{std.introPeriod}}    "2 months" / "1 month"
 *   {{std.fee}}            Standard platform fee on built-in payments ("2.5%")
 *   {{pro.price}}          Pro monthly price ("₹999")
 *   {{pro.yearly}}         Pro yearly price ("₹9,990")
 */
import { fetchPublicPlans, formatMoney, type PublicPlan } from './public-api';

export type PlanFacts = Record<string, string>;

/** Used until the API has answered once (and if it never does). Matches the seeded plans. */
const FALLBACK: PlanFacts = {
  trial: '7',
  'std.price': '₹799',
  'std.yearly': '₹7,990',
  'std.intro': '₹99',
  'std.introMonths': '3',
  'std.introPeriod': '3 months',
  'std.fee': '2.5%',
  'pro.price': '₹999',
  'pro.yearly': '₹9,990',
};

const TOKEN = /\{\{([a-zA-Z.]+)\}\}/g;
const REFRESH_MS = 30_000;

export function planFactsFrom(plans: PublicPlan[]): PlanFacts {
  const std = plans.find((p) => p.code === 'standard') ?? plans[0];
  const pro = plans.find((p) => p.code === 'pro') ?? plans[1] ?? std;
  if (!std || !pro) return FALLBACK;
  const money = (p: PublicPlan, minor: number | null, fallback: string) =>
    minor === null ? fallback : formatMoney(minor, p.currency);
  const months = std.introCycles;
  const pct = (bps: number) => `${Number((bps / 100).toFixed(2))}%`;
  return {
    trial: String(std.trialDays),
    'std.price': money(std, std.priceMonthly, FALLBACK['std.price']!),
    'std.yearly': money(std, std.priceYearly, money(std, std.priceMonthly * 10, '')),
    'std.intro': money(std, std.introPrice, money(std, std.priceMonthly, '')),
    'std.introMonths': String(months),
    'std.introPeriod': `${months} month${months === 1 ? '' : 's'}`,
    'std.fee': pct(std.transactionFeeBps),
    'pro.price': money(pro, pro.priceMonthly, FALLBACK['pro.price']!),
    'pro.yearly': money(pro, pro.priceYearly, money(pro, pro.priceMonthly * 10, '')),
  };
}

let facts: PlanFacts = FALLBACK;
let fetchedAt = 0;
let inflight: Promise<void> | null = null;

/** Fill `{{token}}`s in one string with the current facts. */
export function planText(template: string): string {
  return template.replace(TOKEN, (whole, key: string) => facts[key] ?? whole);
}

interface Slot {
  owner: Record<string | number, unknown>;
  key: string | number;
  template: string;
}
const slots: Slot[] = [];

function collect(node: unknown, seen: Set<unknown>): void {
  if (node === null || typeof node !== 'object' || seen.has(node)) return;
  seen.add(node);
  const owner = node as Record<string | number, unknown>;
  for (const key of Object.keys(owner)) {
    const value = owner[key];
    if (typeof value === 'string') {
      if (value.includes('{{')) slots.push({ owner, key, template: value });
    } else {
      collect(value, seen);
    }
  }
}

function applyAll(): void {
  for (const s of slots) s.owner[s.key] = planText(s.template);
}

/**
 * Make every `{{token}}` string inside these objects follow the live plans. Call once per data
 * module, at module level, on its exported constants. Returns the first root for convenience.
 */
export function livePlanText<T>(...roots: [T, ...unknown[]]): T {
  const seen = new Set<unknown>();
  const before = slots.length;
  for (const r of roots) collect(r, seen);
  for (const s of slots.slice(before)) s.owner[s.key] = planText(s.template);
  startTimer();
  return roots[0];
}

/** Fetch the plans if the facts are older than 30 s; resolves once the copy is up to date. */
export function ensurePlanFacts(): Promise<void> {
  if (Date.now() - fetchedAt < REFRESH_MS) return Promise.resolve();
  inflight ??= (async () => {
    try {
      const plans = await fetchPublicPlans();
      if (plans) {
        facts = planFactsFrom(plans);
        fetchedAt = Date.now();
        applyAll();
      }
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

let timer: ReturnType<typeof setInterval> | null = null;
function startTimer(): void {
  // Server only, and not while `next build` prerenders.
  if (timer || typeof window !== 'undefined' || process.env.NEXT_PHASE === 'phase-production-build')
    return;
  timer = setInterval(() => void ensurePlanFacts().catch(() => {}), REFRESH_MS);
  timer.unref?.();
  void ensurePlanFacts().catch(() => {});
}
