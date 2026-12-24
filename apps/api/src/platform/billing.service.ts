import type { IncomingHttpHeaders } from 'node:http';
import { CacheBus } from '../cache/cache.module.js';
import { STORE_ROUTING } from '../storefront/store-resolver.js';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  type OnApplicationBootstrap,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  type BillingOverview,
  type ChangePlanResult,
  gstRegistrationSchema,
  PLATFORM_GST_PERCENT,
  platformGst,
  withPlatformGst,
} from '@repo/contracts';
import {
  type Plan,
  Prisma,
  type PrismaClient,
  setTenant,
  type Subscription,
  type SubscriptionStatus,
} from '@repo/db';
import { AuditService } from '../audit/audit.service.js';
import type { AuthUser, RequestMeta, StoreContext } from '../common/request.js';
import { ENV, type Env } from '../config/env.js';
import { PLATFORM_DB, TenantDb } from '../database/database.module.js';
import { RazorpayError } from '../payments/razorpay/razorpay-client.js';
import { BillingEmails } from './billing-emails.js';
import { invoiceNumber } from './invoice-pdf.js';
import { BILLING_PROVIDER, type BillingProvider } from './billing-provider.js';
import { addDays, billingState, PlanLimits, PlansService, toPlanDto } from './plans.service.js';
import {
  RAZORPAY_BILLING,
  type RazorpayBilling,
  type RazorpayPlanIds,
  type RazorpaySubscription,
  subscriptionNotes,
} from './razorpay-billing.js';
import { TemplatePurchasesService } from './template-purchases.js';

/** Regular subscriptions run for 10 years of monthly charges (Razorpay needs a count). */
const REGULAR_TOTAL_COUNT = 120;
/** Yearly subscriptions: 10 yearly charges. */
const YEARLY_TOTAL_COUNT = 10;
const YEAR_DAYS = 365;

type Interval = 'month' | 'year';
/** A start date closer than this is treated as "start now" (Razorpay rejects past start_at). */
const MIN_FUTURE_START_MS = 10 * 60_000;

type SubscriptionWithPlan = Subscription & { plan: Plan };

/** Monthly price of a mandate's phase (the intro mandate bills the intro price). */
const remotePrice = (plan: Plan, phase: string | undefined): number =>
  phase === 'intro' && plan.introPrice !== null ? plan.introPrice : plan.priceMonthly;

/** Razorpay subscription note saying GST is charged on top (rupee plans only). */
const gstNote = (plan: Plan): { gst?: 'added' } =>
  platformGst(plan.priceMonthly, plan.currency) > 0 ? { gst: 'added' } : {};

const fromUnix = (seconds: number | null | undefined): Date | null =>
  seconds ? new Date(seconds * 1000) : null;

/** Razorpay's answer for an id it does not know: 404, or 400 "invalid or could not be found". */
function isUnknownRazorpayId(error: unknown): boolean {
  if (!(error instanceof RazorpayError)) return false;
  if (error.status === 404) return true;
  return (
    error.status === 400 &&
    error.code === 'BAD_REQUEST_ERROR' &&
    /could not be found|does not exist|id provided is invalid/i.test(error.message)
  );
}

@Injectable()
export class BillingService implements OnApplicationBootstrap {
  private readonly logger = new Logger(BillingService.name);

  constructor(
    private readonly tenantDb: TenantDb,
    private readonly plans: PlansService,
    private readonly limits: PlanLimits,
    private readonly audit: AuditService,
    @Inject(BILLING_PROVIDER) private readonly provider: BillingProvider,
    @Inject(PLATFORM_DB) private readonly platformDb: PrismaClient,
    @Inject(ENV) private readonly env: Env,
    private readonly templates: TemplatePurchasesService,
    @Optional() @Inject(RAZORPAY_BILLING) private readonly razorpay: RazorpayBilling | null = null,
    @Optional() @Inject(CacheBus) private readonly cache: CacheBus | null = null,
    @Optional() @Inject(BillingEmails) private readonly emails: BillingEmails | null = null,
  ) {}

  /**
   * While BILLING_RAZORPAY_OFFER_ID is set it is the offer of every plan with an intro price;
   * "none" clears offers.
   */
  async onApplicationBootstrap(): Promise<void> {
    const setting = this.env.BILLING_RAZORPAY_OFFER_ID;
    if (!setting) return;
    const offerId = setting === 'none' ? null : setting;
    try {
      await this.plans.ensureDefaults(this.platformDb);
      const { count } = await this.platformDb.plan.updateMany({
        where: offerId
          ? {
              introPrice: { not: null },
              introCycles: { gt: 0 },
              OR: [{ razorpayOfferId: null }, { razorpayOfferId: { not: offerId } }],
            }
          : { razorpayOfferId: { not: null } },
        data: { razorpayOfferId: offerId },
      });
      if (count > 0) this.logger.log(`Set Razorpay offer ${setting} on ${count} plan(s)`);
    } catch (error) {
      this.logger.warn(`Could not apply BILLING_RAZORPAY_OFFER_ID: ${String(error)}`);
    }
  }

  overview(storeId: string): Promise<BillingOverview> {
    return this.tenantDb.run(storeId, async (tx) => {
      const subscription = await this.plans.subscriptionFor(storeId, tx);
      const [usage, plans, invoices, pendingPlan, store] = await Promise.all([
        this.plans.usage(tx, storeId),
        this.plans.list(true, tx),
        tx.platformInvoice.findMany({
          where: { storeId },
          orderBy: { createdAt: 'desc' },
          take: 24,
        }),
        subscription.pendingPlanId
          ? tx.plan.findUnique({ where: { id: subscription.pendingPlanId } })
          : null,
        tx.store.findUnique({ where: { id: storeId }, select: { gstRegistration: true } }),
      ]);
      const gst = gstRegistrationSchema.safeParse(store?.gstRegistration);
      const state = billingState(subscription);
      const plan = subscription.plan;
      return {
        plan: toPlanDto(plan),
        interval: subscription.billingInterval === 'year' ? 'year' : 'month',
        status: subscription.status,
        currentPeriodEnd: subscription.currentPeriodEnd.toISOString(),
        trialEndsAt: subscription.trialEndsAt?.toISOString() ?? null,
        pendingPlan: pendingPlan ? toPlanDto(pendingPlan) : null,
        provider: subscription.provider,
        locked: state.locked,
        graceEndsAt: subscription.graceEndsAt?.toISOString() ?? null,
        cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
        introAvailable: !subscription.introUsed && hasIntro(plan),
        // The next charge is at the intro price (intro mandate, or intro months not used up).
        onIntroPrice:
          subscription.billingInterval !== 'year' &&
          (subscription.providerPhase === 'intro' ||
            (subscription.introUsed &&
              hasIntro(plan) &&
              ['TRIALING', 'ACTIVE', 'PAST_DUE'].includes(subscription.status) &&
              invoices.filter((i) => i.status === 'PAID').length < plan.introCycles)),
        gstAdded: subscription.gstAdded,
        gstin: gst.success ? gst.data.gstin : null,
        action: state.action,
        usage,
        plans: plans.map(toPlanDto),
        invoices: invoices.map((i) => ({
          id: i.id,
          number: invoiceNumber({ number: i.number, issuedAt: i.createdAt }),
          planName: i.planName,
          amount: i.amount,
          currency: i.currency,
          status: i.status,
          periodStart: i.periodStart.toISOString(),
          periodEnd: i.periodEnd.toISOString(),
          createdAt: i.createdAt.toISOString(),
        })),
      };
    });
  }

  /**
   * Subscribes the store to `planId` (or changes plan). Downgrades must fit current usage.
   * Razorpay: returns a Checkout session for the merchant to authorise a UPI/card mandate; the
   * trial days left are kept (the first charge happens when the trial ends). Stripe: hosted page.
   * Mock (development only): takes effect at once with a paid invoice.
   */
  async changePlan(
    store: StoreContext,
    planId: string,
    actor: AuthUser,
    meta: RequestMeta,
    interval: Interval = 'month',
  ): Promise<ChangePlanResult> {
    const plan = await this.platformDb.plan.findFirst({ where: { id: planId, active: true } });
    if (!plan) throw new NotFoundException('Plan not found.');
    if (interval === 'year' && (plan.priceYearly === null || plan.priceMonthly <= 0)) {
      throw new BadRequestException('This plan has no yearly price.');
    }

    const subscription = await this.tenantDb.run(store.id, async (tx) => {
      const current = await this.plans.subscriptionFor(store.id, tx);
      const state = billingState(current);
      if (
        current.planId === plan.id &&
        current.billingInterval === interval &&
        state.action === null &&
        !current.cancelAtPeriodEnd
      ) {
        throw new BadRequestException('You are already subscribed to this plan.');
      }
      await this.limits.assertUsageFits(tx, store.id, plan);
      return current;
    });

    if (this.env.BILLING_PROVIDER === 'razorpay') {
      return this.startRazorpay(store, subscription, plan, actor, meta, interval);
    }

    if (plan.priceMonthly > 0) {
      const result = await this.provider.startSubscription({
        storeId: store.id,
        planId: plan.id,
        planName: plan.name,
        amount: withPlatformGst(
          interval === 'year' ? plan.priceYearly! : plan.priceMonthly,
          plan.currency,
        ),
        interval,
        currency: plan.currency,
        email: actor.email,
        successUrl: `${this.env.ADMIN_PUBLIC_URL}/s/${store.id}/settings/billing?upgraded=1`,
        cancelUrl: `${this.env.ADMIN_PUBLIC_URL}/s/${store.id}/settings/billing`,
      });
      if (!result.activateNow) {
        return {
          checkoutUrl: result.checkoutUrl,
          checkout: null,
          billing: await this.overview(store.id),
        };
      }
    }

    await this.activate(
      store.id,
      subscription,
      plan,
      this.provider.name,
      null,
      actor,
      meta,
      plan.priceMonthly > 0 ? interval : 'month',
    );
    return { checkoutUrl: null, checkout: null, billing: await this.overview(store.id) };
  }

  /** Puts `plan` into effect now, starting a new period (and a paid invoice for mock billing). */
  async activate(
    storeId: string,
    subscription: Subscription,
    plan: Plan,
    provider: string,
    providerRef: string | null,
    actor: AuthUser | null,
    meta?: RequestMeta,
    interval: Interval = 'month',
  ): Promise<void> {
    const now = new Date();
    const yearly = interval === 'year' && plan.priceYearly !== null;
    const periodEnd = addDays(now, yearly ? YEAR_DAYS : this.plans.periodDays());
    // The intro price is for monthly billing only.
    const intro = !yearly && provider === 'mock' && hasIntro(plan) && !subscription.introUsed;
    await this.platformDb.$transaction(async (tx) => {
      const paidMockInvoices =
        provider === 'mock'
          ? await tx.platformInvoice.count({
              where: { subscriptionId: subscription.id, status: 'PAID' },
            })
          : 0;
      await tx.subscription.update({
        where: { id: subscription.id },
        data: {
          planId: plan.id,
          status: 'ACTIVE',
          currentPeriodStart: now,
          currentPeriodEnd: periodEnd,
          trialEndsAt: null,
          pendingPlanId: null,
          billingInterval: yearly ? 'year' : 'month',
          graceEndsAt: null,
          cancelAtPeriodEnd: false,
          provider,
          providerRef: providerRef ?? subscription.providerRef,
          providerPhase: null,
          introUsed: subscription.introUsed || intro,
          gstAdded: platformGst(plan.priceMonthly, plan.currency) > 0,
        },
      });
      if (plan.priceMonthly > 0 && provider === 'mock') {
        const onIntro = !yearly && hasIntro(plan) && (intro || paidMockInvoices < plan.introCycles);
        await tx.platformInvoice.create({
          data: {
            storeId,
            subscriptionId: subscription.id,
            planName: plan.name,
            amount: withPlatformGst(
              yearly
                ? plan.priceYearly!
                : onIntro && plan.introPrice !== null
                  ? plan.introPrice
                  : plan.priceMonthly,
              plan.currency,
            ),
            currency: plan.currency,
            status: 'PAID',
            periodStart: now,
            periodEnd,
          },
        });
      }
      await tx.store.update({ where: { id: storeId }, data: { billingLocked: false } });
      await setTenant(tx, storeId);
      await this.audit.record(tx, {
        storeId,
        actorUserId: actor?.id ?? null,
        action: 'billing.plan_changed',
        entityType: 'subscription',
        entityId: subscription.id,
        data: { plan: plan.code, interval: yearly ? 'year' : 'month' },
        meta,
      });
    });
  }

  // ── Razorpay ────────────────────────────────────────────────────────────────

  private requireRazorpay(): RazorpayBilling {
    if (!this.razorpay) throw new ServiceUnavailableException('Billing is not configured.');
    return this.razorpay;
  }

  /**
   * Razorpay plan ids for `plan` under the current API key, created on first use. Their amounts
   * include the GST added on top, so they are kept apart from the ids made while prices included
   * GST (Razorpay plans are immutable; older mandates still bill on those).
   */
  private async razorpayPlans(
    plan: Plan,
    withIntro = hasIntro(plan) && !plan.razorpayOfferId,
    withYearly = false,
  ): Promise<Required<Pick<RazorpayPlanIds, 'regular'>> & RazorpayPlanIds> {
    const razorpay = this.requireRazorpay();
    const all = (plan.providerPlans ?? {}) as Record<string, RazorpayPlanIds>;
    const key = gstNote(plan).gst ? `${razorpay.keyId}:gst${PLATFORM_GST_PERCENT}` : razorpay.keyId;
    const ids: RazorpayPlanIds = { ...all[key] };
    if (withYearly && !ids.yearly && plan.priceYearly !== null) {
      ids.yearly = await razorpay.createPlan({
        name: `${plan.name} plan (yearly)`,
        amount: withPlatformGst(plan.priceYearly, plan.currency),
        currency: plan.currency,
        planId: plan.id,
        kind: 'yearly',
      });
    }
    if (!ids.regular) {
      ids.regular = await razorpay.createPlan({
        name: `${plan.name} plan`,
        amount: withPlatformGst(plan.priceMonthly, plan.currency),
        currency: plan.currency,
        planId: plan.id,
        kind: 'regular',
      });
    }
    if (withIntro && !ids.intro && plan.introPrice !== null) {
      ids.intro = await razorpay.createPlan({
        name: `${plan.name} plan (intro)`,
        amount: withPlatformGst(plan.introPrice, plan.currency),
        currency: plan.currency,
        planId: plan.id,
        kind: 'intro',
      });
    }
    if (
      ids.regular !== all[key]?.regular ||
      ids.intro !== all[key]?.intro ||
      ids.yearly !== all[key]?.yearly
    ) {
      await this.platformDb.plan.update({
        where: { id: plan.id },
        data: { providerPlans: { ...all, [key]: ids } as Prisma.InputJsonValue },
      });
    }
    return ids as Required<Pick<RazorpayPlanIds, 'regular'>> & RazorpayPlanIds;
  }

  private async startRazorpay(
    store: StoreContext,
    subscription: SubscriptionWithPlan,
    plan: Plan,
    actor: AuthUser,
    meta: RequestMeta,
    interval: Interval = 'month',
  ): Promise<ChangePlanResult> {
    const razorpay = this.requireRazorpay();
    const yearly = interval === 'year' && plan.priceYearly !== null;
    if (plan.priceMonthly <= 0) {
      await this.activate(store.id, subscription, plan, 'manual', null, actor, meta);
      return { checkoutUrl: null, checkout: null, billing: await this.overview(store.id) };
    }

    const now = Date.now();
    const state = billingState(subscription);
    // Keep what the merchant already has: the rest of the trial, or the paid period.
    const keepUntil =
      subscription.status === 'TRIALING'
        ? subscription.trialEndsAt
        : !state.locked && subscription.status !== 'EXPIRED'
          ? subscription.currentPeriodEnd
          : null;
    const startAt = keepUntil && keepUntil.getTime() - now > MIN_FUTURE_START_MS ? keepUntil : null;

    // Razorpay refuses an offer on a subscription with a future start_at ("Offer not applicable
    // for this subscription", verified 2026-11-13), so a merchant still in the trial or a paid
    // period gets the intro on its own mandate instead.
    const intro = !yearly && hasIntro(plan) && !subscription.introUsed;
    const useOffer = intro && !!plan.razorpayOfferId && !startAt;
    let phase: 'intro' | 'regular' = intro && !useOffer ? 'intro' : 'regular';
    let offerId = useOffer ? plan.razorpayOfferId : null;

    // An earlier, never-authorised checkout with the same terms is reused instead of piling up
    // abandoned subscriptions in Razorpay. One started before the offer changed is replaced.
    // A reference Razorpay no longer knows (made under an earlier API key, or deleted) is stale:
    // nothing bills on it, so a new checkout replaces it.
    let staleRef = false;
    if (subscription.provider === 'razorpay' && subscription.providerRef) {
      const existing = await razorpay
        .fetchSubscription(subscription.providerRef)
        .catch((error: unknown) => {
          // Only Razorpay saying the id is unknown makes the reference stale. A rate limit or a
          // key problem says nothing about the mandate, and replacing a live one would leave it
          // charging next to the new one.
          if (isUnknownRazorpayId(error)) return null;
          if (error instanceof RazorpayError) {
            this.logger.warn(`Razorpay subscription check failed: ${error.message}`);
            throw new ServiceUnavailableException(
              'The payment provider is not answering right now. Please try again in a minute.',
            );
          }
          throw error;
        });
      staleRef = existing === null;
      if (staleRef) {
        this.logger.warn(
          `Razorpay does not know subscription ${subscription.providerRef} of ${store.id}; starting a new one.`,
        );
      }
      const notes = existing ? subscriptionNotes(existing) : null;
      if (
        existing &&
        notes &&
        existing.status === 'created' &&
        notes.planId === plan.id &&
        notes.phase === phase &&
        notes.interval === interval &&
        // One started while the price included GST has the old amount.
        notes.gst === gstNote(plan).gst &&
        (existing.offer_id ?? null) === offerId
      ) {
        return this.checkoutResult(store.id, existing, plan, actor);
      }
    }

    const ids = await this.razorpayPlans(plan, phase === 'intro', yearly);
    const create = (planIds: RazorpayPlanIds) =>
      razorpay.createSubscription({
        razorpayPlanId:
          yearly && planIds.yearly
            ? planIds.yearly
            : phase === 'intro' && planIds.intro
              ? planIds.intro
              : ids.regular,
        totalCount: yearly
          ? YEARLY_TOTAL_COUNT
          : phase === 'intro'
            ? plan.introCycles
            : REGULAR_TOTAL_COUNT,
        startAt,
        offerId,
        notes: {
          storeId: store.id,
          planId: plan.id,
          phase,
          interval: yearly ? 'year' : 'month',
          ...gstNote(plan),
        },
      });
    let created: RazorpaySubscription;
    try {
      try {
        created = await create(ids);
      } catch (error) {
        // A Dashboard offer Razorpay refuses (e.g. its minimum equals the plan price) must not
        // block signing up: fall back to the intro price on its own mandate.
        if (!(offerId && error instanceof RazorpayError && error.status < 500)) throw error;
        this.logger.warn(`Razorpay refused offer ${offerId} for ${store.id}: ${error.message}`);
        phase = 'intro';
        offerId = null;
        created = await create(await this.razorpayPlans(plan, true));
      }
    } catch (error) {
      if (error instanceof RazorpayError && error.status < 500) {
        this.logger.warn(`Razorpay rejected a subscription for ${store.id}: ${error.message}`);
        throw new BadRequestException(
          'The payment provider could not start the subscription. Please try again or contact support.',
        );
      }
      throw error;
    }

    // Only a subscription that is not live yet may be replaced; a live mandate keeps billing
    // until the new one is authorised (then it is cancelled, see `applyRazorpay`).
    const live =
      !staleRef &&
      subscription.provider === 'razorpay' &&
      subscription.providerRef &&
      subscription.providerPhase !== 'pending_auth';
    if (!live) {
      await this.platformDb.subscription.update({
        where: { id: subscription.id },
        data: { provider: 'razorpay', providerRef: created.id, providerPhase: 'pending_auth' },
      });
    }
    await this.tenantDb.run(store.id, (tx) =>
      this.audit.record(tx, {
        storeId: store.id,
        actorUserId: actor.id,
        action: 'billing.checkout_started',
        entityType: 'subscription',
        entityId: subscription.id,
        data: { plan: plan.code, providerRef: created.id, phase, interval },
        meta,
      }),
    );
    return this.checkoutResult(store.id, created, plan, actor);
  }

  private async checkoutResult(
    storeId: string,
    remote: RazorpaySubscription,
    plan: Plan,
    actor: AuthUser,
  ): Promise<ChangePlanResult> {
    const notes = subscriptionNotes(remote);
    // The amount charged, GST included: it must match what Razorpay shows next to it.
    const price = (amount: number) =>
      new Intl.NumberFormat('en-IN', { style: 'currency', currency: plan.currency }).format(
        withPlatformGst(amount, plan.currency) / 100,
      );
    const terms =
      notes.interval === 'year' && plan.priceYearly !== null
        ? `${price(plan.priceYearly)}/year`
        : notes.phase === 'intro' && plan.introPrice !== null
          ? `${price(plan.introPrice)}/month for ${plan.introCycles} months`
          : remote.offer_id && plan.introPrice !== null
            ? `${price(plan.introPrice)}/month for ${plan.introCycles} months, then ${price(plan.priceMonthly)}/month`
            : `${price(plan.priceMonthly)}/month`;
    const description = notes.gst ? `${terms}, including ${PLATFORM_GST_PERCENT}% GST` : terms;
    return {
      checkoutUrl: null,
      checkout: {
        provider: 'razorpay',
        keyId: this.requireRazorpay().keyId,
        subscriptionId: remote.id,
        shortUrl: remote.short_url,
        name: `${plan.name} plan`,
        description,
        email: actor.email,
        upiOnly: Boolean(remote.offer_id),
      },
      billing: await this.overview(storeId),
    };
  }

  /**
   * Razorpay Checkout's success callback. The signature proves the payment belongs to the
   * subscription; the subscription's notes must name this store.
   */
  async confirmRazorpay(
    store: StoreContext,
    input: { paymentId: string; subscriptionId: string; signature: string },
    actor: AuthUser,
    meta: RequestMeta,
  ): Promise<BillingOverview> {
    const razorpay = this.requireRazorpay();
    if (!razorpay.verifyCheckout(input.paymentId, input.subscriptionId, input.signature)) {
      throw new BadRequestException('The payment could not be verified.');
    }
    const remote = await razorpay.fetchSubscription(input.subscriptionId);
    if (subscriptionNotes(remote).storeId !== store.id) {
      throw new NotFoundException('Subscription not found.');
    }
    await this.applyRazorpay(remote);
    await this.tenantDb.run(store.id, (tx) =>
      this.audit.record(tx, {
        storeId: store.id,
        actorUserId: actor.id,
        action: 'billing.subscription_authorized',
        entityType: 'subscription',
        entityId: remote.id,
        data: { status: remote.status },
        meta,
      }),
    );
    return this.overview(store.id);
  }

  /** Fetches the store's subscription from Razorpay and applies it (also run by the sweep). */
  async syncRazorpay(storeId: string): Promise<void> {
    const sub = await this.platformDb.subscription.findUnique({ where: { storeId } });
    if (!sub || sub.provider !== 'razorpay' || !sub.providerRef || !this.razorpay) return;
    await this.applyRazorpay(await this.razorpay.fetchSubscription(sub.providerRef));
  }

  /**
   * Maps a Razorpay subscription onto ours. Idempotent: webhooks, the Checkout callback and the
   * sweep all end up here with the latest state fetched from Razorpay.
   */
  async applyRazorpay(remote: RazorpaySubscription): Promise<void> {
    const notes = subscriptionNotes(remote);
    if (!notes.storeId) return;
    const sub = await this.platformDb.subscription.findUnique({
      where: { storeId: notes.storeId },
      include: { plan: true },
    });
    if (!sub) return;
    const isCurrent = sub.providerRef === remote.id;
    const now = new Date();
    const targetPlan =
      notes.planId && notes.planId !== sub.planId
        ? await this.platformDb.plan.findUnique({ where: { id: notes.planId } })
        : sub.plan;
    const plan = targetPlan ?? sub.plan;

    const authorised = ['authenticated', 'active', 'pending', 'halted'].includes(remote.status);
    // A plan change is paid for at renewal: during a paid period the new mandate starts at the
    // period end, and the plan switches only once that first charge succeeds. Until then the
    // store keeps its current plan and the change waits as `pendingPlanId` (audit SEC-03).
    // During a trial nothing has been paid, so the change applies as soon as it is authorised.
    const switchesPlan = plan.id !== sub.planId;
    const startsLater =
      remote.status === 'authenticated' &&
      sub.status !== 'TRIALING' &&
      remote.start_at !== null &&
      remote.start_at * 1000 - now.getTime() > MIN_FUTURE_START_MS;
    const unpaid = remote.status === 'pending' || remote.status === 'halted';
    if (authorised && !isCurrent && unpaid && switchesPlan) {
      return; // The replacement's first charge failed: keep the plan and mandate already paid for.
    }
    if (authorised && !isCurrent && sub.provider === 'razorpay' && sub.providerRef) {
      // A new mandate replaced an older live one (plan change): stop billing the old one, at
      // once if the new one already charged, else after the period the merchant paid for.
      if (sub.providerPhase !== 'pending_auth') {
        await this.razorpay
          ?.cancelSubscription(sub.providerRef, startsLater)
          .catch((error: unknown) => {
            this.logger.warn(
              `Could not cancel replaced subscription ${sub.providerRef}: ${String(error)}`,
            );
          });
      }
    } else if (!isCurrent) {
      return; // A stale or abandoned subscription: nothing to apply.
    }
    const deferSwitch = switchesPlan && (startsLater || unpaid);

    const data: Prisma.SubscriptionUncheckedUpdateInput = { lastSyncedAt: now };
    if (authorised) {
      data.provider = 'razorpay';
      data.providerRef = remote.id;
      data.providerPhase = notes.phase ?? 'regular';
      data.gstAdded = notes.gst === 'added';
      if (deferSwitch) {
        data.pendingPlanId = plan.id;
      } else {
        data.planId = plan.id;
        data.billingInterval = notes.interval ?? 'month';
        data.pendingPlanId = null;
      }
      if (notes.phase === 'intro' || remote.offer_id) data.introUsed = true;
    }
    const periodStart = fromUnix(remote.current_start);
    const periodEnd = fromUnix(remote.current_end);
    let status: SubscriptionStatus | undefined;
    switch (remote.status) {
      case 'authenticated':
        // Authorised, first charge at start_at (the end of the trial).
        if (sub.status === 'EXPIRED' || sub.status === 'CANCELLED') status = 'ACTIVE';
        if (sub.status === 'TRIALING' && remote.start_at) {
          data.trialEndsAt = fromUnix(remote.start_at);
          data.currentPeriodEnd = fromUnix(remote.start_at)!;
        }
        data.graceEndsAt = null;
        data.cancelAtPeriodEnd = false;
        break;
      case 'active':
        status = 'ACTIVE';
        if (periodStart) data.currentPeriodStart = periodStart;
        if (periodEnd) data.currentPeriodEnd = periodEnd;
        data.trialEndsAt = null;
        data.graceEndsAt = null;
        break;
      case 'pending':
      case 'halted':
        // Razorpay keeps retrying while pending; halted means retries ran out. Either way the
        // store keeps working until the grace period ends, then billing locks it.
        status = 'PAST_DUE';
        data.graceEndsAt = sub.graceEndsAt ?? addDays(now, this.env.BILLING_GRACE_DAYS);
        break;
      case 'cancelled':
        status = sub.status === 'TRIALING' ? 'EXPIRED' : 'CANCELLED';
        data.cancelAtPeriodEnd = false;
        break;
      case 'completed':
        if (notes.phase === 'intro') {
          // The intro months are over: start the regular plan on a new mandate. The merchant
          // authorises it once; until then the paid period runs out normally.
          data.introUsed = true;
          await this.platformDb.subscription.update({ where: { id: sub.id }, data });
          await this.continueAfterIntro(sub.storeId, plan, periodEnd);
          await this.refreshLock(sub.storeId);
          return;
        }
        status = 'CANCELLED';
        break;
      case 'expired':
        // Never authorised before its start date.
        if (sub.status === 'TRIALING') status = 'EXPIRED';
        break;
      default:
        break;
    }
    if (status) data.status = status;
    await this.platformDb.subscription.update({ where: { id: sub.id }, data });
    await this.recordRazorpayInvoices(sub.id, sub.storeId, plan, remote.id);
    await this.refreshLock(sub.storeId);

    // Tell the owner about each change once: these fire on the transition, not on every sync.
    const newlyAuthorised = !isCurrent || sub.providerPhase === 'pending_auth';
    if (remote.status === 'authenticated' && newlyAuthorised && remote.start_at) {
      const planPrice =
        notes.interval === 'year' && plan.priceYearly !== null
          ? plan.priceYearly
          : remotePrice(plan, notes.phase);
      await this.emails?.send(sub.storeId, {
        kind: 'subscribed',
        planName: plan.name,
        amount: notes.gst ? withPlatformGst(planPrice, plan.currency) : planPrice,
        currency: plan.currency,
        firstChargeAt: fromUnix(remote.start_at)!,
      });
    }
    if (status === 'PAST_DUE' && sub.status !== 'PAST_DUE') {
      await this.emails?.send(sub.storeId, {
        kind: 'payment_failed',
        planName: plan.name,
        onlineUntil: data.graceEndsAt as Date,
      });
    }
    // A cancellation the merchant asked for was emailed then; this one came from Razorpay.
    if (status === 'CANCELLED' && sub.status !== 'CANCELLED' && !sub.cancelAtPeriodEnd) {
      await this.emails?.send(sub.storeId, {
        kind: 'cancelled',
        planName: plan.name,
        onlineUntil: sub.currentPeriodEnd > now ? sub.currentPeriodEnd : null,
      });
    }
  }

  private async continueAfterIntro(storeId: string, plan: Plan, periodEnd: Date | null) {
    const razorpay = this.requireRazorpay();
    const ids = await this.razorpayPlans(plan);
    const startAt =
      periodEnd && periodEnd.getTime() - Date.now() > MIN_FUTURE_START_MS ? periodEnd : null;
    const next = await razorpay.createSubscription({
      razorpayPlanId: ids.regular,
      totalCount: REGULAR_TOTAL_COUNT,
      startAt,
      offerId: null,
      notes: { storeId, planId: plan.id, phase: 'regular', interval: 'month', ...gstNote(plan) },
    });
    await this.platformDb.subscription.update({
      where: { storeId },
      data: { providerRef: next.id, providerPhase: 'pending_auth' },
    });
    this.logger.log(
      `Store ${storeId} finished its intro months; regular mandate ${next.id} awaits authorisation`,
    );
  }

  private async sendReceipt(row: {
    id: string;
    storeId: string;
    planName: string;
    amount: number;
    currency: string;
    periodStart: Date;
    periodEnd: Date;
    providerRef: string | null;
  }): Promise<void> {
    await this.emails?.send(row.storeId, {
      kind: 'payment_received',
      invoiceId: row.id,
      planName: row.planName,
      amount: row.amount,
      currency: row.currency,
      periodStart: row.periodStart,
      periodEnd: row.periodEnd,
      reference: row.providerRef,
    });
  }

  /** Copies Razorpay's paid invoices for a subscription into our invoice history (idempotent). */
  private async recordRazorpayInvoices(
    subscriptionId: string,
    storeId: string,
    plan: Plan,
    razorpaySubscriptionId: string,
  ): Promise<void> {
    if (!this.razorpay) return;
    const invoices = await this.razorpay.listInvoices(razorpaySubscriptionId).catch(() => []);
    for (const invoice of invoices) {
      if (invoice.status !== 'paid' || invoice.amount_paid <= 0) continue;
      const row = {
        storeId,
        subscriptionId,
        planName: plan.name,
        amount: invoice.amount_paid,
        currency: invoice.currency.toUpperCase(),
        status: 'PAID' as const,
        periodStart: fromUnix(invoice.billing_start) ?? fromUnix(invoice.paid_at) ?? new Date(),
        periodEnd: fromUnix(invoice.billing_end) ?? addDays(new Date(), this.plans.periodDays()),
        providerRef: invoice.id,
      };
      // Every sync lists all paid invoices again. Inserting a duplicate would still take a value
      // from the number sequence (DEFAULT runs before ON CONFLICT) and leave a gap in the GST
      // series, so concurrent syncs (webhook + callback) queue on the reference and only a new
      // invoice reaches the insert.
      const saved = await this.platformDb.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`platform-invoice:${invoice.id}`}))`;
        const existing = await tx.platformInvoice.findUnique({
          where: { providerRef: invoice.id },
          select: { id: true },
        });
        if (existing) return null;
        return tx.platformInvoice.create({ data: row, select: { id: true } });
      });
      if (saved) await this.sendReceipt({ ...row, id: saved.id });
    }
  }

  /** Stops billing at the end of the paid period (or ends the trial subscription right away). */
  async cancel(store: StoreContext, actor: AuthUser, meta: RequestMeta): Promise<BillingOverview> {
    const sub = await this.plans.subscriptionFor(store.id, this.platformDb);
    if (sub.provider === 'none' || sub.status === 'EXPIRED' || sub.status === 'CANCELLED') {
      throw new ConflictException('There is no active subscription to cancel.');
    }
    if (sub.provider === 'razorpay' && sub.providerRef) {
      const razorpay = this.requireRazorpay();
      const remote = await razorpay.fetchSubscription(sub.providerRef);
      // Only an active (charged) subscription can end at cycle end; one that is still in its
      // trial or awaiting authorisation is cancelled outright.
      const atCycleEnd = remote.status === 'active';
      if (!['cancelled', 'completed', 'expired'].includes(remote.status)) {
        await razorpay.cancelSubscription(sub.providerRef, atCycleEnd);
      }
    }
    // Cancelled before anything was charged: the launch offer was never really used.
    const charged = await this.platformDb.platformInvoice.count({
      where: { subscriptionId: sub.id, status: 'PAID' },
    });
    await this.platformDb.subscription.update({
      where: { id: sub.id },
      data:
        sub.status === 'TRIALING'
          ? {
              provider: 'none',
              providerRef: null,
              providerPhase: null,
              ...(charged === 0 ? { introUsed: false } : {}),
            }
          : { cancelAtPeriodEnd: true },
    });
    await this.tenantDb.run(store.id, (tx) =>
      this.audit.record(tx, {
        storeId: store.id,
        actorUserId: actor.id,
        action: 'billing.cancelled',
        entityType: 'subscription',
        entityId: sub.id,
        meta,
      }),
    );
    await this.emails?.send(store.id, {
      kind: 'cancelled',
      planName: sub.plan.name,
      // A trial ends as planned; a paid period runs out.
      onlineUntil: sub.status === 'TRIALING' ? sub.trialEndsAt : sub.currentPeriodEnd,
    });
    return this.overview(store.id);
  }

  /** The owner closed the store: stop charging now. A paid period stays valid if they reopen. */
  async endForClosure(storeId: string): Promise<void> {
    const sub = await this.platformDb.subscription.findUnique({ where: { storeId } });
    if (!sub) return;
    if (sub.provider === 'razorpay' && sub.providerRef && this.razorpay) {
      const remote = await this.razorpay.fetchSubscription(sub.providerRef);
      if (!['cancelled', 'completed', 'expired'].includes(remote.status)) {
        await this.razorpay.cancelSubscription(sub.providerRef, false);
      }
    }
    await this.platformDb.subscription.update({
      where: { id: sub.id },
      data:
        sub.status === 'TRIALING'
          ? { provider: 'none', providerRef: null, providerPhase: null }
          : sub.status === 'EXPIRED'
            ? {}
            : { status: 'CANCELLED', cancelAtPeriodEnd: false, providerPhase: null },
    });
  }

  /** Recomputes `Store.billingLocked` from the subscription (storefront offline when locked). */
  async refreshLock(storeId: string): Promise<boolean> {
    const sub = await this.platformDb.subscription.findUnique({ where: { storeId } });
    if (!sub) return false;
    const { locked } = billingState(sub);
    const changed = await this.platformDb.store.updateMany({
      where: { id: storeId, billingLocked: !locked },
      data: { billingLocked: locked },
    });
    // The worker usually makes this change: tell every API instance to re-route the store now.
    if (changed.count > 0) await this.cache?.invalidate(STORE_ROUTING);
    return locked;
  }

  /**
   * Periodic billing sweep: ends unpaid trials, renews mock subscriptions (development), applies
   * scheduled cancellations, re-syncs Razorpay subscriptions whose state may have moved without a
   * webhook reaching us, and keeps every store's lock in step.
   */
  async renewDue(limit = 100): Promise<number> {
    const now = new Date();
    let processed = 0;

    // 1. Trials that ended without a subscription.
    const endedTrials = await this.platformDb.subscription.findMany({
      where: { status: 'TRIALING', provider: 'none', trialEndsAt: { lt: now } },
      select: { id: true, storeId: true },
      take: limit,
    });
    for (const sub of endedTrials) {
      await this.platformDb.subscription.update({
        where: { id: sub.id },
        data: { status: 'EXPIRED' },
      });
      await this.refreshLock(sub.storeId);
      processed++;
    }

    // 2. Mock billing (development): renew paid periods; cancellations end at period end.
    const dueMock = await this.platformDb.subscription.findMany({
      where: { currentPeriodEnd: { lt: now }, status: 'ACTIVE', provider: 'mock' },
      include: { plan: true },
      take: limit,
    });
    for (const subscription of dueMock) {
      if (subscription.cancelAtPeriodEnd) {
        await this.platformDb.subscription.update({
          where: { id: subscription.id },
          data: { status: 'CANCELLED', cancelAtPeriodEnd: false },
        });
      } else {
        const plan = subscription.pendingPlanId
          ? await this.platformDb.plan.findUniqueOrThrow({
              where: { id: subscription.pendingPlanId },
            })
          : subscription.plan;
        await this.activate(
          subscription.storeId,
          subscription,
          plan,
          'mock',
          null,
          null,
          undefined,
          subscription.billingInterval === 'year' ? 'year' : 'month',
        );
      }
      await this.refreshLock(subscription.storeId);
      processed++;
    }

    // 2b. Plans a platform admin assigned for free ("manual"): they run until an admin changes
    //     them, so roll the period forward instead of letting the store lock after one period.
    const dueManual = await this.platformDb.subscription.findMany({
      where: {
        currentPeriodEnd: { lt: now },
        status: 'ACTIVE',
        provider: 'manual',
        cancelAtPeriodEnd: false,
      },
      select: { id: true, storeId: true },
      take: limit,
    });
    for (const subscription of dueManual) {
      await this.platformDb.subscription.update({
        where: { id: subscription.id },
        data: { currentPeriodStart: now, currentPeriodEnd: addDays(now, this.plans.periodDays()) },
      });
      await this.refreshLock(subscription.storeId);
      processed++;
    }

    // 3. Razorpay: anything whose period ended, is failing, awaits a first charge, or has not
    //    been checked for a day.
    if (this.razorpay) {
      const stale = await this.platformDb.subscription.findMany({
        where: {
          provider: 'razorpay',
          providerRef: { not: null },
          OR: [
            { currentPeriodEnd: { lt: now } },
            { status: 'PAST_DUE' },
            { status: 'TRIALING', trialEndsAt: { lt: now } },
            { lastSyncedAt: null },
            { lastSyncedAt: { lt: addDays(now, -1) } },
          ],
        },
        select: { storeId: true },
        take: limit,
      });
      for (const sub of stale) {
        try {
          await this.syncRazorpay(sub.storeId);
        } catch (error) {
          this.logger.warn(`Billing sync failed for store ${sub.storeId}: ${String(error)}`);
        }
        processed++;
      }
    }

    // 4. Cancelled subscriptions whose paid period ran out.
    const lapsed = await this.platformDb.subscription.findMany({
      where: { status: 'CANCELLED', currentPeriodEnd: { lt: now } },
      select: { id: true, storeId: true },
      take: limit,
    });
    for (const sub of lapsed) {
      await this.platformDb.subscription.update({
        where: { id: sub.id },
        data: { status: 'EXPIRED' },
      });
      processed++;
    }

    // 5. Locks whose state flipped with time alone (grace periods, leeway).
    const candidates = await this.platformDb.subscription.findMany({
      where: {
        OR: [
          { status: { in: ['PAST_DUE', 'EXPIRED', 'CANCELLED'] } },
          { currentPeriodEnd: { lt: now } },
          { store: { billingLocked: true } },
        ],
      },
      select: { storeId: true },
      take: limit * 5,
    });
    for (const sub of candidates) await this.refreshLock(sub.storeId);
    return processed;
  }

  /** Applies billing webhooks (Stripe events or Razorpay subscription events). */
  async handleWebhook(
    rawBody: Buffer | undefined,
    headers: IncomingHttpHeaders,
  ): Promise<{ received: true }> {
    if (!rawBody) throw new BadRequestException('Missing body.');
    let outcome;
    try {
      outcome = this.provider.parseWebhook(rawBody, headers);
    } catch {
      throw new BadRequestException('Invalid webhook signature.');
    }
    const fresh = await this.platformDb.webhookEvent.createMany({
      data: [
        { provider: `billing-${this.provider.name}`, eventId: outcome.eventId, type: outcome.kind },
      ],
      skipDuplicates: true,
    });
    if (fresh.count === 0) return { received: true };

    if (outcome.kind === 'activated') {
      const [subscription, plan] = await Promise.all([
        this.plans.subscriptionFor(outcome.storeId, this.platformDb),
        this.platformDb.plan.findUniqueOrThrow({ where: { id: outcome.planId } }),
      ]);
      await this.activate(
        outcome.storeId,
        subscription,
        plan,
        this.provider.name,
        outcome.providerRef,
        null,
      );
    } else if (outcome.kind === 'invoice_paid') {
      const subscription = await this.platformDb.subscription.findFirst({
        where: { providerRef: outcome.providerRef },
        include: { plan: true },
      });
      if (subscription) {
        const row = {
          storeId: subscription.storeId,
          subscriptionId: subscription.id,
          planName: subscription.plan.name,
          amount: outcome.amount,
          currency: outcome.currency,
          status: 'PAID' as const,
          periodStart: subscription.currentPeriodStart,
          periodEnd: subscription.currentPeriodEnd,
          providerRef: outcome.eventId,
        };
        const saved = await this.platformDb.platformInvoice.create({ data: row });
        await this.sendReceipt({ ...row, id: saved.id });
        // A successful retry clears dunning.
        await this.platformDb.subscription.update({
          where: { id: subscription.id },
          data: { status: 'ACTIVE', graceEndsAt: null },
        });
        await this.refreshLock(subscription.storeId);
      }
    } else if (outcome.kind === 'payment_failed') {
      const subscription = await this.platformDb.subscription.findFirst({
        where: { providerRef: outcome.providerRef },
      });
      if (subscription) {
        await this.platformDb.subscription.update({
          where: { id: subscription.id },
          data: {
            status: 'PAST_DUE',
            graceEndsAt:
              subscription.graceEndsAt ?? addDays(new Date(), this.env.BILLING_GRACE_DAYS),
          },
        });
        this.logger.warn(`Subscription payment failed for store ${subscription.storeId}`);
        if (subscription.status !== 'PAST_DUE') {
          const plan = await this.platformDb.plan.findUnique({
            where: { id: subscription.planId },
          });
          await this.emails?.send(subscription.storeId, {
            kind: 'payment_failed',
            planName: plan?.name ?? 'MakeeShop',
            onlineUntil:
              subscription.graceEndsAt ?? addDays(new Date(), this.env.BILLING_GRACE_DAYS),
          });
        }
      }
    } else if (outcome.kind === 'cancelled') {
      const subscription = await this.platformDb.subscription.findFirst({
        where: { providerRef: outcome.providerRef },
      });
      if (subscription) {
        await this.platformDb.subscription.update({
          where: { id: subscription.id },
          data: { status: 'CANCELLED', cancelAtPeriodEnd: false },
        });
        await this.refreshLock(subscription.storeId);
        this.logger.log(`Store ${subscription.storeId} subscription cancelled`);
      }
    }
    return { received: true };
  }

  /** Razorpay subscription webhooks: re-fetch the subscription and apply it. */
  async handleRazorpayWebhook(
    rawBody: Buffer | undefined,
    headers: IncomingHttpHeaders,
  ): Promise<{ received: true }> {
    const razorpay = this.requireRazorpay();
    if (!rawBody) throw new BadRequestException('Missing body.');
    const signature = headers['x-razorpay-signature'];
    if (!razorpay.verifyWebhook(rawBody, Array.isArray(signature) ? signature[0] : signature)) {
      throw new BadRequestException('Invalid webhook signature.');
    }
    const event = JSON.parse(rawBody.toString('utf8')) as {
      event?: string;
      payload?: {
        subscription?: { entity?: { id?: string } };
        order?: { entity?: { id?: string } };
        payment?: { entity?: { id?: string } };
      };
    };
    // One-time premium template orders.
    if (event.event === 'order.paid') {
      const orderId = event.payload?.order?.entity?.id;
      if (orderId) {
        await this.templates.handleOrderPaid(orderId, event.payload?.payment?.entity?.id);
      }
      return { received: true };
    }
    const eventIdHeader = headers['x-razorpay-event-id'];
    const eventId = Array.isArray(eventIdHeader) ? eventIdHeader[0] : eventIdHeader;
    const subscriptionId = event.payload?.subscription?.entity?.id;
    if (!event.event?.startsWith('subscription.') || !subscriptionId) return { received: true };
    if (eventId) {
      const fresh = await this.platformDb.webhookEvent.createMany({
        data: [{ provider: 'billing-razorpay', eventId, type: event.event }],
        skipDuplicates: true,
      });
      if (fresh.count === 0) return { received: true };
    }
    // The payload can be older than the subscription's real state; Razorpay's API is the truth.
    await this.applyRazorpay(await razorpay.fetchSubscription(subscriptionId));
    return { received: true };
  }
}

export function hasIntro(plan: Plan): boolean {
  return plan.introPrice !== null && plan.introCycles > 0 && plan.introPrice < plan.priceMonthly;
}
