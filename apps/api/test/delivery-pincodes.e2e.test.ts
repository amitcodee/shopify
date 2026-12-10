import { randomUUID } from 'node:crypto';
import { stateForPincode } from '@repo/contracts';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createStore,
  createTestApp,
  resetDatabase,
  signup,
  storefrontClient,
  type TestContext,
} from './utils.js';

describe('Delivery estimate and PIN code rules', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetDatabase(ctx.owner);
  });

  afterAll(async () => {
    await ctx?.close();
  });

  async function store() {
    const session = await signup(ctx);
    const created = await createStore(ctx, session.token, { currency: 'INR', payments: false });
    const auth = { Authorization: `Bearer ${session.token}` };
    const admin = `/api/v1/admin/stores/${created.id}`;
    await ctx
      .http()
      .put(`${admin}/store-gateways/cod`)
      .set(auth)
      .send({ enabled: true, maxAmount: null, requireConfirmation: false })
      .expect(204);
    const product = await ctx
      .http()
      .post(`${admin}/products`)
      .set(auth)
      .send({
        title: 'Lamp',
        status: 'ACTIVE',
        variants: [{ price: 50000, inventoryQuantity: 50, sku: 'LAMP' }],
      })
      .expect(201);
    const sf = storefrontClient(ctx, `${created.subdomain}.localhost:3200`);
    const variantId = product.body.variants[0].id as string;
    const order = async (postalCode: string, paymentMethod: 'cod' | 'online') => {
      const cart = (await sf('post', '/cart').expect(201)).body.token as string;
      await sf('post', '/cart/lines', { cart }).send({ variantId, quantity: 1 }).expect(201);
      return sf('post', '/checkout', { cart }).send({
        idempotencyKey: randomUUID(),
        email: 'asha@example.com',
        paymentMethod,
        shippingAddress: {
          name: 'Asha Rao',
          line1: '1 MG Road',
          city: 'Pune',
          postalCode,
          country: 'IN',
          phone: `98${String(Math.floor(Math.random() * 1e8)).padStart(8, '0')}`,
        },
      });
    };
    return { auth, admin, sf, order };
  }

  it('saves the rules and checks a PIN code for shoppers', async () => {
    const { auth, admin, sf } = await store();
    // Defaults: deliver everywhere, no estimate.
    expect((await ctx.http().get(`${admin}/delivery-settings`).set(auth).expect(200)).body).toEqual(
      {
        minDays: null,
        maxDays: null,
        pincodeMode: 'ALL',
        pincodes: [],
        codBlockedPincodes: [],
      },
    );
    let check = await sf('get', '/delivery/411001').expect(200);
    expect(check.body).toEqual({
      pincode: '411001',
      delivers: true,
      cashOnDelivery: true,
      state: 'Maharashtra',
      estimate: null,
    });

    // Validation: both days or neither, min ≤ max, a list when restricting, real PINs.
    const save = (body: object) =>
      ctx.http().put(`${admin}/delivery-settings`).set(auth).send(body);
    const base = {
      minDays: 2,
      maxDays: 5,
      pincodeMode: 'ONLY',
      pincodes: '411, 400 001\n560001',
      codBlockedPincodes: '4110',
    };
    await save({ ...base, maxDays: null }).expect(400);
    await save({ ...base, minDays: 6 }).expect(400);
    await save({ ...base, pincodes: '' }).expect(400);
    await save({ ...base, pincodes: '41' }).expect(400);
    const saved = await save(base).expect(200);
    expect(saved.body).toMatchObject({ pincodes: ['411', '400001', '560001'] });

    check = await sf('get', '/delivery/411 045').expect(200);
    expect(check.body).toMatchObject({
      delivers: true,
      cashOnDelivery: false,
      estimate: { minDays: 2, maxDays: 5 },
    });
    check = await sf('get', '/delivery/560001').expect(200);
    expect(check.body).toMatchObject({ delivers: true, cashOnDelivery: true, state: 'Karnataka' });
    check = await sf('get', '/delivery/110001').expect(200);
    expect(check.body).toMatchObject({ delivers: false, cashOnDelivery: false, estimate: null });
    await sf('get', '/delivery/12345').expect(400);
  });

  it('enforces the rules at checkout', async () => {
    const { auth, admin, sf, order } = await store();
    await ctx
      .http()
      .put(`${admin}/delivery-settings`)
      .set(auth)
      .send({
        minDays: null,
        maxDays: null,
        pincodeMode: 'EXCEPT',
        pincodes: '110',
        codBlockedPincodes: '400001',
      })
      .expect(200);

    const blocked = await order('110001', 'cod');
    expect(blocked.status).toBe(400);
    expect(blocked.body.detail ?? blocked.body.title).toMatch(/do not deliver to this PIN/);

    const noCod = await order('400001', 'cod');
    expect(noCod.status).toBe(400);
    expect(noCod.body.detail ?? noCod.body.title).toMatch(/not available for this PIN/);

    expect((await order('411001', 'cod')).status).toBe(201);

    // The preview hides cash on delivery for a blocked PIN.
    const cart = (await sf('post', '/cart').expect(201)).body.token as string;
    const preview = (postalCode: string) =>
      sf('post', '/checkout/preview', { cart }).send({ country: 'IN', postalCode });
    expect((await preview('400001')).body.cashOnDelivery).toBe(false);
  });

  it('guesses the state from a PIN code', () => {
    expect(stateForPincode('110001')).toBe('Delhi');
    expect(stateForPincode('560 001')).toBe('Karnataka');
    expect(stateForPincode('500032')).toBe('Telangana');
    expect(stateForPincode('834001')).toBe('Jharkhand');
    expect(stateForPincode('012345')).toBeNull();
  });
});
