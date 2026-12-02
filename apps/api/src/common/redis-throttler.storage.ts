import { Logger } from '@nestjs/common';
import type { ThrottlerStorage } from '@nestjs/throttler';
import type { Redis } from 'ioredis';

interface ThrottlerStorageRecord {
  totalHits: number;
  timeToExpire: number;
  isBlocked: boolean;
  timeToBlockExpire: number;
}

/**
 * Fixed window plus block, in one atomic round trip. KEYS[1] counts hits in the window, KEYS[2]
 * marks a block. ARGV: window ms, limit, block ms. Returns hits, window ms left, block ms left.
 */
const SCRIPT = `
local hits = redis.call('INCR', KEYS[1])
if hits == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end
local ttl = redis.call('PTTL', KEYS[1])
if ttl < 0 then
  redis.call('PEXPIRE', KEYS[1], ARGV[1])
  ttl = tonumber(ARGV[1])
end
local blocked = redis.call('PTTL', KEYS[2])
if blocked <= 0 and hits > tonumber(ARGV[2]) then
  redis.call('SET', KEYS[2], '1', 'PX', ARGV[3])
  blocked = tonumber(ARGV[3])
end
if blocked < 0 then blocked = 0 end
return {hits, ttl, blocked}
`;

/**
 * Rate-limit counters in Redis, shared by all API instances, with the same semantics as
 * PostgresThrottlerStorage. If Redis fails, the request is counted in `fallback` instead, so
 * limits keep holding (they are never silently switched off).
 */
export class RedisThrottlerStorage implements ThrottlerStorage {
  private readonly logger = new Logger(RedisThrottlerStorage.name);
  private lastWarning = 0;

  constructor(
    private readonly redis: Redis,
    private readonly fallback: ThrottlerStorage,
  ) {}

  async increment(
    key: string,
    ttl: number,
    limit: number,
    blockDuration: number,
    throttlerName: string,
  ): Promise<ThrottlerStorageRecord> {
    // Hash tag keeps both keys in one slot (Redis Cluster).
    const bucket = `rl:{${throttlerName}:${key}}`.slice(0, 220);
    try {
      const [hits, windowMs, blockedMs] = (await this.redis.eval(
        SCRIPT,
        2,
        `${bucket}:h`,
        `${bucket}:b`,
        String(ttl),
        String(limit),
        String(Math.max(blockDuration, ttl)),
      )) as [number, number, number];
      return {
        totalHits: hits,
        timeToExpire: Math.max(0, Math.ceil(windowMs / 1000)),
        isBlocked: blockedMs > 0,
        timeToBlockExpire: blockedMs > 0 ? Math.ceil(blockedMs / 1000) : 0,
      };
    } catch (error) {
      if (Date.now() - this.lastWarning > 60_000) {
        this.lastWarning = Date.now();
        this.logger.warn(
          `Redis rate limit unavailable, using fallback: ${(error as Error).message}`,
        );
      }
      return this.fallback.increment(key, ttl, limit, blockDuration, throttlerName);
    }
  }
}
