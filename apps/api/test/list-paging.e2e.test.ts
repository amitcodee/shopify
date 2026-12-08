import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, merchantWithStore, resetDatabase, type TestContext } from './utils.js';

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
});
