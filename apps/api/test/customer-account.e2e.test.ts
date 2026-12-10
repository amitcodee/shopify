import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createTestApp,
  merchantWithStore,
  registerCustomer,
  resetDatabase,
  storefrontClient,
  type TestContext,
} from './utils.js';

const home = {
  label: 'Home',
  name: 'Asha Verma',
  phone: '98765 43210',
  line1: '12 MG Road',
  city: 'Pune',
  region: 'Maharashtra',
  postalCode: '411001',
  country: 'IN',
};

describe('Customer account (profile, addresses, wishlist)', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetDatabase(ctx.owner);
  });

  afterAll(async () => {
    await ctx?.close();
  });

  async function setup() {
    const m = await merchantWithStore(ctx);
    const admin = `/api/v1/admin/stores/${m.store.id}`;
    const sf = storefrontClient(ctx, `${m.store.subdomain}.localhost:3200`);
    const email = `asha-${randomUUID().slice(0, 6)}@example.com`;
    const customer = await registerCustomer(ctx, sf, {
      name: 'Asha',
      email,
      password: 'asha-password-123',
      phone: '+91 91234-56789',
    });
    return { m, admin, sf, email, customer };
  }

  it('needs a valid mobile number to sign up and keeps it on the account', async () => {
    const { sf, customer, m, admin } = await setup();
    await sf('post', '/customers/register')
      .send({ name: 'No Phone', email: 'nophone@example.com', password: 'a-password-123' })
      .expect(400);
    await sf('post', '/customers/register')
      .send({ name: 'Bad', email: 'bad@example.com', password: 'a-password-123', phone: '12345' })
      .expect(400);

    const me = await sf('get', '/customers/me', { customer }).expect(200);
    expect(me.body).toMatchObject({
      phone: '+91 9123456789',
      addressCount: 0,
      wishlistCount: 0,
    });
    // The merchant sees the number too.
    const list = await ctx.http().get(`${admin}/customers`).set(m.auth).expect(200);
    expect(list.body.items[0].phone).toBe('+91 9123456789');
  });

  it('updates the profile and changes the password, signing out other devices', async () => {
    const { sf, customer, email } = await setup();
    await sf('put', '/customers/me', { customer })
      .send({ name: 'Asha Verma', phone: '09988776655', acceptsMarketing: true })
      .expect(204);
    const me = await sf('get', '/customers/me', { customer }).expect(200);
    expect(me.body).toMatchObject({
      name: 'Asha Verma',
      phone: '+91 9988776655',
      acceptsMarketing: true,
    });

    const other = (
      await sf('post', '/customers/login')
        .send({ email, password: 'asha-password-123' })
        .expect(200)
    ).body.token as string;
    await sf('post', '/customers/me/password', { customer })
      .send({ currentPassword: 'wrong-password', newPassword: 'new-password-456' })
      .expect(400);
    await sf('post', '/customers/me/password', { customer })
      .send({ currentPassword: 'asha-password-123', newPassword: 'new-password-456' })
      .expect(204);
    await sf('get', '/customers/me', { customer }).expect(200);
    await sf('get', '/customers/me', { customer: other }).expect(401);
    await sf('post', '/customers/login').send({ email, password: 'new-password-456' }).expect(200);

    await sf('post', '/customers/me/logout-everywhere', { customer }).expect(204);
    await sf('get', '/customers/me', { customer }).expect(401);
  });

  it('keeps an address book with one default address', async () => {
    const { sf, customer } = await setup();
    const first = await sf('post', '/customers/me/addresses', { customer }).send(home).expect(201);
    expect(first.body).toMatchObject({ isDefault: true, phone: '+91 9876543210', label: 'Home' });
    const work = await sf('post', '/customers/me/addresses', { customer })
      .send({ ...home, label: 'Work', line1: '4 Tech Park' })
      .expect(201);
    expect(work.body.isDefault).toBe(false);

    await sf('post', `/customers/me/addresses/${work.body.id}/default`, { customer }).expect(204);
    let list = (await sf('get', '/customers/me/addresses', { customer }).expect(200)).body;
    expect(list.map((a: { label: string; isDefault: boolean }) => [a.label, a.isDefault])).toEqual([
      ['Work', true],
      ['Home', false],
    ]);

    await sf('put', `/customers/me/addresses/${first.body.id}`, { customer })
      .send({ ...home, city: 'Mumbai' })
      .expect(200);
    await sf('delete', `/customers/me/addresses/${work.body.id}`, { customer }).expect(204);
    list = (await sf('get', '/customers/me/addresses', { customer }).expect(200)).body;
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ city: 'Mumbai', isDefault: true });

    // Another shopper cannot touch it.
    const stranger = await registerCustomer(ctx, sf, {
      name: 'Eve',
      email: `eve-${randomUUID().slice(0, 6)}@example.com`,
      password: 'eve-password-123',
    });
    await sf('delete', `/customers/me/addresses/${first.body.id}`, { customer: stranger }).expect(
      404,
    );
    await sf('get', '/customers/me/addresses').expect(401);
  });

  it('saves live products to the wishlist', async () => {
    const { sf, customer, m, admin } = await setup();
    const product = await ctx
      .http()
      .post(`${admin}/products`)
      .set(m.auth)
      .send({
        title: 'Kurta',
        status: 'ACTIVE',
        variants: [{ price: 89900, inventoryQuantity: 4 }],
      })
      .expect(201);
    const draft = await ctx
      .http()
      .post(`${admin}/products`)
      .set(m.auth)
      .send({ title: 'Hidden', status: 'DRAFT', variants: [{ price: 100 }] })
      .expect(201);

    await sf('put', `/customers/me/wishlist/${product.body.id}`, { customer }).expect(204);
    await sf('put', `/customers/me/wishlist/${product.body.id}`, { customer }).expect(204);
    await sf('put', `/customers/me/wishlist/${draft.body.id}`, { customer }).expect(404);
    await sf('put', `/customers/me/wishlist/${product.body.id}`).expect(401);

    expect((await sf('get', '/customers/me/wishlist/ids', { customer }).expect(200)).body).toEqual([
      product.body.id,
    ]);
    expect((await sf('get', '/customers/me/wishlist/ids').expect(200)).body).toEqual([]);
    const list = await sf('get', '/customers/me/wishlist', { customer }).expect(200);
    expect(list.body.productIds).toEqual([product.body.id]);
    expect(list.body.items).toHaveLength(1);
    expect(list.body.items[0]).toMatchObject({ title: 'Kurta', minPrice: 89900 });
    expect((await sf('get', '/customers/me', { customer }).expect(200)).body.wishlistCount).toBe(1);

    await sf('delete', `/customers/me/wishlist/${product.body.id}`, { customer }).expect(204);
    expect(
      (await sf('get', '/customers/me/wishlist', { customer }).expect(200)).body.productIds,
    ).toEqual([]);
  });
});
