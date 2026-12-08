import { afterEach, describe, expect, it, vi } from 'vitest';
import type { StoreContext } from '../common/request.js';
import { AnalyticsService, SUMMARY_CACHE_MS } from './analytics.js';

// DB-04: long ranges scan every order line in the period, so they are cached for a minute;
// the default 30-day view always reads live data.
describe('AnalyticsService cache', () => {
  afterEach(() => vi.useRealTimers());

  function service() {
    const run = vi.fn().mockResolvedValue({ grossSales: 1 });
    const svc = new AnalyticsService({ run } as never);
    return { svc, run };
  }
  const store = { id: 's1', currency: 'INR' } as StoreContext;

  it('always recomputes the 30-day view', async () => {
    const { svc, run } = service();
    await svc.summary(store, 30);
    await svc.summary(store, 30);
    expect(run).toHaveBeenCalledTimes(2);
  });

  it('serves a long range from cache for a minute, then recomputes', async () => {
    vi.useFakeTimers();
    const { svc, run } = service();
    await svc.summary(store, 365);
    await svc.summary(store, 365);
    expect(run).toHaveBeenCalledTimes(1);
    await svc.summary({ ...store, id: 's2' }, 365);
    expect(run).toHaveBeenCalledTimes(2); // per store
    vi.advanceTimersByTime(SUMMARY_CACHE_MS);
    await svc.summary(store, 365);
    expect(run).toHaveBeenCalledTimes(3);
  });

  it('does not keep a failed computation', async () => {
    const { svc, run } = service();
    run.mockRejectedValueOnce(new Error('db down'));
    await expect(svc.summary(store, 90)).rejects.toThrow('db down');
    await expect(svc.summary(store, 90)).resolves.toEqual({ grossSales: 1 });
    expect(run).toHaveBeenCalledTimes(2);
  });
});
