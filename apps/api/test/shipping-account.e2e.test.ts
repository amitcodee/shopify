/* eslint-disable @typescript-eslint/require-await -- the in-memory Shiprocket has nothing to await */
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  SHIPROCKET_CLIENT,
  type ShippingClient,
  ShippingError,
  type ShiprocketOrder,
} from '../src/shipping/shiprocket-client.js';
import { ShippingAccountsService } from '../src/shipping/shipping-accounts.service.js';
import {
  createStore,
  createTestApp,
  resetDatabase,
  signup,
  storefrontClient,
  type TestContext,
} from './utils.js';

const API_USER = { email: 'api-user@shop.example', password: 'sr-api-user-password' };

/** Stands in for Shiprocket: one API user, pickup addresses and the orders it was sent. */
class FakeShiprocket implements ShippingClient {
  logins = 0;
  orders: ShiprocketOrder[] = [];
  pickups = [
    { name: 'Warehouse', primary: false },
    { name: 'Primary', primary: true },
  ];
  /** The token the account is using; changing it makes the stored one stale. */
  validToken = 'token-1';
  failWith: ShippingError | null = null;

  reset() {
    this.logins = 0;
    this.orders = [];
    this.validToken = 'token-1';
    this.failWith = null;
    this.pickups = [
      { name: 'Warehouse', primary: false },
      { name: 'Primary', primary: true },
    ];
  }

  async login(email: string, password: string) {
    if (email !== API_USER.email || password !== API_USER.password) {
      throw new ShippingError('auth', 'Invalid email and password combination');
    }
    this.logins += 1;
    return this.validToken;
  }

  private check(token: string) {
    if (token !== this.validToken) throw new ShippingError('auth', 'Token has expired');
  }

  async pickupLocations(token: string) {
    this.check(token);
    return this.pickups;
  }

  async createOrder(token: string, order: ShiprocketOrder) {
    this.check(token);
    if (this.failWith) throw this.failWith;
    // Shiprocket returns the existing order when the same order_id comes again.
    const at = this.orders.findIndex((o) => o.order_id === order.order_id);
    if (at >= 0) return { orderId: String(16161616 + at), shipmentId: String(15151515 + at) };
    this.orders.push(order);
    const n = this.orders.length - 1;
    return { orderId: String(16161616 + n), shipmentId: String(15151515 + n) };
  }
}

describe('Shipping account (Shiprocket)', () => {
  let ctx: TestContext;
  const shiprocket = new FakeShiprocket();

  beforeAll(async () => {
    ctx = await createTestApp({
      overrides: [{ provide: SHIPROCKET_CLIENT, useValue: shiprocket }],
    });
    await resetDatabase(ctx.owner);
  });

  beforeEach(() => shiprocket.reset());

  afterAll(async () => {
    await ctx?.close();
  });

  /** Runs the sending job until nothing is due. */
  async function drain(): Promise<void> {
    const service = ctx.app.get(ShippingAccountsService);
    for (let i = 0; i < 10; i++) {
      await ctx.platform.shippingPush.updateMany({
        where: { status: 'PENDING' },
        data: { nextAttemptAt: new Date(Date.now() - 1000) },
      });
      if ((await service.deliverDue()) === 0) return;
      if (shiprocket.failWith) return;
    }
  }

  async function store(connect = true) {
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
        title: 'Lamp <b>Deluxe</b>',
        status: 'ACTIVE',
        variants: [{ price: 50000, inventoryQuantity: 50, sku: 'LAMP 01', weightGrams: 750 }],
      })
      .expect(201);
    const variantId = product.body.variants[0].id as string;
    const sf = storefrontClient(ctx, `${created.subdomain}.localhost:3200`);

    async function placeOrder(address: Record<string, unknown> = {}) {
      const cart = (await sf('post', '/cart').expect(201)).body.token as string;
      await sf('post', '/cart/lines', { cart }).send({ variantId, quantity: 2 }).expect(201);
      const placed = await sf('post', '/checkout', { cart })
        .send({
          idempotencyKey: randomUUID(),
          email: 'asha@example.com',
          paymentMethod: 'cod',
          shippingAddress: {
            name: 'Asha Rao Kulkarni',
            line1: '1 MG Road',
            line2: 'Near City Mall',
            city: 'Pune',
            region: 'MH',
            postalCode: '411001',
            country: 'IN',
            phone: '+91 98123 45678',
            ...address,
          },
        })
        .expect(201);
      return ctx.platform.order.findFirstOrThrow({
        where: { storeId: created.id, number: placed.body.orderNumber },
      });
    }

    if (connect) {
      await ctx.http().put(`${admin}/shipping-account`).set(auth).send(API_USER).expect(200);
    }
    const pushOf = (orderId: string) => ctx.platform.shippingPush.findFirst({ where: { orderId } });
    return { store: created, auth, admin, placeOrder, pushOf };
  }

  it('connects an API user only when Shiprocket accepts it, and never gives the password back', async () => {
    const { store: s, auth, admin } = await store(false);
    const empty = await ctx.http().get(`${admin}/shipping-account`).set(auth).expect(200);
    expect(empty.body).toEqual({ account: null, pushes: [] });

    const wrong = await ctx
      .http()
      .put(`${admin}/shipping-account`)
      .set(auth)
      .send({ email: API_USER.email, password: 'nope' })
      .expect(400);
    expect(wrong.body.detail).toMatch(/did not accept/);
    expect(await ctx.platform.shippingAccount.count({ where: { storeId: s.id } })).toBe(0);

    const ok = await ctx.http().put(`${admin}/shipping-account`).set(auth).send(API_USER);
    expect(ok.status, JSON.stringify(ok.body)).toBe(200);
    // The primary pickup address is chosen to start with.
    expect(ok.body.account).toMatchObject({
      provider: 'shiprocket',
      accountHint: 'ap\u2022\u2022\u2022@shop.example',
      pickupLocation: 'Primary',
      pickupLocations: ['Warehouse', 'Primary'],
      autoPush: true,
      problem: null,
    });
    expect(JSON.stringify(ok.body)).not.toContain(API_USER.password);
    const row = await ctx.platform.shippingAccount.findFirstOrThrow({ where: { storeId: s.id } });
    expect(row.credentialsEnc).not.toContain(API_USER.password);
    expect(row.credentialsEnc).not.toContain(API_USER.email);
    expect(row.tokenEnc).not.toContain('token-1');

    const saved = await ctx
      .http()
      .put(`${admin}/shipping-account/settings`)
      .set(auth)
      .send({
        pickupLocation: 'Warehouse',
        autoPush: true,
        defaultWeightGrams: 400,
        lengthCm: 20,
        breadthCm: 15,
        heightCm: 8,
      })
      .expect(200);
    expect(saved.body.account).toMatchObject({ pickupLocation: 'Warehouse', lengthCm: 20 });

    // Another store's staff cannot see or change it.
    const other = await store(false);
    await ctx.http().get(`${admin}/shipping-account`).set(other.auth).expect(404);
    await ctx.http().delete(`${admin}/shipping-account`).set(other.auth).expect(404);
  });

  it('sends a confirmed order to Shiprocket on its own, in the shape Shiprocket asks for', async () => {
    const { auth, admin, placeOrder, pushOf } = await store();
    const order = await placeOrder();
    expect(await pushOf(order.id)).toMatchObject({ status: 'PENDING', manual: false });
    await drain();

    expect(shiprocket.orders).toHaveLength(1);
    const sent = shiprocket.orders[0]!;
    expect(sent).toMatchObject({
      // The store's order number: the tracking webhook later names the order by it.
      order_id: String(order.number),
      pickup_location: 'Primary',
      billing_customer_name: 'Asha',
      billing_last_name: 'Rao Kulkarni',
      billing_address: '1 MG Road',
      billing_address_2: 'Near City Mall',
      billing_city: 'Pune',
      billing_pincode: '411001',
      billing_state: 'Maharashtra',
      billing_country: 'India',
      billing_email: 'asha@example.com',
      billing_phone: '9812345678',
      shipping_is_billing: true,
      payment_method: 'COD',
      length: 15,
      breadth: 10,
      height: 10,
      // Two lamps of 750 g.
      weight: 1.5,
    });
    expect(sent.order_date).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
    expect(sent.order_items).toHaveLength(1);
    expect(sent.order_items[0]).toMatchObject({ sku: 'LAMP-01', units: 2, selling_price: 500 });
    // Shiprocket takes no HTML in names.
    expect(sent.order_items[0]!.name).toMatch(/^Lamp/);
    expect(sent.order_items[0]!.name).not.toMatch(/[<>]/);
    // The courier collects the order total.
    expect(sent.sub_total + (sent.shipping_charges ?? 0)).toBe(order.total / 100);

    expect(await pushOf(order.id)).toMatchObject({
      status: 'SENT',
      externalOrderId: '16161616',
      externalShipmentId: '15151515',
    });
    const info = await ctx
      .http()
      .get(`${admin}/shipping-account/orders/${order.id}`)
      .set(auth)
      .expect(200);
    expect(info.body).toMatchObject({ ready: true, canSend: false, push: { status: 'SENT' } });
    // Sent once: asking again is refused, and the job has nothing left.
    await ctx.http().post(`${admin}/shipping-account/orders/${order.id}`).set(auth).expect(409);
    await drain();
    expect(shiprocket.orders).toHaveLength(1);
    const timeline = await ctx.platform.orderEvent.findMany({ where: { orderId: order.id } });
    expect(timeline.map((e) => e.type)).toContain('shipping_sent');
    const status = await ctx.http().get(`${admin}/shipping-account`).set(auth).expect(200);
    expect(status.body.pushes).toMatchObject([{ orderNumber: order.number, status: 'SENT' }]);
  });

  it('signs in again when the token is stale, retries while Shiprocket is down, and stops on a refusal', async () => {
    const { auth, admin, placeOrder, pushOf } = await store();
    expect(shiprocket.logins).toBe(1);

    // Shiprocket dropped the session: the saved login is used again without the merchant.
    shiprocket.validToken = 'token-2';
    const first = await placeOrder();
    await drain();
    expect(shiprocket.logins).toBe(2);
    expect(await pushOf(first.id)).toMatchObject({ status: 'SENT' });

    shiprocket.failWith = new ShippingError('unavailable', 'Shiprocket is busy (HTTP 503).');
    const second = await placeOrder();
    await drain();
    expect(await pushOf(second.id)).toMatchObject({ status: 'PENDING', attempts: 1 });
    shiprocket.failWith = null;
    await drain();
    expect(await pushOf(second.id)).toMatchObject({ status: 'SENT', attempts: 2 });

    shiprocket.failWith = new ShippingError('invalid', 'Wrong Pickup location entered.');
    const third = await placeOrder();
    await drain();
    expect(await pushOf(third.id)).toMatchObject({
      status: 'FAILED',
      lastError: 'Wrong Pickup location entered.',
    });
    // The merchant fixes it and sends again from the order page.
    shiprocket.failWith = null;
    const again = await ctx
      .http()
      .post(`${admin}/shipping-account/orders/${third.id}`)
      .set(auth)
      .expect(200);
    expect(again.body).toMatchObject({ push: { status: 'PENDING', manual: true } });
    await drain();
    expect(await pushOf(third.id)).toMatchObject({ status: 'SENT' });
  });

  it('says why an order cannot be sent, and tells the merchant when the login stops working', async () => {
    const { store: s, auth, admin, placeOrder, pushOf } = await store();
    const abroad = await placeOrder({ country: 'AE', region: 'Dubai', postalCode: '00000' });
    await drain();
    expect(await pushOf(abroad.id)).toMatchObject({
      status: 'FAILED',
      lastError: expect.stringMatching(/within India/),
    });
    expect(shiprocket.orders).toHaveLength(0);

    // The API user's password was changed at Shiprocket.
    const row = await ctx.platform.shippingAccount.findFirstOrThrow({ where: { storeId: s.id } });
    await ctx.platform.shippingAccount.update({
      where: { id: row.id },
      data: { tokenExpiresAt: new Date(0) },
    });
    const real = API_USER.password;
    API_USER.password = 'changed-at-shiprocket';
    const order = await placeOrder();
    await drain();
    API_USER.password = real;
    expect(await pushOf(order.id)).toMatchObject({ status: 'FAILED' });
    const status = await ctx.http().get(`${admin}/shipping-account`).set(auth).expect(200);
    expect(status.body.account.problem).toMatch(/no longer accepts/);

    // Connecting again clears the problem and the order can be sent by hand.
    await ctx.http().put(`${admin}/shipping-account`).set(auth).send(API_USER).expect(200);
    await ctx.http().post(`${admin}/shipping-account/orders/${order.id}`).set(auth).expect(200);
    await drain();
    expect(await pushOf(order.id)).toMatchObject({ status: 'SENT' });
  });

  it('waits for the merchant when automatic sending is off, and forgets the login on disconnect', async () => {
    const { store: s, auth, admin, placeOrder, pushOf } = await store();
    await ctx
      .http()
      .put(`${admin}/shipping-account/settings`)
      .set(auth)
      .send({
        pickupLocation: 'Primary',
        autoPush: false,
        defaultWeightGrams: 500,
        lengthCm: 15,
        breadthCm: 10,
        heightCm: 10,
      })
      .expect(200);
    const order = await placeOrder();
    expect(await pushOf(order.id)).toBeNull();
    const info = await ctx
      .http()
      .get(`${admin}/shipping-account/orders/${order.id}`)
      .set(auth)
      .expect(200);
    expect(info.body).toMatchObject({ ready: true, canSend: true, push: null });
    await ctx.http().post(`${admin}/shipping-account/orders/${order.id}`).set(auth).expect(200);
    await drain();
    expect(shiprocket.orders.map((o) => o.order_id)).toEqual([String(order.number)]);

    await ctx.http().delete(`${admin}/shipping-account`).set(auth).expect(204);
    expect(await ctx.platform.shippingAccount.count({ where: { storeId: s.id } })).toBe(0);
    const next = await placeOrder();
    expect(await pushOf(next.id)).toBeNull();
    await ctx.http().post(`${admin}/shipping-account/orders/${next.id}`).set(auth).expect(409);
  });
});
