import { Controller, Get, Injectable, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { type Analytics, analyticsQuerySchema } from '@repo/contracts';
import type { z } from 'zod';
import type { StoreContext } from '../common/request.js';
import { CurrentStore } from '../common/request.js';
import { ZodPipe } from '../common/zod.js';
import { TenantDb } from '../database/database.module.js';
import { RequirePermission, StoreAccessGuard } from '../tenancy/store-access.guard.js';

/** The zone if the database will accept it (the setting is free text), otherwise UTC. */
function knownTimeZone(zone: string): string {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone });
    return zone;
  } catch {
    return 'UTC';
  }
}

/** Ranges longer than this are cached briefly: they scan every order line in the period. */
export const LIVE_RANGE_DAYS = 30;
export const SUMMARY_CACHE_MS = 60_000;
const SUMMARY_CACHE_MAX = 500;

@Injectable()
export class AnalyticsService {
  /** Long-range summaries per store and range (audit DB-04); the default 30 days stays live. */
  private readonly cache = new Map<string, { at: number; value: Promise<Analytics> }>();

  constructor(private readonly tenantDb: TenantDb) {}

  /** Sales metrics from paid orders, by payment date in days of the store's own time zone. */
  summary(store: StoreContext, days: number): Promise<Analytics> {
    if (days <= LIVE_RANGE_DAYS) return this.compute(store, days);
    const key = `${store.id}:${store.currency}:${days}`;
    const now = Date.now();
    const hit = this.cache.get(key);
    if (hit && now - hit.at < SUMMARY_CACHE_MS) return hit.value;
    if (this.cache.size >= SUMMARY_CACHE_MAX) {
      for (const [k, v] of this.cache) if (now - v.at >= SUMMARY_CACHE_MS) this.cache.delete(k);
      if (this.cache.size >= SUMMARY_CACHE_MAX) this.cache.clear();
    }
    const value = this.compute(store, days);
    this.cache.set(key, { at: now, value });
    value.catch(() => this.cache.delete(key));
    return value;
  }

  private async compute(store: StoreContext, days: number): Promise<Analytics> {
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    return this.tenantDb.run(store.id, async (tx) => {
      const { timezone } = await tx.store.findUniqueOrThrow({
        where: { id: store.id },
        select: { timezone: true },
      });
      const zone = knownTimeZone(timezone);
      const [totals] = await tx.$queryRaw<{ gross: number; orders: number; test: number }[]>`
        SELECT COALESCE(ROUND(SUM(total / "exchangeRate")), 0)::int AS gross, COUNT(*)::int AS orders,
               (COUNT(*) FILTER (WHERE "paymentProvider" = 'mock' OR "paymentProvider" LIKE 'own\_%\_test'))::int AS test
        FROM "Order"
        WHERE "storeId" = ${store.id}::uuid AND "paidAt" >= ${since}`;
      const [refunds] = await tx.$queryRaw<{ refunded: number }[]>`
        SELECT COALESCE(ROUND(SUM(r.amount / o."exchangeRate")), 0)::int AS refunded
        FROM "Refund" r JOIN "Order" o ON o.id = r."orderId"
        WHERE r."storeId" = ${store.id}::uuid AND r.status = 'SUCCEEDED' AND r."createdAt" >= ${since}`;
      const daily = await tx.$queryRaw<{ date: string; sales: number; orders: number }[]>`
        SELECT to_char(d.day, 'YYYY-MM-DD') AS date,
               COALESCE(ROUND(SUM(o.total / o."exchangeRate")), 0)::int AS sales,
               COUNT(o.id)::int AS orders
        FROM generate_series(
          date_trunc('day', ${since}::timestamptz AT TIME ZONE ${zone}),
          date_trunc('day', now() AT TIME ZONE ${zone}),
          interval '1 day'
        ) AS d(day)
        LEFT JOIN "Order" o ON o."storeId" = ${store.id}::uuid
          AND o."paidAt" >= ${since}
          AND o."paidAt" >= (d.day AT TIME ZONE ${zone}) AT TIME ZONE 'UTC'
          AND o."paidAt" < ((d.day + interval '1 day') AT TIME ZONE ${zone}) AT TIME ZONE 'UTC'
        GROUP BY d.day ORDER BY d.day`;
      const topProducts = await tx.$queryRaw<
        { title: string; quantity: number; revenue: number }[]
      >`
        SELECT l.title, SUM(l.quantity)::int AS quantity, ROUND(SUM((l."unitPrice" * l.quantity - l."discountTotal") / o."exchangeRate"))::int AS revenue
        FROM "OrderLine" l JOIN "Order" o ON o.id = l."orderId"
        WHERE o."storeId" = ${store.id}::uuid AND o."paidAt" >= ${since}
        GROUP BY l.title ORDER BY revenue DESC LIMIT 5`;

      const gross = totals?.gross ?? 0;
      const orderCount = totals?.orders ?? 0;
      const refunded = refunds?.refunded ?? 0;
      return {
        currency: store.currency,
        rangeDays: days,
        grossSales: gross,
        refunded,
        netSales: gross - refunded,
        orderCount,
        testOrderCount: totals?.test ?? 0,
        averageOrderValue: orderCount ? Math.round(gross / orderCount) : 0,
        daily,
        topProducts,
      };
    });
  }
}

@ApiTags('Analytics')
@ApiBearerAuth()
@UseGuards(StoreAccessGuard)
@Controller('admin/stores/:storeId/analytics')
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Get()
  @RequirePermission('analytics:read')
  summary(
    @CurrentStore() store: StoreContext,
    @Query(new ZodPipe(analyticsQuerySchema)) query: z.output<typeof analyticsQuerySchema>,
  ): Promise<Analytics> {
    return this.analytics.summary(store, query.days);
  }
}
