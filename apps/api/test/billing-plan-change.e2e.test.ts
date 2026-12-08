import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { BillingService } from '../src/platform/billing.service.js';
import { RAZORPAY_BILLING, type RazorpaySubscription } from '../src/platform/razorpay-billing.js';
import { createTestApp, merchantWithStore, resetDatabase, type TestContext } from './utils.js';

// SEC-03: a plan change during a paid month must not switch the plan (or stop the old mandate)
// before the new plan is paid for. It switches when the new mandate's first charge succeeds.
describe('Razorpay plan change during a paid period', () => {
  let ctx: TestContext;
  const razorpay = {
    cancelSubscription: vi.fn().mockResolvedValue({}),
    listInvoices: vi.fn().mockResolvedValue([]),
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
});
