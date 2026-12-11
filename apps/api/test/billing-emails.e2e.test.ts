import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { BillingService } from '../src/platform/billing.service.js';
import { RAZORPAY_BILLING, type RazorpaySubscription } from '../src/platform/razorpay-billing.js';
import { createTestApp, merchantWithStore, resetDatabase, type TestContext } from './utils.js';

// The store owner gets an email for each billing event: subscription set up, payment receipt,
// failed payment and cancellation. Each is sent once, however often Razorpay syncs.
describe('billing emails to the store owner', () => {
  let ctx: TestContext;
  const razorpay = {
    keyId: 'rzp_test_fake',
    cancelSubscription: vi.fn().mockResolvedValue({}),
    listInvoices: vi.fn().mockResolvedValue([]),
    fetchSubscription: vi.fn(),
  };
  const unix = (d: Date) => Math.floor(d.getTime() / 1000);

  beforeAll(async () => {
    ctx = await createTestApp({ overrides: [{ provide: RAZORPAY_BILLING, useValue: razorpay }] });
    await resetDatabase(ctx.owner);
  });

  afterAll(async () => {
    await ctx?.close();
  });

  async function subjectsTo(email: string): Promise<string[]> {
    const rows = await ctx.platform.outboxMessage.findMany({
      where: { type: 'email' },
      orderBy: { createdAt: 'asc' },
    });
    return (
      rows
        .map((r) => r.payload as { to: string; subject: string })
        .filter((p) => p.to === email)
        .map((p) => p.subject)
        // The signup confirmation code is not a billing email.
        .filter((subject) => !subject.includes('confirmation code'))
    );
  }

  async function storeWithMandate() {
    const m = await merchantWithStore(ctx);
    const plan = await ctx.platform.plan.create({
      data: { code: `mail-${randomUUID().slice(0, 8)}`, name: 'Mail', priceMonthly: 1000 },
    });
    await ctx.platform.subscription.update({
      where: { storeId: m.store.id },
      data: { provider: 'razorpay', providerRef: 'sub_mail', providerPhase: 'pending_auth' },
    });
    const remote = (
      status: RazorpaySubscription['status'],
      startAt: Date | null = null,
    ): RazorpaySubscription => ({
      id: 'sub_mail',
      plan_id: 'plan_x',
      status,
      current_start: status === 'active' ? unix(new Date()) : null,
      current_end: status === 'active' ? unix(new Date()) + 30 * 86_400 : null,
      start_at: startAt ? unix(startAt) : null,
      charge_at: null,
      paid_count: status === 'active' ? 1 : 0,
      total_count: 120,
      remaining_count: 119,
      short_url: null,
      notes: { storeId: m.store.id, planId: plan.id, phase: 'regular', interval: 'month' },
    });
    return { m, plan, remote, email: m.session.user.email };
  }

  it('confirms the subscription, then sends one receipt per paid invoice', async () => {
    const billing = ctx.app.get(BillingService);
    const { remote, email } = await storeWithMandate();
    const trialEnd = new Date(Date.now() + 5 * 86_400_000);

    await billing.applyRazorpay(remote('authenticated', trialEnd));
    await billing.applyRazorpay(remote('authenticated', trialEnd));
    expect(await subjectsTo(email)).toEqual(['Your Mail plan is set up']);

    razorpay.listInvoices.mockResolvedValue([
      {
        id: 'inv_mail_1',
        status: 'paid',
        amount_paid: 1000,
        currency: 'INR',
        billing_start: unix(new Date()),
        billing_end: unix(new Date()) + 30 * 86_400,
        paid_at: unix(new Date()),
      },
    ]);
    await billing.applyRazorpay(remote('active'));
    await billing.applyRazorpay(remote('active'));
    razorpay.listInvoices.mockResolvedValue([]);

    const subjects = await subjectsTo(email);
    expect(subjects.filter((s) => s.startsWith('Payment received'))).toEqual([
      'Payment received: ₹10.00 for Mail',
    ]);
  });

  it('keeps the invoice series gap-free when the same paid invoices are synced again', async () => {
    const billing = ctx.app.get(BillingService);
    const { m, remote } = await storeWithMandate();
    const paid = (id: string) => ({
      id,
      status: 'paid',
      amount_paid: 1000,
      currency: 'INR',
      billing_start: unix(new Date()),
      billing_end: unix(new Date()) + 30 * 86_400,
      paid_at: unix(new Date()),
    });
    razorpay.listInvoices.mockResolvedValue([paid('inv_gap_1')]);
    await billing.applyRazorpay(remote('active'));
    await billing.applyRazorpay(remote('active'));
    await billing.applyRazorpay(remote('active'));
    razorpay.listInvoices.mockResolvedValue([paid('inv_gap_1'), paid('inv_gap_2')]);
    await billing.applyRazorpay(remote('active'));
    razorpay.listInvoices.mockResolvedValue([]);

    const rows = await ctx.platform.platformInvoice.findMany({
      where: { storeId: m.store.id },
      orderBy: { number: 'asc' },
    });
    expect(rows.map((r) => r.providerRef)).toEqual(['inv_gap_1', 'inv_gap_2']);
    expect(rows[1]!.number - rows[0]!.number).toBe(1);
  });

  it('warns once when a charge fails', async () => {
    const billing = ctx.app.get(BillingService);
    const { remote, email } = await storeWithMandate();
    await billing.applyRazorpay(remote('active'));
    await billing.applyRazorpay(remote('halted'));
    await billing.applyRazorpay(remote('halted'));
    expect((await subjectsTo(email)).filter((s) => s.startsWith('Payment failed'))).toEqual([
      'Payment failed for your Mail plan',
    ]);
  });

  it('confirms a cancellation the merchant asked for', async () => {
    const billing = ctx.app.get(BillingService);
    const { m, remote, email } = await storeWithMandate();
    await billing.applyRazorpay(remote('active'));
    razorpay.fetchSubscription.mockResolvedValueOnce(remote('active'));

    await billing.cancel({ id: m.store.id } as never, { id: m.session.user.id, email } as never, {
      ipAddress: null,
      userAgent: null,
    });
    expect(await subjectsTo(email)).toContain('Your Mail subscription is cancelled');
  });
  it('attaches the invoice PDF to the receipt and serves it to the store only', async () => {
    const billing = ctx.app.get(BillingService);
    const { m, remote, email } = await storeWithMandate();
    razorpay.listInvoices.mockResolvedValue([
      {
        id: 'inv_pdf_1',
        status: 'paid',
        amount_paid: 1000,
        currency: 'INR',
        billing_start: unix(new Date()),
        billing_end: unix(new Date()) + 30 * 86_400,
        paid_at: unix(new Date()),
      },
    ]);
    await billing.applyRazorpay(remote('active'));
    razorpay.listInvoices.mockResolvedValue([]);

    const rows = await ctx.platform.outboxMessage.findMany({ where: { type: 'email' } });
    const receipt = rows
      .map(
        (r) =>
          r.payload as {
            to: string;
            subject: string;
            attachments?: { filename: string; base64: string }[];
          },
      )
      .find((p) => p.to === email && p.subject.startsWith('Payment received'));
    expect(receipt?.attachments?.[0]?.filename).toMatch(
      /^MakeeShop-invoice-MES-\d{4}-\d{2}-\d{6}\.pdf$/,
    );
    expect(Buffer.from(receipt!.attachments![0]!.base64, 'base64').subarray(0, 5).toString()).toBe(
      '%PDF-',
    );

    const overview = await ctx
      .http()
      .get(`/api/v1/admin/stores/${m.store.id}/billing`)
      .set(m.auth)
      .expect(200);
    const invoice = overview.body.invoices[0] as { id: string; number: string };
    expect(invoice.number).toMatch(/^MES\/\d{4}-\d{2}\/\d{6}$/);
    const pdf = await ctx
      .http()
      .get(`/api/v1/admin/stores/${m.store.id}/billing/invoices/${invoice.id}/pdf`)
      .set(m.auth)
      .expect(200);
    expect(
      Buffer.from(pdf.body.base64 as string, 'base64')
        .subarray(0, 5)
        .toString(),
    ).toBe('%PDF-');

    // Another store cannot fetch it, even through its own billing route.
    const other = await merchantWithStore(ctx);
    await ctx
      .http()
      .get(`/api/v1/admin/stores/${other.store.id}/billing/invoices/${invoice.id}/pdf`)
      .set(other.auth)
      .expect(404);
  });
});
