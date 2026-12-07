import { Injectable } from '@nestjs/common';
import { type aiInsightsInputSchema, type AiInsightsReply, currencyDigits } from '@repo/contracts';
import type { z } from 'zod';
import type { StoreContext } from '../common/request.js';
import { TenantDb } from '../database/database.module.js';
import { AiProviderError, parseJsonReply } from './ai-client.js';
import { AiService, callAi } from './ai.service.js';

type Input = z.output<typeof aiInsightsInputSchema>;

/** Paid orders, test payments excluded (mock and own-gateway test mode). */
const REAL_PAID = `o."paidAt" IS NOT NULL AND o.status <> 'CANCELLED' AND o."paymentProvider" <> 'mock' AND o."paymentProvider" NOT LIKE 'own\\_%\\_test'`;

const SYSTEM = `You are the store analyst inside an online store's admin. The merchant asks about their products, stock, customers and sales; you answer from the store data below.

Rules:
- Use only the numbers in the store data. If the data cannot answer something (for example traffic, ad spend, profit margins without costs), say so plainly and suggest what they could track.
- Be specific: name products, give numbers with the currency, compare with the previous period when it helps.
- When asked for advice, give 2 to 5 practical next steps that fit a small online store (pricing, bundles, restocking, descriptions, photos, discounts, collections, homepage placement, re-engaging customers). Never promise results.
- Reply in the language and style the merchant writes in (English, Hindi or Hinglish).
- Keep it short and scannable: short paragraphs, lists with lines starting "• ", **bold** for key numbers. No tables, no headings.
- Amounts are in major currency units. Orders paid with test payments are already excluded.

Answer with one JSON object: {"reply": "<your answer>", "suggestions": ["<up to 3 short follow-up questions the merchant might ask next, in their language>"]}.`;

@Injectable()
export class AiInsightsService {
  constructor(
    private readonly tenantDb: TenantDb,
    private readonly ai: AiService,
  ) {}

  async chat(store: StoreContext, input: Input): Promise<AiInsightsReply> {
    const client = await this.ai.clientFor(store.id, 'aiInsights');
    const snapshot = await this.snapshot(store, input.days);
    const history = input.messages.slice(0, -1).slice(-16);
    const question = input.messages.at(-1)!.content;
    const text = await callAi(() =>
      client.complete({
        system: `${SYSTEM}\n\n<store_data>\n${JSON.stringify(snapshot)}\n</store_data>`,
        history,
        prompt: question,
        json: true,
        maxTokens: 2500,
      }),
    );
    try {
      const parsed = parseJsonReply(text) as { reply?: unknown; suggestions?: unknown };
      const reply = typeof parsed.reply === 'string' ? parsed.reply.trim() : '';
      if (reply) {
        return {
          reply: reply.slice(0, 8000),
          suggestions: Array.isArray(parsed.suggestions)
            ? parsed.suggestions
                .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
                .map((s) => s.trim().slice(0, 160))
                .slice(0, 3)
            : [],
        };
      }
    } catch (error) {
      if (!(error instanceof AiProviderError)) throw error;
    }
    // Some models ignore the JSON request: their plain answer is still the reply.
    return { reply: text.trim().slice(0, 8000), suggestions: [] };
  }

  /** A compact picture of the store for the model: catalog, stock and sales of the period. */
  async snapshot(store: StoreContext, days: number) {
    const digits = currencyDigits(store.currency);
    const major = (minor: number) => Math.round(minor) / 10 ** digits;
    const now = Date.now();
    const since = new Date(now - days * 86_400_000);
    const before = new Date(now - 2 * days * 86_400_000);
    const sid = store.id;

    return this.tenantDb.run(sid, async (tx) => {
      const info = await tx.store.findUniqueOrThrow({
        where: { id: sid },
        select: { name: true, timezone: true, createdAt: true },
      });
      const totals = await tx.$queryRawUnsafe<
        { period: string; gross: number; orders: number; customers: number }[]
      >(
        `SELECT CASE WHEN o."paidAt" >= $2 THEN 'current' ELSE 'previous' END AS period,
                COALESCE(ROUND(SUM(o.total / o."exchangeRate")), 0)::float AS gross,
                COUNT(*)::int AS orders,
                COUNT(DISTINCT COALESCE(o."customerId"::text, lower(o.email)))::int AS customers
         FROM "Order" o
         WHERE o."storeId" = $1::uuid AND o."paidAt" >= $3 AND ${REAL_PAID}
         GROUP BY 1`,
        sid,
        since,
        before,
      );
      const current = totals.find((t) => t.period === 'current');
      const previous = totals.find((t) => t.period === 'previous');
      const [refunds] = await tx.$queryRaw<{ refunded: number }[]>`
        SELECT COALESCE(ROUND(SUM(r.amount / o."exchangeRate")), 0)::float AS refunded
        FROM "Refund" r JOIN "Order" o ON o.id = r."orderId"
        WHERE r."storeId" = ${sid}::uuid AND r.status = 'SUCCEEDED' AND r."createdAt" >= ${since}`;

      // Daily for short periods, weekly for long ones.
      const bucket = days <= 31 ? 'day' : days <= 120 ? 'week' : 'month';
      const series = await tx.$queryRawUnsafe<{ start: string; sales: number; orders: number }[]>(
        `SELECT to_char(date_trunc('${bucket}', o."paidAt"), 'YYYY-MM-DD') AS start,
                COALESCE(ROUND(SUM(o.total / o."exchangeRate")), 0)::float AS sales,
                COUNT(*)::int AS orders
         FROM "Order" o
         WHERE o."storeId" = $1::uuid AND o."paidAt" >= $2 AND ${REAL_PAID}
         GROUP BY 1 ORDER BY 1`,
        sid,
        since,
      );

      const productSales = await tx.$queryRawUnsafe<
        { productId: string; period: string; units: number; revenue: number }[]
      >(
        `SELECT l."productId"::text AS "productId",
                CASE WHEN o."paidAt" >= $2 THEN 'current' ELSE 'previous' END AS period,
                SUM(l.quantity)::int AS units,
                ROUND(SUM((l."unitPrice" * l.quantity - l."discountTotal") / o."exchangeRate"))::float AS revenue
         FROM "OrderLine" l JOIN "Order" o ON o.id = l."orderId"
         WHERE o."storeId" = $1::uuid AND o."paidAt" >= $3 AND l."productId" IS NOT NULL AND ${REAL_PAID}
         GROUP BY 1, 2`,
        sid,
        since,
        before,
      );
      const salesOf = new Map<string, { units: number; revenue: number; prevUnits: number }>();
      for (const row of productSales) {
        const entry = salesOf.get(row.productId) ?? { units: 0, revenue: 0, prevUnits: 0 };
        if (row.period === 'current') {
          entry.units += row.units;
          entry.revenue += row.revenue;
        } else entry.prevUnits += row.units;
        salesOf.set(row.productId, entry);
      }

      const products = await tx.product.findMany({
        where: { storeId: sid, status: { not: 'ARCHIVED' } },
        select: {
          id: true,
          title: true,
          status: true,
          productType: true,
          vendor: true,
          tags: true,
          reviewCount: true,
          ratingSum: true,
          publishedAt: true,
          createdAt: true,
          _count: { select: { images: true } },
          variants: {
            select: {
              title: true,
              price: true,
              compareAtPrice: true,
              costPerItem: true,
              trackInventory: true,
              inventoryQuantity: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 400,
      });
      const catalog = products
        .map((p) => {
          const prices = p.variants.map((v) => v.price);
          const tracked = p.variants.filter((v) => v.trackInventory);
          const sold = salesOf.get(p.id);
          const costs = p.variants.map((v) => v.costPerItem).filter((c): c is number => c !== null);
          return {
            title: p.title,
            status: p.status.toLowerCase(),
            type: p.productType || undefined,
            vendor: p.vendor || undefined,
            tags: p.tags.slice(0, 6),
            price: prices.length
              ? Math.min(...prices) === Math.max(...prices)
                ? major(prices[0]!)
                : `${major(Math.min(...prices))}–${major(Math.max(...prices))}`
              : undefined,
            onSale: p.variants.some((v) => v.compareAtPrice !== null && v.compareAtPrice > v.price),
            cost: costs.length ? major(Math.min(...costs)) : undefined,
            stock: tracked.length
              ? tracked.reduce((s, v) => s + v.inventoryQuantity, 0)
              : 'not tracked',
            variants: p.variants.length,
            photos: p._count.images,
            rating: p.reviewCount ? Math.round((p.ratingSum / p.reviewCount) * 10) / 10 : undefined,
            reviews: p.reviewCount || undefined,
            added: p.createdAt.toISOString().slice(0, 10),
            unitsSold: sold?.units ?? 0,
            revenue: sold ? major(sold.revenue) : 0,
            unitsSoldPreviousPeriod: sold?.prevUnits ?? 0,
          };
        })
        .sort((a, b) => b.revenue - a.revenue || b.unitsSold - a.unitsSold)
        .slice(0, 150);

      const lowStock = products
        .filter((p) => p.status === 'ACTIVE')
        .flatMap((p) =>
          p.variants
            .filter((v) => v.trackInventory && v.inventoryQuantity <= 5)
            .map((v) => ({
              product: p.title,
              variant: v.title === 'Default' || v.title === 'Default Title' ? undefined : v.title,
              stock: v.inventoryQuantity,
            })),
        )
        .slice(0, 40);

      const [customers] = await tx.$queryRaw<{ total: number; newInPeriod: number }[]>`
        SELECT COUNT(*)::int AS total, (COUNT(*) FILTER (WHERE "createdAt" >= ${since}))::int AS "newInPeriod"
        FROM "Customer" WHERE "storeId" = ${sid}::uuid`;
      const [repeat] = await tx.$queryRawUnsafe<{ repeat: number }[]>(
        `SELECT COUNT(*)::int AS repeat FROM (
           SELECT COALESCE(o."customerId"::text, lower(o.email)) AS buyer
           FROM "Order" o WHERE o."storeId" = $1::uuid AND ${REAL_PAID}
           GROUP BY 1 HAVING COUNT(*) > 1) AS r`,
        sid,
      );
      const discounts = await tx.$queryRawUnsafe<
        { code: string; orders: number; discount: number }[]
      >(
        `SELECT o."discountCode" AS code, COUNT(*)::int AS orders,
                ROUND(SUM(o."discountTotal" / o."exchangeRate"))::float AS discount
         FROM "Order" o
         WHERE o."storeId" = $1::uuid AND o."paidAt" >= $2 AND o."discountCode" IS NOT NULL AND ${REAL_PAID}
         GROUP BY 1 ORDER BY 2 DESC LIMIT 5`,
        sid,
        since,
      );
      const cities = await tx.$queryRawUnsafe<{ city: string; orders: number }[]>(
        `SELECT initcap(trim(o."shippingAddress"->>'city')) AS city, COUNT(*)::int AS orders
         FROM "Order" o
         WHERE o."storeId" = $1::uuid AND o."paidAt" >= $2 AND ${REAL_PAID}
           AND coalesce(trim(o."shippingAddress"->>'city'), '') <> ''
         GROUP BY 1 ORDER BY 2 DESC LIMIT 8`,
        sid,
        since,
      );
      const [pending] = await tx.$queryRawUnsafe<{ unfulfilled: number; unpaid: number }[]>(
        `SELECT (COUNT(*) FILTER (WHERE o."paidAt" IS NOT NULL AND o.status = 'OPEN' AND o."fulfillmentStatus" = 'UNFULFILLED'))::int AS unfulfilled,
                (COUNT(*) FILTER (WHERE o.status = 'PENDING_PAYMENT' AND o."createdAt" >= $2))::int AS unpaid
         FROM "Order" o WHERE o."storeId" = $1::uuid`,
        sid,
        since,
      );

      const gross = current?.gross ?? 0;
      const orders = current?.orders ?? 0;
      const prevGross = previous?.gross ?? 0;
      const prevOrders = previous?.orders ?? 0;
      return {
        store: {
          name: info.name,
          currency: store.currency,
          timezone: info.timezone,
          openSince: info.createdAt.toISOString().slice(0, 10),
          today: new Date(now).toISOString().slice(0, 10),
        },
        period: { days, from: since.toISOString().slice(0, 10) },
        sales: {
          grossSales: major(gross),
          refunded: major(refunds?.refunded ?? 0),
          orders,
          averageOrderValue: orders ? major(gross / orders) : 0,
          buyers: current?.customers ?? 0,
          previousPeriod: {
            grossSales: major(prevGross),
            orders: prevOrders,
            averageOrderValue: prevOrders ? major(prevGross / prevOrders) : 0,
          },
          [`by${bucket[0]!.toUpperCase()}${bucket.slice(1)}`]: series.map((s) => ({
            start: s.start,
            sales: major(s.sales),
            orders: s.orders,
          })),
        },
        orders: {
          paidNotYetShipped: pending?.unfulfilled ?? 0,
          checkoutsNotPaidInPeriod: pending?.unpaid ?? 0,
          topCities: cities,
          discountCodes: discounts.map((d) => ({ ...d, discount: major(d.discount) })),
        },
        customers: {
          accounts: customers?.total ?? 0,
          newAccountsInPeriod: customers?.newInPeriod ?? 0,
          repeatBuyersAllTime: repeat?.repeat ?? 0,
        },
        catalog: {
          activeProducts: products.filter((p) => p.status === 'ACTIVE').length,
          draftProducts: products.filter((p) => p.status === 'DRAFT').length,
          productsWithoutPhotos: products.filter((p) => p._count.images === 0).length,
          notSoldInPeriod: products.filter(
            (p) => p.status === 'ACTIVE' && !salesOf.get(p.id)?.units,
          ).length,
          lowStock,
          products: catalog,
        },
      };
    });
  }
}
