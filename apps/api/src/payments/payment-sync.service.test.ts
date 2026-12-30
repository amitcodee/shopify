import { describe, expect, it, vi } from 'vitest';
import type { WebhookOutcome } from './payment-provider.js';
import { PaymentSyncService } from './payment-sync.service.js';

const PAYMENT = {
  id: 'p1',
  storeId: 's1',
  provider: 'own_stripe_test',
  providerRef: 'cs_test_1',
  amount: 14900,
  currency: 'INR',
};

function setup(answer: WebhookOutcome | null | Error, payment = PAYMENT) {
  const db = {
    payment: {
      findMany: vi.fn().mockResolvedValue([payment]),
      update: vi.fn().mockResolvedValue({}),
    },
  };
  const paymentStatus = vi.fn(() =>
    answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer),
  );
  const gateways = { adapterFor: vi.fn().mockResolvedValue({ paymentStatus }) };
  const webhooks = { applyStoreGateway: vi.fn().mockResolvedValue({ received: true }) };
  type Deps = ConstructorParameters<typeof PaymentSyncService>;
  const service = new PaymentSyncService(
    db as unknown as Deps[0],
    gateways as unknown as Deps[1],
    webhooks as unknown as Deps[2],
  );
  return { service, db, gateways, webhooks, paymentStatus };
}

const paid = (over: Partial<Extract<WebhookOutcome, { kind: 'payment_succeeded' }>> = {}) =>
  ({
    kind: 'payment_succeeded',
    eventId: 'check:cs_test_1:paid',
    type: 'stripe.session.paid',
    providerRef: 'cs_test_1',
    providerPaymentId: 'pi_1',
    amount: 14900,
    currency: 'INR',
    ...over,
  }) as const;

describe('PaymentSyncService', () => {
  it('marks a pending payment paid when the gateway says so, through the webhook path', async () => {
    const { service, webhooks, gateways, paymentStatus, db } = setup(paid());
    expect(await service.syncDue()).toBe(1);
    // The store's own keys, in test or live mode alike.
    expect(gateways.adapterFor).toHaveBeenCalledWith('s1', 'stripe');
    expect(paymentStatus).toHaveBeenCalledWith({
      providerRef: 'cs_test_1',
      amount: 14900,
      currency: 'INR',
    });
    expect(webhooks.applyStoreGateway).toHaveBeenCalledWith('s1', 'stripe', paid());
    // Only pending payments of the stores' own gateways, on orders still awaiting payment.
    expect(db.payment.findMany.mock.calls[0]![0].where).toMatchObject({
      status: 'PENDING',
      provider: { startsWith: 'own_' },
      order: { status: 'PENDING_PAYMENT' },
    });
  });

  it('leaves the payment alone when it is unpaid, failed, a different amount, or the gateway errors', async () => {
    for (const answer of [
      null,
      { kind: 'ignored', eventId: 'e', type: 't' } as const,
      { kind: 'payment_failed', eventId: 'e', type: 't', providerRef: 'cs_test_1' } as const,
      paid({ amount: 100 }),
      paid({ currency: 'USD' }),
      new Error('gateway down'),
    ]) {
      const { service, webhooks } = setup(answer);
      expect(await service.syncDue()).toBe(0);
      expect(webhooks.applyStoreGateway).not.toHaveBeenCalled();
    }
  });

  it('asks at once about the order a shopper is looking at, without the waiting time', async () => {
    const { service, webhooks, db } = setup(paid());
    expect(await service.syncOrder('s1', 1007)).toBe(true);
    expect(webhooks.applyStoreGateway).toHaveBeenCalledWith('s1', 'stripe', paid());
    const where = db.payment.findMany.mock.calls[0]![0].where;
    expect(where).toMatchObject({
      storeId: 's1',
      status: 'PENDING',
      order: { storeId: 's1', number: 1007, status: 'PENDING_PAYMENT' },
    });
    // No minimum age, but not more often than every few seconds.
    expect(where.createdAt).toBeUndefined();
    expect(where.updatedAt.lt).toBeInstanceOf(Date);

    const unpaid = setup(null);
    expect(await unpaid.service.syncOrder('s1', 1007)).toBe(false);
  });

  it('skips gateways that cannot be asked', async () => {
    const { service, gateways, webhooks } = setup(paid());
    gateways.adapterFor.mockResolvedValue({});
    expect(await service.syncDue()).toBe(0);
    gateways.adapterFor.mockResolvedValue(null);
    expect(await service.syncDue()).toBe(0);
    expect(webhooks.applyStoreGateway).not.toHaveBeenCalled();
  });
});
