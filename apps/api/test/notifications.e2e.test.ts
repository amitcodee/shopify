import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createTestApp,
  merchantWithStore,
  registerCustomer,
  resetDatabase,
  signup,
  storefrontClient,
  type TestContext,
} from './utils.js';

describe('Admin notifications', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetDatabase(ctx.owner);
  });

  afterAll(async () => {
    await ctx?.close();
  });

  it('counts customers new since the list was last opened, per store', async () => {
    const m = await merchantWithStore(ctx);
    const other = await merchantWithStore(ctx);
    const admin = `/api/v1/admin/stores/${m.store.id}/notifications`;
    const sf = storefrontClient(ctx, `${m.store.subdomain}.localhost:3200`);

    const empty = await ctx.http().get(admin).set(m.auth).expect(200);
    expect(empty.body).toEqual({ counts: { orders: 0, customers: 0 }, recent: [] });

    await registerCustomer(ctx, sf, {
      name: 'Asha Verma',
      email: 'asha@example.com',
      password: 'customer-password-1',
    });
    const fresh = await ctx.http().get(admin).set(m.auth).expect(200);
    expect(fresh.body.counts).toEqual({ orders: 0, customers: 1 });
    expect(fresh.body.recent[0]).toMatchObject({
      kind: 'customer',
      title: 'New customer: Asha Verma',
      detail: 'asha@example.com',
    });

    // Opened the list after that: nothing new any more, but it still shows in the recent list.
    const seen = new Date(Date.now() + 1000).toISOString();
    const after = await ctx.http().get(admin).query({ customers: seen }).set(m.auth).expect(200);
    expect(after.body.counts.customers).toBe(0);
    expect(after.body.recent).toHaveLength(1);

    // Another store sees none of it, and cannot read this store's notifications.
    const theirs = await ctx
      .http()
      .get(`/api/v1/admin/stores/${other.store.id}/notifications`)
      .set(other.auth)
      .expect(200);
    expect(theirs.body.counts.customers).toBe(0);
    await ctx.http().get(admin).set(other.auth).expect(404);

    await ctx.http().get(admin).query({ orders: 'yesterday' }).set(m.auth).expect(400);
  });

  it('shows new customers and stores across the platform to platform staff', async () => {
    const m = await merchantWithStore(ctx);
    await ctx.http().get('/api/v1/platform/notifications').set(m.auth).expect(403);

    const staff = await signup(ctx);
    await ctx.platform.user.update({
      where: { id: staff.user.id },
      data: { platformRole: 'SUPER_ADMIN' },
    });
    const auth = { Authorization: `Bearer ${staff.token}` };
    const sf = storefrontClient(ctx, `${m.store.subdomain}.localhost:3200`);
    await registerCustomer(ctx, sf, {
      name: 'Ravi Kumar',
      email: 'ravi@example.com',
      password: 'customer-password-2',
    });

    const all = await ctx.http().get('/api/v1/platform/notifications').set(auth).expect(200);
    expect(all.body.counts.customers).toBeGreaterThanOrEqual(2);
    expect(all.body.counts.stores).toBeGreaterThanOrEqual(3);
    expect(all.body.recent).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: 'customer',
          title: 'New customer: Ravi Kumar',
          storeId: m.store.id,
        }),
        expect.objectContaining({ kind: 'store', id: m.store.id }),
      ]),
    );

    const later = new Date(Date.now() + 1000).toISOString();
    const seen = await ctx
      .http()
      .get('/api/v1/platform/notifications')
      .query({ customers: later, stores: later })
      .set(auth)
      .expect(200);
    expect(seen.body.counts).toMatchObject({ customers: 0, stores: 0 });
  });
});
