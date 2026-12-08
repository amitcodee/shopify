import { Controller, Get, Inject, Optional, ServiceUnavailableException } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { type HealthResponse, healthResponseSchema } from '@repo/contracts';
import type { PrismaClient } from '@repo/db';
import { Public } from '../auth/auth.guard.js';
import { CacheBus } from '../cache/cache.module.js';
import type { Env } from '../config/env.js';
import { ENV } from '../config/env.js';
import { APP_DB } from '../database/database.module.js';

@ApiTags('Health')
@Public()
@SkipThrottle()
@Controller('health')
export class HealthController {
  constructor(
    @Inject(ENV) private readonly env: Env,
    @Inject(APP_DB) private readonly db: PrismaClient,
    @Optional() @Inject(CacheBus) private readonly cache: CacheBus | null = null,
  ) {}

  /** Liveness: the process is up. */
  @Get()
  @ApiOkResponse({ description: 'The API process is up and serving requests.' })
  check(): HealthResponse {
    return healthResponseSchema.parse({
      status: 'ok',
      service: 'api',
      version: this.env.APP_VERSION,
      uptimeSeconds: process.uptime(),
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Readiness: the database is reachable. Redis is reported but never fails readiness: it is a
   * shared accelerator and every caller falls back to PostgreSQL without it.
   */
  @Get('ready')
  async ready(): Promise<{ status: 'ok'; database: 'up'; redis: 'up' | 'down' | 'disabled' }> {
    try {
      await this.db.$queryRaw`SELECT 1`;
    } catch {
      throw new ServiceUnavailableException('Database unavailable.');
    }
    const redis = !this.env.REDIS_URL ? 'disabled' : (await this.cache?.ping()) ? 'up' : 'down';
    return { status: 'ok', database: 'up', redis };
  }
}
