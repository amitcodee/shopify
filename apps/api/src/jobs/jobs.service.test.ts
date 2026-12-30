import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Env } from '../config/env.js';
import { JobsService } from './jobs.service.js';

function jobs() {
  const s = {
    outbox: { processBatch: vi.fn().mockResolvedValue(0) },
    lifecycle: { expireStaleOrders: vi.fn().mockResolvedValue(0) },
    billing: { renewDue: vi.fn().mockResolvedValue(0) },
    maintenance: {
      cleanup: vi.fn().mockResolvedValue({}),
      checkFailedOutbox: vi.fn().mockResolvedValue(0),
    },
    recovery: { sendDue: vi.fn().mockResolvedValue(0) },
    webhooks: { deliverDue: vi.fn().mockResolvedValue(0) },
    closures: { purgeDue: vi.fn().mockResolvedValue(0) },
    reviewRequests: { sendDue: vi.fn().mockResolvedValue(0) },
    refunds: { syncDue: vi.fn().mockResolvedValue(0) },
    marketing: { sendDue: vi.fn().mockResolvedValue(0) },
    whatsapp: { deliverDue: vi.fn().mockResolvedValue(0) },
    shipping: { deliverDue: vi.fn().mockResolvedValue(0) },
    payments: { syncDue: vi.fn().mockResolvedValue(0) },
  };
  const env = { RUN_JOBS: 'true', NODE_ENV: 'test' } as unknown as Env;
  type Deps = ConstructorParameters<typeof JobsService>;
  const service = new JobsService(
    env,
    s.outbox as unknown as Deps[1],
    s.lifecycle as unknown as Deps[2],
    s.billing as unknown as Deps[3],
    s.maintenance as unknown as Deps[4],
    s.recovery as unknown as Deps[5],
    s.webhooks as unknown as Deps[6],
    s.closures as unknown as Deps[7],
    s.reviewRequests as unknown as Deps[8],
    s.refunds as unknown as Deps[9],
    s.marketing as unknown as Deps[10],
    s.whatsapp as unknown as Deps[11],
    s.shipping as unknown as Deps[12],
    s.payments as unknown as Deps[13],
  );
  return { service, s };
}

describe('JobsService', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('runs daily retention and store erasure soon after boot, not only after 24 h uptime (DB-01)', async () => {
    vi.useFakeTimers();
    const { service, s } = jobs();
    service.onApplicationBootstrap();
    await vi.advanceTimersByTimeAsync(10 * 60_000);
    expect(s.maintenance.cleanup).toHaveBeenCalledOnce();
    expect(s.closures.purgeDue).toHaveBeenCalledOnce();
    // Then on the regular interval, not again on every tick.
    await vi.advanceTimersByTimeAsync(60 * 60_000);
    expect(s.maintenance.cleanup).toHaveBeenCalledOnce();
    service.onModuleDestroy();
  });

  it('stops every timer, including pending first runs, on shutdown', async () => {
    vi.useFakeTimers();
    const { service, s } = jobs();
    service.onApplicationBootstrap();
    service.onModuleDestroy();
    await vi.advanceTimersByTimeAsync(25 * 60 * 60_000);
    expect(s.maintenance.cleanup).not.toHaveBeenCalled();
    expect(s.outbox.processBatch).not.toHaveBeenCalled();
  });
});
