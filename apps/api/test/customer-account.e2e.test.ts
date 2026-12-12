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

  it('keeps the name and mobile when sign-up is submitted again before activating', async () => {
    const { sf } = await setup();
    const input = {
      name: 'Ravi',
      email: `ravi-${randomUUID().slice(0, 6)}@example.com`,
      password: 'ravi-password-123',
      phone: '9812345678',
    };
    // First attempt: the email is not opened. The second link is the one used (REGRESSION-06).
    await sf('post', '/customers/register').send(input).expect(201);
    const customer = await registerCustomer(ctx, sf, input);
    const me = await sf('get', '/customers/me', { customer }).expect(200);
    expect(me.body).toMatchObject({ name: 'Ravi', phone: '+91 9812345678' });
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

  it('keeps a single default when the first addresses are saved at the same time', async () => {
    const { sf, customer } = await setup();
    const address = (line1: string) => ({
      name: 'Asha Rao',
      line1,
      city: 'Pune',
      postalCode: '411001',
      country: 'IN',
      phone: '9876543210',
    });
    const saved = await Promise.all(
      ['1 MG Road', '2 FC Road', '3 JM Road'].map((line1) =>
        sf('post', '/customers/me/addresses', { customer }).send(address(line1)),
      ),
    );
    expect(saved.map((r) => r.status)).toEqual([201, 201, 201]);
    const list = await sf('get', '/customers/me/addresses', { customer }).expect(200);
    expect(list.body.filter((a: { isDefault: boolean }) => a.isDefault)).toHaveLength(1);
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

  it('lets staff see addresses and wishlist, add and edit customers with notes and tags', async () => {
    const { sf, customer, m, admin, email } = await setup();
    await sf('post', '/customers/me/addresses', { customer }).send(home).expect(201);
    const product = await ctx
      .http()
      .post(`${admin}/products`)
      .set(m.auth)
      .send({ title: 'Kurta', status: 'ACTIVE', variants: [{ price: 89900 }] })
      .expect(201);
    await sf('put', `/customers/me/wishlist/${product.body.id}`, { customer }).expect(204);

    const list = await ctx.http().get(`${admin}/customers`).set(m.auth).expect(200);
    const id = list.body.items[0].id as string;
    const detail = await ctx.http().get(`${admin}/customers/${id}`).set(m.auth).expect(200);
    expect(detail.body).toMatchObject({ note: null, tags: [] });
    expect(detail.body.addresses).toHaveLength(1);
    expect(detail.body.addresses[0]).toMatchObject({ city: 'Pune', isDefault: true });
    expect(detail.body.wishlist).toEqual([
      expect.objectContaining({ id: product.body.id, title: 'Kurta', handle: 'kurta' }),
    ]);

    // Edit: note and tags (normalised), phone normalised.
    const edited = await ctx
      .http()
      .put(`${admin}/customers/${id}`)
      .set(m.auth)
      .send({
        email,
        name: 'Asha V',
        phone: '9988776655',
        note: 'Prefers evening delivery',
        tags: 'VIP, wholesale , vip',
        acceptsMarketing: true,
      })
      .expect(200);
    expect(edited.body).toMatchObject({
      name: 'Asha V',
      phone: '+91 9988776655',
      note: 'Prefers evening delivery',
      tags: ['vip', 'wholesale'],
      acceptsMarketing: true,
    });

    // Staff add a customer by hand; emails stay unique.
    const added = await ctx
      .http()
      .post(`${admin}/customers`)
      .set(m.auth)
      .send({ email: 'Ravi@Example.com', name: 'Ravi', tags: ['wholesale'] })
      .expect(201);
    expect(added.body).toMatchObject({ email: 'ravi@example.com', hasAccount: false });
    await ctx
      .http()
      .post(`${admin}/customers`)
      .set(m.auth)
      .send({ email: 'ravi@example.com' })
      .expect(409);
    await ctx
      .http()
      .put(`${admin}/customers/${added.body.id}`)
      .set(m.auth)
      .send({ email })
      .expect(409);

    // Filter by tag, and search finds tags too.
    const vip = await ctx.http().get(`${admin}/customers?tag=vip`).set(m.auth).expect(200);
    expect(vip.body.items.map((c: { id: string }) => c.id)).toEqual([id]);
    const wholesale = await ctx
      .http()
      .get(`${admin}/customers?q=wholesale`)
      .set(m.auth)
      .expect(200);
    expect(wholesale.body.total).toBe(2);

    // A segment on a tag.
    const preview = await ctx
      .http()
      .post(`${admin}/segments/preview`)
      .set(m.auth)
      .send({ conditions: [{ field: 'tag', value: 'VIP' }] })
      .expect(200);
    expect(preview.body.customerCount).toBe(1);
  });

  it('redacts the mobile number, addresses, wishlist, note and tags', async () => {
    const { sf, customer, m, admin, email } = await setup();
    await sf('post', '/customers/me/addresses', { customer }).send(home).expect(201);
    const product = await ctx
      .http()
      .post(`${admin}/products`)
      .set(m.auth)
      .send({ title: 'Kurta', status: 'ACTIVE', variants: [{ price: 89900 }] })
      .expect(201);
    await sf('put', `/customers/me/wishlist/${product.body.id}`, { customer }).expect(204);
    const id = (await ctx.http().get(`${admin}/customers`).set(m.auth).expect(200)).body.items[0]
      .id as string;
    await ctx
      .http()
      .put(`${admin}/customers/${id}`)
      .set(m.auth)
      .send({ email, note: 'Call first', tags: 'vip' })
      .expect(200);

    const exported = await ctx
      .http()
      .get(`${admin}/customers/${id}/export`)
      .set(m.auth)
      .expect(200);
    expect(exported.body.customer.addresses).toHaveLength(1);
    expect(exported.body.customer.wishlist).toHaveLength(1);

    await ctx.http().post(`${admin}/customers/${id}/redact`).set(m.auth).expect(204);
    const after = await ctx.http().get(`${admin}/customers/${id}`).set(m.auth).expect(200);
    expect(after.body).toMatchObject({
      phone: null,
      note: null,
      tags: [],
      addresses: [],
      wishlist: [],
    });
    await ctx
      .http()
      .put(`${admin}/customers/${id}`)
      .set(m.auth)
      .send({ email: 'new@example.com' })
      .expect(409);
  });
});
