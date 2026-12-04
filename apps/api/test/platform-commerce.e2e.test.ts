import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createTestApp,
  merchantWithStore,
  payMock,
  resetDatabase,
  signup,
  storefrontClient,
  type TestContext,
} from './utils.js';

describe('Platform-wide products, orders and customers', () => {
  let ctx: TestContext;
  let admin: { Authorization: string };
  let support: { Authorization: string };
  let a: Awaited<ReturnType<typeof merchantWithStore>>;
  let b: Awaited<ReturnType<typeof merchantWithStore>>;
  let paidOrderId: string;
  const buyer = `buyer-${randomUUID().slice(0, 8)}@example.com`;

  async function product(m: typeof a, title: string, sku: string, price: number) {
    const res = await ctx
      .http()
      .post(`/api/v1/admin/stores/${m.store.id}/products`)
      .set(m.auth)
      .send({
        title,
        status: 'ACTIVE',
        productType: 'Apparel',
        variants: [{ price, sku, trackInventory: true, inventoryQuantity: 7 }],
      });
    expect(res.status, JSON.stringify(res.body)).toBe(201);
    return res.body as { id: string; variants: { id: string }[] };
  }

  async function checkout(m: typeof a, variantId: string) {
    const sf = storefrontClient(ctx, `${m.store.subdomain}.localhost`);
    const cart = (await sf('post', '/cart').expect(201)).body.token as string;
    await sf('post', '/cart/lines', { cart }).send({ variantId, quantity: 2 }).expect(201);
    const res = await sf('post', '/checkout', { cart }).send({
      email: buyer,
      idempotencyKey: randomUUID(),
      shippingAddress: { name: 'Buyer', line1: '1', city: 'C', postalCode: '1', country: 'US' },
    });
    expect(res.status, JSON.stringify(res.body)).toBe(201);
    return { sf, body: res.body as { orderId?: string; paymentUrl: string } };
  }

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetDatabase(ctx.owner);
    const superAdmin = await signup(ctx);
    await ctx.platform.user.update({
      where: { id: superAdmin.user.id },
      data: { platformRole: 'SUPER_ADMIN' },
    });
    admin = { Authorization: `Bearer ${superAdmin.token}` };
    const supportUser = await signup(ctx);
    await ctx.platform.user.update({
      where: { id: supportUser.user.id },
      data: { platformRole: 'SUPPORT' },
    });
    support = { Authorization: `Bearer ${supportUser.token}` };

    a = await merchantWithStore(ctx);
    b = await merchantWithStore(ctx);
    const tee = await product(a, 'Alpha Tee', 'ALPHA-TEE-1', 1500);
    await product(b, 'Beta Mug', 'BETA-MUG-1', 900);

    const paid = await checkout(a, tee.variants[0]!.id);
    await payMock(paid.sf, paid.body.paymentUrl);
    await checkout(a, tee.variants[0]!.id); // left unpaid
    const order = await ctx.platform.order.findFirstOrThrow({
      where: { storeId: a.store.id, financialStatus: 'PAID' },
    });
    paidOrderId = order.id;
  });

  afterAll(async () => {
    await ctx?.close();
  });

  it('lists products from every store, with store, SKU, price and stock', async () => {
    const all = await ctx.http().get('/api/v1/platform/products').set(admin).expect(200);
    const titles = all.body.items.map((p: { title: string }) => p.title);
    expect(titles).toEqual(expect.arrayContaining(['Alpha Tee', 'Beta Mug']));
    const alpha = all.body.items.find((p: { title: string }) => p.title === 'Alpha Tee');
    expect(alpha).toMatchObject({
      store: { id: a.store.id },
      sku: 'ALPHA-TEE-1',
      priceMin: 1500,
      priceMax: 1500,
      productType: 'Apparel',
      status: 'ACTIVE',
    });
    expect(all.body.productTypes).toContain('Apparel');

    const onlyB = await ctx
      .http()
      .get('/api/v1/platform/products')
      .query({ storeId: b.store.id })
      .set(admin)
      .expect(200);
    expect(onlyB.body.items.map((p: { title: string }) => p.title)).toEqual(['Beta Mug']);

    const bySku = await ctx
      .http()
      .get('/api/v1/platform/products')
      .query({ q: 'alpha-tee' })
      .set(admin)
      .expect(200);
    expect(bySku.body.total).toBe(1);
    expect(bySku.body.items[0].title).toBe('Alpha Tee');
  });

  it('lists paid orders across stores, hides unpaid checkouts unless asked, and shows details', async () => {
    const list = await ctx
      .http()
      .get('/api/v1/platform/orders')
      .query({ storeId: a.store.id })
      .set(admin)
      .expect(200);
    expect(list.body.total).toBe(1);
    expect(list.body.items[0]).toMatchObject({
      id: paidOrderId,
      email: buyer,
      financialStatus: 'PAID',
      itemCount: 2,
      total: expect.any(Number),
      test: true,
      store: { id: a.store.id },
    });

    const pending = await ctx
      .http()
      .get('/api/v1/platform/orders')
      .query({ storeId: a.store.id, status: 'PENDING_PAYMENT' })
      .set(admin)
      .expect(200);
    expect(pending.body.total).toBe(1);

    const byNumber = await ctx
      .http()
      .get('/api/v1/platform/orders')
      .query({ storeId: a.store.id, q: `#${list.body.items[0].number}` })
      .set(admin)
      .expect(200);
    expect(byNumber.body.items[0].id).toBe(paidOrderId);

    const detail = await ctx
      .http()
      .get(`/api/v1/platform/orders/${paidOrderId}`)
      .set(support)
      .expect(200);
    expect(detail.body.lines).toEqual([
      expect.objectContaining({ title: 'Alpha Tee', sku: 'ALPHA-TEE-1', quantity: 2 }),
    ]);
    expect(detail.body.payments[0]).toMatchObject({ status: 'SUCCEEDED' });
    expect(detail.body.events.length).toBeGreaterThan(0);

    await ctx.http().get(`/api/v1/platform/orders/${randomUUID()}`).set(admin).expect(404);
  });

  it('lists customers per store with their paid order count and spend after refunds', async () => {
    const order = await ctx.platform.order.findUniqueOrThrow({ where: { id: paidOrderId } });
    await ctx
      .http()
      .post(`/api/v1/admin/stores/${a.store.id}/orders/${paidOrderId}/refunds`)
      .set(a.auth)
      .send({ amount: 1000, reason: 'Damaged' })
      .expect(201);
    const res = await ctx
      .http()
      .get('/api/v1/platform/customers')
      .query({ q: buyer })
      .set(admin)
      .expect(200);
    expect(res.body.total).toBe(1);
    expect(res.body.items[0]).toMatchObject({
      email: buyer,
      store: { id: a.store.id },
      orders: 1,
      state: 'guest',
    });
    expect(res.body.items[0].totalSpent).toBe(order.total - 1000);

    const inB = await ctx
      .http()
      .get('/api/v1/platform/customers')
      .query({ storeId: b.store.id })
      .set(admin)
      .expect(200);
    expect(inB.body.total).toBe(0);
  });

  it('is closed to merchants, even for their own store', async () => {
    for (const path of ['products', 'orders', 'customers', `orders/${paidOrderId}`]) {
      await ctx
        .http()
        .get(`/api/v1/platform/${path}`)
        .query(path.startsWith('orders/') ? {} : { storeId: a.store.id })
        .set(a.auth)
        .expect(403);
    }
  });
});
