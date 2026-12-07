import '../apps/api/node_modules/reflect-metadata/Reflect.js';
import { describe, it, expect, vi } from '../apps/api/node_modules/vitest/dist/index.js';
import { CustomerAuthService } from '../apps/api/src/customers/customer-auth.service';
import { BillingService } from '../apps/api/src/platform/billing.service';
import { PaymentWebhooksService } from '../apps/api/src/payments/payment-webhooks.service';
import { OrderLifecycle } from '../apps/api/src/orders/order-lifecycle.service';
import { DiscountRules } from '../apps/api/src/commerce/commerce-rules';
import { CheckoutService } from '../apps/api/src/checkout/checkout.service';

// Characterization tests: PASS means the reported undesirable behavior was reproduced.
// Persistence and provider boundaries are stubs, not a real database or network.
describe('Audit characterization against current service implementations', () => {
  it('SEC-01: new customer registration creates a session without email proof', async () => {
    const customer = { id: 'audit-customer', email: 'audit@example.invalid', name: 'Audit' };
    const tx = {
      customer: { findUnique: vi.fn(async () => null), create: vi.fn(async () => customer) },
      customerSession: { create: vi.fn(async () => ({})) },
    };
    const outbox = { enqueueEmail: vi.fn() };
    const service = new CustomerAuthService(
      { run: async (_id: string, fn: Function) => fn(tx) } as any,
      { hash: async () => 'stub-password-hash' } as any,
      outbox as any, {} as any,
    );
    const result = await service.register({ id: 'audit-store' } as any, 'audit.invalid', {
      email: customer.email, name: customer.name, password: 'Audit-only-password', acceptsMarketing: false,
    });
    expect(result.status).toBe('created');
    expect(tx.customerSession.create).toHaveBeenCalledOnce();
    expect(outbox.enqueueEmail).not.toHaveBeenCalled();
    expect(tx.customer.create.mock.calls[0][0].data.passwordHash).toBe('stub-password-hash');
  });

  it('SEC-02: two pre-payment evaluations both accept a discount with one use left', async () => {
    const discount = { id: 'discount', active: true, startsAt: null, endsAt: null,
      usageLimit: 1, usedCount: 0, minSubtotal: null, type: 'PERCENTAGE', value: 10 };
    const tx = { discountCode: { findUnique: async () => discount }, $executeRaw: vi.fn(async () => 1) };
    const rules = new DiscountRules();
    const results = await Promise.all([
      rules.evaluate(tx as any, 'store', 'ONEUSE', 10000),
      rules.evaluate(tx as any, 'store', 'ONEUSE', 10000),
    ]);
    expect(results.every(r => r.applied)).toBe(true);
    expect(tx.$executeRaw).not.toHaveBeenCalled();
  });

  it('SEC-03: an authenticated, zero-charge mandate switches to the more expensive plan', async () => {
    const sub = { id: 'sub-local', storeId: 'store', planId: 'standard', plan: { id: 'standard' },
      status: 'ACTIVE', provider: 'razorpay', providerRef: 'sub-old', providerPhase: 'regular' };
    const update = vi.fn(async () => ({}));
    const db = { subscription: { findUnique: async () => sub, update }, plan: { findUnique: async () => ({ id: 'pro' }) } };
    const remote = { id: 'sub-new', status: 'authenticated', paid_count: 0, current_start: null,
      current_end: null, start_at: null, notes: { storeId: 'store', planId: 'pro', phase: 'regular' } };
    const provider = { cancelSubscription: vi.fn(async () => ({})), listInvoices: async () => [] };
    const service = new BillingService({} as any, {} as any, {} as any, {} as any, {} as any,
      db as any, {} as any, {} as any, provider as any);
    (service as any).refreshLock = vi.fn(async () => {});
    await service.applyRazorpay(remote as any);
    expect(update.mock.calls[0][0].data.planId).toBe('pro');
    expect(update.mock.calls[0][0].data.providerRef).toBe('sub-new');
    expect(provider.cancelSubscription).toHaveBeenCalledWith('sub-old', false);
  });

  it('SEC-04: different successful payments for one order repeat paid-order side effects', async () => {
    let order: any = { id: 'order', status: 'PENDING_PAYMENT', financialStatus: 'PENDING',
      discountCode: 'CODE', lines: [], cartId: null };
    const payments: Record<string, any> = {
      first: { id: 'first', status: 'PENDING', amount: 100, currency: 'INR' },
      second: { id: 'second', status: 'PENDING', amount: 100, currency: 'INR' },
    };
    const tx = {
      $queryRaw: vi.fn(async () => []),
      payment: {
        findUniqueOrThrow: async ({ where }: any) => ({ ...payments[where.id], order: { ...order } }),
        update: async ({ where, data }: any) => Object.assign(payments[where.id], data),
      },
      order: { update: async ({ data }: any) => Object.assign(order, data) },
    };
    const discount = { redeem: vi.fn(async () => {}) };
    const webhooks = { emitOrder: vi.fn(async () => {}) };
    const service = new OrderLifecycle({ run: async (_id: string, fn: Function) => fn(tx) } as any,
      {} as any, {} as any, discount as any, {} as any, webhooks as any, {} as any, {} as any);
    for (const method of ['completeDraft', 'event', 'issueInvoice', 'issuePurchasedGiftCards', 'sendOrderEmails'])
      (service as any)[method] = vi.fn(async () => {});
    const paid = { amount: 100, currency: 'INR', providerPaymentId: 'stub' };
    await service.markPaid('store', 'first', paid);
    await service.markPaid('store', 'second', paid);
    expect(webhooks.emitOrder).toHaveBeenCalledTimes(2);
    expect((service as any).issuePurchasedGiftCards).toHaveBeenCalledTimes(2);
    expect(discount.redeem).toHaveBeenCalledTimes(2);
    await service.markPaid('store', 'second', paid);
    expect(webhooks.emitOrder).toHaveBeenCalledTimes(2); // Same payment IS deduplicated.
  });

  it('SEC-05: retry of an inserted but unfinished webhook is acknowledged without processing', async () => {
    const lifecycle = { markPaid: vi.fn() };
    const db = { webhookEvent: { createMany: vi.fn(async () => ({ count: 0 })) },
      payment: { findFirst: vi.fn() } };
    const service = new PaymentWebhooksService(new Map(), db as any, lifecycle as any, {} as any);
    const result = await service.applyStoreGateway('audit-store', 'razorpay', {
      kind: 'payment_succeeded', eventId: 'already-inserted-event', type: 'payment.captured',
      providerRef: 'ref', amount: 100, currency: 'INR', providerPaymentId: 'payment',
    });
    expect(result).toEqual({ received: true, duplicate: true });
    expect(lifecycle.markPaid).not.toHaveBeenCalled();
    expect(db.payment.findFirst).not.toHaveBeenCalled();
  });

  it('SEC-04: simultaneous openPayment calls create separate local payment records', async () => {
    let seq = 0;
    const tx = { order: { findUniqueOrThrow: async () => ({ shippingAddress: {} }) },
      payment: { create: vi.fn(async () => ({})) } };
    const service = Object.create(CheckoutService.prototype) as any;
    Object.assign(service, {
      tenantDb: { run: async (_id: string, fn: Function) => fn(tx) },
      urls: { originForHost: () => 'https://audit.invalid', orderAccessToken: () => 'test-token' },
      paymentAccounts: { requireDestination: async () => ({ accountId: 'account', provider: 'stub', feeBps: 0 }) },
      providers: new Map([['stub', { name: 'stub', createPayment: async () => ({ providerRef: `ref-${++seq}`, checkoutUrl: 'https://audit.invalid/pay' }) }]]),
    });
    const order = { id: 'order', number: 1, total: 100, giftCardAmount: 0, currency: 'INR', email: 'audit@example.invalid' };
    await Promise.all([service.openPayment({ id: 'store' }, 'audit.invalid', order), service.openPayment({ id: 'store' }, 'audit.invalid', order)]);
    expect(tx.payment.create).toHaveBeenCalledTimes(2);
    expect(seq).toBe(2);
  });
});
