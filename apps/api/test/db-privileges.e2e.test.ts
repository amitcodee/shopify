import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, type TestContext } from './utils.js';

// DB-06: the application roles cannot read or rewrite Prisma's migration history.
describe('Database role privileges', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestApp();
  });

  afterAll(async () => {
    await ctx?.close();
  });

  it('gives the app roles no access to _prisma_migrations', async () => {
    const rows = await ctx.owner.$queryRaw<{ role: string; any: boolean }[]>`
      SELECT r AS role,
        has_table_privilege(r, '_prisma_migrations', 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE') AS any
      FROM unnest(ARRAY['shop_app', 'shop_platform']) AS r`;
    expect(rows).toEqual([
      { role: 'shop_app', any: false },
      { role: 'shop_platform', any: false },
    ]);
  });
});
