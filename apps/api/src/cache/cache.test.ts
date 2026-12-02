import type { ThrottlerStorage } from '@nestjs/throttler';
import RedisMock from 'ioredis-mock';
import type { Redis } from 'ioredis';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RedisThrottlerStorage } from '../common/redis-throttler.storage.js';
import { CacheBus } from './cache.module.js';

const redises: Redis[] = [];
function redis(): Redis {
  const r: Redis = new RedisMock({ keyPrefix: 'shop:' });
  redises.push(r);
  return r;
}

afterEach(async () => {
  await Promise.allSettled(redises.splice(0).map((r) => r.flushall()));
});

const failing: ThrottlerStorage = {
  increment: vi.fn(() => Promise.reject(new Error('fallback should not be used'))),
};

describe('RedisThrottlerStorage', () => {
  it('counts hits in a fixed window and blocks once the limit is passed', async () => {
    const storage = new RedisThrottlerStorage(redis(), failing);
    const hit = () => storage.increment('1.2.3.4', 60_000, 3, 0, 'default');

    expect(await hit()).toMatchObject({ totalHits: 1, isBlocked: false });
    expect(await hit()).toMatchObject({ totalHits: 2, isBlocked: false });
    const third = await hit();
    expect(third).toMatchObject({ totalHits: 3, isBlocked: false });
    expect(third.timeToExpire).toBeGreaterThan(55);
    expect(third.timeToExpire).toBeLessThanOrEqual(60);

    const fourth = await hit();
    expect(fourth).toMatchObject({ totalHits: 4, isBlocked: true });
    expect(fourth.timeToBlockExpire).toBeGreaterThan(55);
    // Other keys have their own windows.
    expect(await storage.increment('5.6.7.8', 60_000, 3, 0, 'default')).toMatchObject({
      totalHits: 1,
      isBlocked: false,
    });
  });

  it('uses the longer of block duration and window for the block', async () => {
    const storage = new RedisThrottlerStorage(redis(), failing);
    await storage.increment('k', 1_000, 1, 0, 'login');
    const blocked = await storage.increment('k', 1_000, 1, 900_000, 'login');
    expect(blocked.isBlocked).toBe(true);
    expect(blocked.timeToBlockExpire).toBeGreaterThan(890);
  });

  it('falls back to the other store when Redis fails, so limits never switch off', async () => {
    const broken = {
      eval: vi.fn(() => Promise.reject(new Error('down'))),
    } as unknown as Redis;
    const record = { totalHits: 7, timeToExpire: 30, isBlocked: false, timeToBlockExpire: 0 };
    const increment = vi.fn(() => Promise.resolve(record));
    const fallback: ThrottlerStorage = { increment };
    const storage = new RedisThrottlerStorage(broken, fallback);
    expect(await storage.increment('k', 60_000, 10, 0, 'default')).toEqual(record);
    expect(increment).toHaveBeenCalledWith('k', 60_000, 10, 0, 'default');
  });
});

describe('CacheBus', () => {
  it('is a no-op without Redis: reads miss, invalidation runs local handlers', async () => {
    const bus = new CacheBus(null);
    const handler = vi.fn();
    bus.on('topic', handler);
    await bus.setJson('k', { a: 1 }, 1_000);
    expect(await bus.getJson('k')).toBeUndefined();
    expect(await bus.version('topic')).toBeNull();
    await bus.invalidate('topic');
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('stores JSON with a TTL and bumps the topic version on invalidate', async () => {
    const bus = new CacheBus(redis());
    await bus.setJson('k', { a: 1 }, 60_000);
    expect(await bus.getJson('k')).toEqual({ a: 1 });
    expect(await bus.version('routing')).toBe('0');
    await bus.invalidate('routing');
    expect(await bus.version('routing')).toBe('1');
    expect(await bus.ping()).toBe(true);
    await bus.onModuleDestroy();
  });

  it('tells other instances to drop their local copies', async () => {
    const shared = redis();
    const a = new CacheBus(shared);
    const b = new CacheBus(shared.duplicate());
    const onA = vi.fn();
    const onB = vi.fn();
    a.on('routing', onA);
    b.on('routing', onB);
    // Let both subscriptions settle.
    await new Promise((resolve) => setTimeout(resolve, 20));

    await a.invalidate('routing');
    await vi.waitFor(() => expect(onB).toHaveBeenCalledTimes(1));
    // The sender ran its own handler once, not again from its own broadcast.
    expect(onA).toHaveBeenCalledTimes(1);
    await Promise.all([a.onModuleDestroy(), b.onModuleDestroy()]);
  });

  it('survives a failing Redis: reads miss and nothing throws', async () => {
    const broken = new Proxy(
      {},
      {
        get: (_t, prop) =>
          prop === 'duplicate'
            ? () => ({
                on: vi.fn(),
                subscribe: vi.fn(() => Promise.resolve(undefined)),
                quit: vi.fn(),
              })
            : prop === 'status'
              ? 'end'
              : vi.fn(() => Promise.reject(new Error('down'))),
      },
    ) as unknown as Redis;
    const bus = new CacheBus(broken);
    expect(await bus.getJson('k')).toBeUndefined();
    expect(await bus.version('t')).toBeNull();
    await expect(bus.setJson('k', 1, 1000)).resolves.toBeUndefined();
    await expect(bus.invalidate('t')).resolves.toBeUndefined();
    expect(await bus.ping()).toBe(false);
  });
});
