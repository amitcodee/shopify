import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { STOREFRONT_COLLECTIONS_LIMIT } from '../src/storefront/storefront-catalog.service.js';
import {
  createTestApp,
  merchantWithStore,
  resetDatabase,
  storefrontClient,
  type TestContext,
} from './utils.js';

// DB-07: lists ordered by a timestamp alone page with OFFSET, so rows sharing a timestamp could
// repeat on one page and vanish from the next. An `id` tiebreak makes the order total.
describe('Paged lists with equal timestamps', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetDatabase(ctx.owner);
  });

  afterAll(async () => {
    await ctx?.close();
  });

  it('returns every customer exactly once across pages', async () => {
    const m = await merchantWithStore(ctx);
    const createdAt = new Date('2026-01-01T00:00:00Z');
    await ctx.platform.customer.createMany({
      data: Array.from({ length: 300 }, (_, i) => ({
        storeId: m.store.id,
        email: `same-time-${i}@example.com`,
        createdAt,
      })),
    });
    const seen: string[] = [];
    for (let page = 1; page <= 34; page += 1) {
      const res = await ctx
        .http()
        .get(`/api/v1/admin/stores/${m.store.id}/customers`)
        .query({ page, pageSize: 9 })
        .set(m.auth)
        .expect(200);
      expect(res.body.total).toBe(300);
      seen.push(...(res.body.items as { email: string }[]).map((c) => c.email));
      // Customers change while the merchant pages (new row versions move physically).
      await ctx.platform.customer.updateMany({
        where: { storeId: m.store.id, email: { endsWith: `${page % 10}@example.com` } },
        data: { acceptsMarketing: page % 2 === 0 },
      });
    }
    expect(seen).toHaveLength(300);
    expect(new Set(seen).size).toBe(300);
  });

  // API-07: the public collections list is bounded, in a stable order.
  it('caps the storefront collection list', async () => {
    const m = await merchantWithStore(ctx);
    const count = STOREFRONT_COLLECTIONS_LIMIT + 1;
    await ctx.platform.collection.createMany({
      data: Array.from({ length: count }, (_, i) => ({
        storeId: m.store.id,
        title: `Range ${String(i).padStart(3, '0')}`,
        handle: `range-${i}`,
      })),
    });
    const sf = storefrontClient(ctx, `${m.store.subdomain}.localhost:3200`);
    const res = await sf('get', '/collections').expect(200);
    const titles = (res.body as { title: string }[]).map((c) => c.title);
    expect(titles.length).toBeLessThanOrEqual(STOREFRONT_COLLECTIONS_LIMIT);
    expect(titles).not.toContain(`Range ${String(count - 1).padStart(3, '0')}`);
    expect(titles[0]! < titles[1]!).toBe(true);
  });
});
