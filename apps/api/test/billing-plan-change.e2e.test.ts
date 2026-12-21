import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { BillingService } from '../src/platform/billing.service.js';
import { RazorpayError } from '../src/payments/razorpay/razorpay-client.js';
import { RAZORPAY_BILLING, type RazorpaySubscription } from '../src/platform/razorpay-billing.js';
import { createTestApp, merchantWithStore, resetDatabase, type TestContext } from './utils.js';

// SEC-03: a plan change during a paid month must not switch the plan (or stop the old mandate)
// before the new plan is paid for. It switches when the new mandate's first charge succeeds.
describe('Razorpay plan change during a paid period', () => {
  let ctx: TestContext;
  const razorpay = {
    keyId: 'rzp_test_fake',
    cancelSubscription: vi.fn().mockResolvedValue({}),
    listInvoices: vi.fn().mockResolvedValue([]),
    fetchSubscription: vi.fn(),
    createPlan: vi.fn().mockResolvedValue('plan_fresh'),
    createSubscription: vi.fn(),
  };
  const unix = (d: Date) => Math.floor(d.getTime() / 1000);

  beforeAll(async () => {
    ctx = await createTestApp({ overrides: [{ provide: RAZORPAY_BILLING, useValue: razorpay }] });
    await resetDatabase(ctx.owner);
  });

  afterAll(async () => {
    await ctx?.close();
  });

  async function paidStore() {
    const m = await merchantWithStore(ctx);
    const current = await ctx.platform.subscription.findUniqueOrThrow({
      where: { storeId: m.store.id },
      include: { plan: true },
    });
    const bigger = await ctx.platform.plan.create({
      data: {
        code: `bigger-${randomUUID().slice(0, 8)}`,
        name: 'Bigger',
        priceMonthly: current.plan.priceMonthly + 100_000,
        currency: current.plan.currency,
      },
    });
    const periodEnd = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000);
    await ctx.platform.subscription.update({
      where: { storeId: m.store.id },
      data: {
        status: 'ACTIVE',
        provider: 'razorpay',
        providerRef: 'sub_old',
        providerPhase: 'regular',
        currentPeriodStart: new Date(),
        currentPeriodEnd: periodEnd,
        trialEndsAt: null,
      },
    });
    const remote = (status: RazorpaySubscription['status']): RazorpaySubscription => ({
      id: 'sub_new',
      plan_id: 'plan_x',
      status,
      current_start: status === 'active' ? unix(periodEnd) : null,
      current_end: status === 'active' ? unix(periodEnd) + 30 * 86_400 : null,
      start_at: unix(periodEnd),
      charge_at: unix(periodEnd),
      paid_count: status === 'active' ? 1 : 0,
      total_count: 120,
      remaining_count: 119,
      short_url: null,
      notes: { storeId: m.store.id, planId: bigger.id, phase: 'regular', interval: 'month' },
    });
    const sub = () =>
      ctx.platform.subscription.findUniqueOrThrow({ where: { storeId: m.store.id } });
    return { current, bigger, remote, sub };
  }

  it('keeps the paid plan until the new mandate charges, then switches', async () => {
    const billing = ctx.app.get(BillingService);
    const { current, bigger, remote, sub } = await paidStore();
    razorpay.cancelSubscription.mockClear();

    await billing.applyRazorpay(remote('authenticated'));
    expect(await sub()).toMatchObject({
      planId: current.planId,
      pendingPlanId: bigger.id,
      status: 'ACTIVE',
      providerRef: 'sub_new',
    });
    // The old mandate stops after the period already paid for, not now.
    expect(razorpay.cancelSubscription).toHaveBeenCalledWith('sub_old', true);

    await billing.applyRazorpay(remote('active'));
    expect(await sub()).toMatchObject({
      planId: bigger.id,
      pendingPlanId: null,
      status: 'ACTIVE',
    });
  });

  it('ignores a replacement whose first charge failed', async () => {
    const billing = ctx.app.get(BillingService);
    const { current, remote, sub } = await paidStore();
    razorpay.cancelSubscription.mockClear();

    await billing.applyRazorpay(remote('halted'));
    expect(await sub()).toMatchObject({
      planId: current.planId,
      pendingPlanId: null,
      status: 'ACTIVE',
      providerRef: 'sub_old',
    });
    expect(razorpay.cancelSubscription).not.toHaveBeenCalled();
  });
  // Production: a store kept the id of a subscription made under an earlier Razorpay key. The new
  // key answers 400 "The ID provided is invalid", which used to fail every checkout with a 500.
  it('starts a new checkout when Razorpay no longer knows the stored subscription', async () => {
    const billing = ctx.app.get(BillingService);
    const m = await merchantWithStore(ctx);
    await ctx.platform.subscription.update({
      where: { storeId: m.store.id },
      data: { provider: 'razorpay', providerRef: 'sub_gone', providerPhase: 'regular' },
    });
    const subscription = await ctx.platform.subscription.findUniqueOrThrow({
      where: { storeId: m.store.id },
    });
    const plan = await ctx.platform.plan.create({
      data: {
        code: `test-${randomUUID().slice(0, 8)}`,
        name: 'Test',
        priceMonthly: 1000,
        trialDays: 0,
      },
    });
    razorpay.fetchSubscription.mockRejectedValueOnce(
      new RazorpayError(
        400,
        'BAD_REQUEST_ERROR',
        'The ID provided is invalid or could not be found.',
      ),
    );
    razorpay.createSubscription.mockResolvedValueOnce({
      id: 'sub_fresh',
      plan_id: 'plan_fresh',
      status: 'created',
      current_start: null,
      current_end: null,
      start_at: null,
      charge_at: null,
      paid_count: 0,
      total_count: 120,
      remaining_count: 120,
      short_url: 'https://rzp.io/x',
      notes: { storeId: m.store.id, planId: plan.id, phase: 'regular', interval: 'month' },
    } satisfies RazorpaySubscription);

    const start = (
      billing as unknown as {
        startRazorpay: (...args: unknown[]) => Promise<{ checkout: { subscriptionId: string } }>;
      }
    ).startRazorpay.bind(billing);
    const result = await start(
      { id: m.store.id },
      subscription,
      plan,
      { id: m.session.user.id, email: m.session.user.email },
      { ipAddress: null, userAgent: null },
    );

    expect(result.checkout.subscriptionId).toBe('sub_fresh');
    expect(razorpay.createSubscription).toHaveBeenCalledOnce();
    expect(
      await ctx.platform.subscription.findUniqueOrThrow({ where: { storeId: m.store.id } }),
    ).toMatchObject({ providerRef: 'sub_fresh', providerPhase: 'pending_auth' });
  });
  // A rate limit or key problem says nothing about the mandate: replacing it would leave the
  // live one charging alongside the new one.
  it('keeps a live subscription when Razorpay answers with a rate limit or auth error', async () => {
    const billing = ctx.app.get(BillingService);
    const m = await merchantWithStore(ctx);
    await ctx.platform.subscription.update({
      where: { storeId: m.store.id },
      data: { provider: 'razorpay', providerRef: 'sub_live', providerPhase: 'regular' },
    });
    const subscription = await ctx.platform.subscription.findUniqueOrThrow({
      where: { storeId: m.store.id },
    });
    const plan = await ctx.platform.plan.create({
      data: {
        code: `test-${randomUUID().slice(0, 8)}`,
        name: 'Test',
        priceMonthly: 1000,
        trialDays: 0,
      },
    });
    const start = (
      billing as unknown as { startRazorpay: (...args: unknown[]) => Promise<unknown> }
    ).startRazorpay.bind(billing);
    for (const status of [429, 401]) {
      razorpay.fetchSubscription.mockRejectedValueOnce(
        new RazorpayError(status, null, status === 429 ? 'Too many requests' : 'Unauthorized'),
      );
      await expect(
        start(
          { id: m.store.id },
          subscription,
          plan,
          { id: m.session.user.id, email: m.session.user.email },
          { ipAddress: null, userAgent: null },
        ),
      ).rejects.toMatchObject({ status: 503 });
    }
    expect(
      await ctx.platform.subscription.findUniqueOrThrow({ where: { storeId: m.store.id } }),
    ).toMatchObject({ providerRef: 'sub_live', providerPhase: 'regular' });
  });
  // Platform "End trial: merchant pays now" sets EXPIRED: the next checkout charges at once.
  it('charges at once when the operator ended the trial', async () => {
    const billing = ctx.app.get(BillingService);
    const m = await merchantWithStore(ctx);
    const plan = await ctx.platform.plan.create({
      data: {
        code: `now-${randomUUID().slice(0, 8)}`,
        name: 'Now',
        priceMonthly: 1000,
        trialDays: 0,
      },
    });
    const subscription = await ctx.platform.subscription.update({
      where: { storeId: m.store.id },
      data: { planId: plan.id, status: 'EXPIRED', provider: 'manual', trialEndsAt: null },
    });
    razorpay.createSubscription.mockClear();
    razorpay.createSubscription.mockResolvedValueOnce({
      id: 'sub_now',
      plan_id: 'plan_fresh',
      status: 'created',
      current_start: null,
      current_end: null,
      start_at: null,
      charge_at: null,
      paid_count: 0,
      total_count: 120,
      remaining_count: 120,
      short_url: null,
      notes: { storeId: m.store.id, planId: plan.id, phase: 'regular', interval: 'month' },
    } satisfies RazorpaySubscription);
    const start = (
      billing as unknown as { startRazorpay: (...args: unknown[]) => Promise<unknown> }
    ).startRazorpay.bind(billing);
    await start(
      { id: m.store.id },
      subscription,
      plan,
      { id: m.session.user.id, email: m.session.user.email },
      { ipAddress: null, userAgent: null },
    );
    expect(razorpay.createSubscription).toHaveBeenCalledWith(
      expect.objectContaining({ startAt: null }),
    );
  });

  it('charges 18% GST on top, on new Razorpay plans, replacing a checkout at the old amount', async () => {
    const billing = ctx.app.get(BillingService);
    const m = await merchantWithStore(ctx);
    const plan = await ctx.platform.plan.create({
      data: {
        code: `gst-${randomUUID().slice(0, 8)}`,
        name: 'Gst',
        priceMonthly: 79_900,
        introPrice: 9_900,
        introCycles: 2,
        trialDays: 0,
        // Made while prices included GST: must not be used for new mandates.
        providerPlans: { rzp_test_fake: { regular: 'plan_old', intro: 'plan_old_intro' } },
      },
    });
    const subscription = await ctx.platform.subscription.update({
      where: { storeId: m.store.id },
      data: { provider: 'razorpay', providerRef: 'sub_old_price', providerPhase: 'pending_auth' },
    });
    const remote = (id: string, notes: Record<string, string>): RazorpaySubscription => ({
      id,
      plan_id: 'plan_x',
      status: 'created',
      current_start: null,
      current_end: null,
      start_at: null,
      charge_at: null,
      paid_count: 0,
      total_count: 2,
      remaining_count: 2,
      short_url: null,
      notes: { storeId: m.store.id, planId: plan.id, phase: 'intro', interval: 'month', ...notes },
    });
    razorpay.createPlan.mockClear();
    razorpay.createPlan.mockImplementation((p: { kind: string }) =>
      Promise.resolve(`plan_gst_${p.kind}`),
    );
    razorpay.createSubscription.mockClear();
    razorpay.fetchSubscription.mockResolvedValueOnce(remote('sub_old_price', {}));
    razorpay.createSubscription.mockResolvedValueOnce(remote('sub_gst', { gst: 'added' }));

    const start = (
      billing as unknown as {
        startRazorpay: (
          ...args: unknown[]
        ) => Promise<{ checkout: { subscriptionId: string; description: string } }>;
      }
    ).startRazorpay.bind(billing);
    const args = [
      { id: m.store.id },
      subscription,
      plan,
      { id: m.session.user.id, email: m.session.user.email },
      { ipAddress: null, userAgent: null },
    ];
    const result = await start(...args);

    expect(razorpay.createPlan.mock.calls.map(([p]) => [p.kind, p.amount])).toEqual([
      ['regular', 94_282],
      ['intro', 11_682],
    ]);
    expect(razorpay.createSubscription.mock.calls[0]![0]).toMatchObject({
      razorpayPlanId: 'plan_gst_intro',
      notes: { gst: 'added' },
    });
    expect(result.checkout).toMatchObject({
      subscriptionId: 'sub_gst',
      description: '₹116.82/month for 2 months, including 18% GST',
    });

    // Older mandates keep their GST-inclusive amount; the new one is marked when authorised.
    const sub = () =>
      ctx.platform.subscription.findUniqueOrThrow({ where: { storeId: m.store.id } });
    expect((await sub()).gstAdded).toBe(false);
    await billing.applyRazorpay({ ...remote('sub_gst', { gst: 'added' }), status: 'active' });
    expect((await sub()).gstAdded).toBe(true);
  });
});
