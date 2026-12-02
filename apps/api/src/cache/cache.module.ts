import {
  Global,
  Inject,
  Injectable,
  Logger,
  Module,
  type OnModuleDestroy,
  Optional,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Redis } from 'ioredis';
import { ENV, type Env } from '../config/env.js';

/** The shared Redis connection, or null when REDIS_URL is not set (single-instance setups). */
export const REDIS = Symbol('REDIS');

const CHANNEL = 'cache:invalidate';

export function createRedis(url: string): Redis {
  return new Redis(url, {
    // Fail fast: a cache or limiter that waits on a dead Redis would slow every request.
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
    connectTimeout: 5_000,
    commandTimeout: 2_000,
    retryStrategy: (times) => Math.min(times * 500, 5_000),
    keyPrefix: 'shop:',
  });
}

/**
 * Shared cache plus cross-instance invalidation. Every operation is best effort: when Redis is
 * missing or failing, reads miss and callers fall back to the database, so Redis is an
 * accelerator, never a source of truth.
 */
@Injectable()
export class CacheBus implements OnModuleDestroy {
  private readonly logger = new Logger(CacheBus.name);
  private readonly instance = randomUUID();
  private readonly handlers = new Map<string, Set<() => void>>();
  private subscriber: Redis | null = null;

  constructor(@Optional() @Inject(REDIS) private readonly redis: Redis | null = null) {
    if (!redis) return;
    this.subscriber = redis.duplicate({ enableOfflineQueue: true, commandTimeout: undefined });
    this.subscriber.on('error', (error: Error) =>
      this.logger.warn(`Redis subscriber: ${error.message}`),
    );
    void this.subscriber.subscribe(CHANNEL).catch((error: Error) => {
      this.logger.warn(`Cache invalidation channel unavailable: ${error.message}`);
    });
    this.subscriber.on('message', (_channel: string, raw: string) => {
      try {
        const message = JSON.parse(raw) as { topic?: string; from?: string };
        if (message.topic && message.from !== this.instance) this.runLocal(message.topic);
      } catch {
        // Ignore malformed messages.
      }
    });
  }

  get enabled(): boolean {
    return this.redis !== null && this.redis.status === 'ready';
  }

  /** Runs `handler` whenever `topic` is invalidated on any instance. */
  on(topic: string, handler: () => void): void {
    const set = this.handlers.get(topic) ?? new Set();
    set.add(handler);
    this.handlers.set(topic, set);
  }

  /** Drops `topic` everywhere: local handlers now, shared entries by version, other instances by pub/sub. */
  async invalidate(topic: string): Promise<void> {
    this.runLocal(topic);
    if (!this.redis) return;
    try {
      await this.redis.incr(`v:${topic}`);
      await this.redis.publish(CHANNEL, JSON.stringify({ topic, from: this.instance }));
    } catch (error) {
      this.logger.warn(`Invalidate ${topic} failed: ${(error as Error).message}`);
    }
  }

  /** Current generation of `topic`; shared entries are keyed by it so a bump drops them all. */
  async version(topic: string): Promise<string | null> {
    if (!this.redis) return null;
    try {
      return (await this.redis.get(`v:${topic}`)) ?? '0';
    } catch {
      return null;
    }
  }

  async getJson<T>(key: string): Promise<T | undefined> {
    if (!this.redis) return undefined;
    try {
      const raw = await this.redis.get(key);
      return raw === null ? undefined : (JSON.parse(raw) as T);
    } catch {
      return undefined;
    }
  }

  async setJson(key: string, value: unknown, ttlMs: number): Promise<void> {
    if (!this.redis) return;
    try {
      await this.redis.set(key, JSON.stringify(value), 'PX', ttlMs);
    } catch {
      // Best effort.
    }
  }

  /** PING with a short timeout, for readiness checks. */
  async ping(): Promise<boolean> {
    if (!this.redis) return false;
    try {
      return (await this.redis.ping()) === 'PONG';
    } catch {
      return false;
    }
  }

  private runLocal(topic: string): void {
    for (const handler of this.handlers.get(topic) ?? []) {
      try {
        handler();
      } catch (error) {
        this.logger.warn(`Invalidation handler for ${topic}: ${(error as Error).message}`);
      }
    }
  }

  async onModuleDestroy(): Promise<void> {
    await Promise.allSettled([this.subscriber?.quit(), this.redis?.quit()]);
  }
}

@Global()
@Module({
  providers: [
    {
      provide: REDIS,
      inject: [ENV],
      useFactory: (env: Env): Redis | null => {
        if (!env.REDIS_URL) return null;
        const redis = createRedis(env.REDIS_URL);
        const logger = new Logger('Redis');
        redis.on('error', (error: Error) => logger.warn(error.message));
        return redis;
      },
    },
    CacheBus,
  ],
  exports: [REDIS, CacheBus],
})
export class CacheModule {}
