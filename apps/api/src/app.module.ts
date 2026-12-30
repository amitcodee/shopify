import { type DynamicModule, Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AuditModule } from './audit/audit.module.js';
import { AuthModule } from './auth/auth.module.js';
import { CatalogModule } from './catalog/catalog.module.js';
import { PurchasingModule } from './purchasing/purchasing.module.js';
import { AiModule } from './ai/ai.module.js';
import { CommerceModule } from './commerce/commerce.module.js';
import { CacheModule, REDIS } from './cache/cache.module.js';
import { PostgresThrottlerStorage } from './common/postgres-throttler.storage.js';
import { RedisThrottlerStorage } from './common/redis-throttler.storage.js';
import { ProblemDetailsFilter } from './common/problem-details.filter.js';
import { ConfigModule } from './config/config.module.js';
import type { Env } from './config/env.js';
import type { PrismaClient } from '@repo/db';
import type { Redis } from 'ioredis';
import { DatabaseModule, PLATFORM_DB } from './database/database.module.js';
import { EmailModule } from './email/email.module.js';
import { GiftCardsModule } from './gift-cards/gift-cards.module.js';
import { DeveloperModule } from './webhooks/developer.js';
import { WebhooksCoreModule } from './webhooks/webhooks.service.js';
import { WhatsappModule } from './whatsapp/whatsapp.module.js';
import { ShippingModule } from './shipping/shipping.module.js';
import { HealthModule } from './health/health.module.js';
import { OnlineStoreModule } from './online-store/online-store.module.js';
import { PlatformAdminModule } from './platform/platform-admin.module.js';
import { PlatformCoreModule } from './platform/platform-core.module.js';
import { SettingsModule } from './settings/settings.module.js';
import { StaffModule } from './staff/staff.module.js';
import { StorageModule } from './storage/storage.module.js';
import { StorefrontModule } from './storefront/storefront.module.js';
import { StoresModule } from './stores/stores.module.js';
import { SupportModule } from './support/support.js';

/** Shared across instances: Redis when configured (PostgreSQL if it fails), else PostgreSQL. */
function throttlerStorage(env: Env, db: PrismaClient, redis: Redis | null) {
  const store = env.RATE_LIMIT_STORE ?? (redis ? 'redis' : 'postgres');
  if (store === 'memory') return undefined;
  const postgres = new PostgresThrottlerStorage(db);
  return store === 'redis' && redis ? new RedisThrottlerStorage(redis, postgres) : postgres;
}

@Module({})
export class AppModule {
  static register(env: Env): DynamicModule {
    return {
      module: AppModule,
      imports: [
        ConfigModule.register(env),
        CacheModule,
        ThrottlerModule.forRootAsync({
          imports: [DatabaseModule, CacheModule],
          inject: [PLATFORM_DB, REDIS],
          useFactory: (db: PrismaClient, redis: Redis | null) => ({
            throttlers: [{ ttl: 60_000, limit: 300 }],
            // Integration tests sign up many users from one IP.
            skipIf: () => env.NODE_ENV === 'test',
            storage: throttlerStorage(env, db, redis),
          }),
        }),
        DatabaseModule,
        AuditModule,
        WebhooksCoreModule,
        WhatsappModule,
        ShippingModule,
        PlatformCoreModule,
        EmailModule,
        StorageModule,
        AuthModule,
        HealthModule,
        StoresModule,
        CatalogModule,
        PurchasingModule,
        StaffModule,
        StorefrontModule,
        CommerceModule,
        SettingsModule,
        AiModule,
        OnlineStoreModule,
        GiftCardsModule,
        DeveloperModule,
        PlatformAdminModule,
        SupportModule,
      ],
      providers: [
        { provide: APP_GUARD, useClass: ThrottlerGuard },
        { provide: APP_FILTER, useClass: ProblemDetailsFilter },
      ],
    };
  }
}
