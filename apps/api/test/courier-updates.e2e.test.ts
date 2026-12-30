import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createStore,
  createTestApp,
  resetDatabase,
  signup,
  storefrontClient,
  type TestContext,
} from './utils.js';

/** Shiprocket's tracking webhook body (apidocs.shiprocket.in), cut to what matters here. */
function shiprocket(fields: {
  awb: string;
  statusId: number;
  status: string;
  orderId?: string;
  isReturn?: number;
}) {
  return {
    awb: fields.awb,
    courier_name: 'Delhivery Surface',
    current_status: fields.status,
    current_status_id: 15,
    shipment_status: fields.status,
    shipment_status_id: fields.statusId,
    return_awb_code: '',
    current_timestamp: '09 09 2026 16:13:13',
    order_id: fields.orderId ?? 'PD8CWL6H32PPN2KPK4',
    sr_order_id: 1569076321,
    etd: '2026-09-11 00:00:00',
    scans: null,
    is_return: fields.isReturn ?? 0,
    channel_id: '',
    shipping_method: 'SR',
    rider_name: 'a field Shiprocket added later',
  };
}

describe('Courier updates', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetDatabase(ctx.owner);
  });

  afterAll(async () => {
    await ctx?.close();
  });

  /** A rupee store with cash on delivery and a webhook for `provider`. */
  async function storeWith(provider: 'shiprocket' | 'custom' | null = 'shiprocket') {
    const session = await signup(ctx);
    const store = await createStore(ctx, session.token, { currency: 'INR', payments: false });
    const auth = { Authorization: `Bearer ${session.token}` };
    const admin = `/api/v1/admin/stores/${store.id}`;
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
        variants: [{ price: 50000, inventoryQuantity: 50 }],
      })
      .expect(201);
    const variantId = product.body.variants[0].id as string;
    const sf = storefrontClient(ctx, `${store.subdomain}.localhost:3200`);

    async function placeOrder() {
      const cart = (await sf('post', '/cart').expect(201)).body.token as string;
      await sf('post', '/cart/lines', { cart }).send({ variantId, quantity: 1 }).expect(201);
      const placed = await sf('post', '/checkout', { cart })
        .send({
          idempotencyKey: randomUUID(),
          email: `asha-${randomUUID().slice(0, 6)}@example.com`,
          paymentMethod: 'cod',
          shippingAddress: {
            name: 'Asha Rao',
            line1: '1 MG Road',
            city: 'Pune',
            postalCode: '411001',
            country: 'IN',
            phone: '9812345678',
          },
        })
        .expect(201);
      return ctx.platform.order.findFirstOrThrow({
        where: { storeId: store.id, number: placed.body.orderNumber },
      });
    }

    let hook = { url: '', token: '', id: '' };
    if (provider) {
      const made = await ctx.http().post(`${admin}/courier-updates`).set(auth).send({ provider });
      expect(made.status, JSON.stringify(made.body)).toBe(201);
      hook = {
        url: new URL(made.body.link.webhookUrl as string).pathname,
        token: made.body.token as string,
        id: made.body.link.id as string,
      };
    }
    const post = (body: unknown, token = hook.token) =>
      ctx
        .http()
        .post(hook.url)
        .set('x-api-key', token)
        .send(body as object);
    const shipmentOf = (orderId: string) =>
      ctx.platform.fulfillment.findFirst({ where: { orderId }, orderBy: { createdAt: 'desc' } });
    const events = (orderId: string) =>
      ctx.platform.orderEvent
        .findMany({ where: { orderId }, orderBy: { createdAt: 'asc' } })
        .then((rows) => rows.map((r) => r.type));

    return { store, auth, admin, placeOrder, post, hook, shipmentOf, events };
  }

  it('gives the store a webhook whose token is shown once and can be changed', async () => {
    const { auth, admin, hook, post } = await storeWith();
    // Shiprocket refuses URLs with its own name and advises against "sr" and "kr" in them.
    expect(hook.url).toMatch(/^\/api\/v1\/webhooks\/courier\/[0-9a-f-]{36}$/);
    expect(hook.url).not.toMatch(/shiprocket|kartrocket|sr|kr/i);
    expect(hook.token).toMatch(/^mk_[\w-]{32}$/);

    const overview = await ctx.http().get(`${admin}/courier-updates`).set(auth).expect(200);
    expect(overview.body.links).toMatchObject([
      { provider: 'shiprocket', enabled: true, tokenHint: hook.token.slice(-4) },
    ]);
    expect(JSON.stringify(overview.body)).not.toContain(hook.token);
    const stored = await ctx.platform.courierLink.findUniqueOrThrow({ where: { id: hook.id } });
    expect(stored.tokenHash).not.toContain(hook.token);

    // One webhook per provider.
    await ctx
      .http()
      .post(`${admin}/courier-updates`)
      .set(auth)
      .send({ provider: 'shiprocket' })
      .expect(409);

    // Shiprocket's test call when the seller saves the URL: any tracking body must get a 200.
    const test = await post(shiprocket({ awb: 'TEST123', statusId: 6, status: 'SHIPPED' }));
    expect(test.status).toBe(200);
    expect(test.body).toEqual({ ok: true, result: 'no_match' });

    await post({}, 'mk_wrong').expect(401);
    await ctx.http().post(hook.url).send({}).expect(401);
    await ctx.http().post(`/api/v1/webhooks/courier/${randomUUID()}`).send({}).expect(404);

    const rotated = await ctx
      .http()
      .post(`${admin}/courier-updates/${hook.id}/token`)
      .set(auth)
      .expect(200);
    await post({}).expect(401);
    await post({}, rotated.body.token as string).expect(200);
    // "Authorization" is the other header Shiprocket can send the token in.
    await ctx
      .http()
      .post(hook.url)
      .set('Authorization', rotated.body.token as string)
      .send({})
      .expect(200);
  });

  it('follows a Shiprocket parcel from pickup to delivery without the merchant', async () => {
    const { auth, admin, placeOrder, post, shipmentOf, events } = await storeWith();
    const order = await placeOrder();
    const awb = 'SRBC0763219581';
    const say = (statusId: number, status: string) =>
      post(shiprocket({ awb, statusId, status, orderId: `#${order.number}` })).expect(200);

    // Label printed: nothing the shopper needs to hear about.
    expect((await say(2, 'LABEL GENERATED')).body.result).toBe('ignored');
    expect(await shipmentOf(order.id)).toBeNull();

    // Picked up: the order is marked shipped with the courier's tracking.
    expect((await say(42, 'PICKED UP')).body.result).toBe('applied');
    expect(await shipmentOf(order.id)).toMatchObject({
      trackingNumber: awb,
      trackingCompany: 'Delhivery Surface',
      trackingUrl: `https://shiprocket.co/tracking/${awb}`,
      deliveryStatus: 'IN_TRANSIT',
      actorUserId: null,
    });
    expect(
      (await ctx.platform.order.findUniqueOrThrow({ where: { id: order.id } })).fulfillmentStatus,
    ).toBe('FULFILLED');

    expect((await say(18, 'IN TRANSIT')).body.result).toBe('unchanged');
    expect((await say(17, 'OUT FOR DELIVERY')).body.result).toBe('applied');
    // Couriers repeat themselves and updates arrive out of order.
    expect((await say(17, 'OUT FOR DELIVERY')).body.result).toBe('unchanged');
    expect((await say(7, 'DELIVERED')).body.result).toBe('applied');
    expect((await say(17, 'OUT FOR DELIVERY')).body.result).toBe('unchanged');
    const shipment = await shipmentOf(order.id);
    expect(shipment).toMatchObject({ deliveryStatus: 'DELIVERED' });
    expect(shipment!.deliveredAt).not.toBeNull();

    expect(await events(order.id)).toEqual(
      expect.arrayContaining(['fulfilled', 'delivery_out_for_delivery', 'delivery_delivered']),
    );
    // The shopper got the same emails a manual update sends.
    const emails = await ctx.platform.outboxMessage.findMany({
      where: { tenantId: order.storeId },
    });
    const subjects = emails.map((e) => JSON.stringify(e.payload));
    expect(subjects.some((s) => /shipped|on its way/i.test(s))).toBe(true);
    expect(subjects.some((s) => /delivered/i.test(s))).toBe(true);

    const overview = await ctx.http().get(`${admin}/courier-updates`).set(auth).expect(200);
    expect(overview.body.events[0]).toMatchObject({
      orderNumber: order.number,
      trackingNumber: awb,
      rawStatus: 'OUT FOR DELIVERY',
      result: 'unchanged',
    });
    expect(overview.body.links[0].lastEventAt).not.toBeNull();
  });

  it('matches a shipment the merchant made by its tracking number, and marks returns', async () => {
    const { auth, admin, placeOrder, post, shipmentOf } = await storeWith();
    const order = await placeOrder();
    await ctx
      .http()
      .post(`${admin}/orders/${order.id}/fulfillments`)
      .set(auth)
      .send({ trackingCompany: 'Bluedart', trackingNumber: 'BD998877', notifyCustomer: false })
      .expect(201);
    // Shiprocket's own order id here, not ours: only the AWB ties it to the order.
    const say = (statusId: number, status: string, isReturn = 0) =>
      post(shiprocket({ awb: 'bd998877', statusId, status, isReturn })).expect(200);

    // A reverse pickup with the same number is not this delivery.
    expect((await say(7, 'DELIVERED', 1)).body.result).toBe('ignored');
    expect((await say(17, 'OUT FOR DELIVERY')).body.result).toBe('applied');
    expect((await say(9, 'RTO INITIATED')).body.result).toBe('ignored');
    expect((await say(10, 'RTO DELIVERED')).body.result).toBe('applied');
    expect(await shipmentOf(order.id)).toMatchObject({
      deliveryStatus: 'RETURNED',
      trackingCompany: 'Bluedart',
    });
    // Returned is final.
    expect((await say(7, 'DELIVERED')).body.result).toBe('unchanged');
  });

  it('honours the switches: off, no automatic shipping, no customer messages', async () => {
    const { auth, admin, placeOrder, post, hook, shipmentOf } = await storeWith();
    const order = await placeOrder();
    const body = shiprocket({
      awb: 'AWB1',
      statusId: 6,
      status: 'SHIPPED',
      orderId: String(order.number),
    });
    const set = (settings: object) =>
      ctx.http().put(`${admin}/courier-updates/${hook.id}`).set(auth).send(settings).expect(200);

    await set({ enabled: false, notifyCustomer: true, autoFulfill: true });
    expect((await post(body).expect(200)).body.result).toBe('ignored');
    await set({ enabled: true, notifyCustomer: false, autoFulfill: false });
    expect((await post(body).expect(200)).body.result).toBe('ignored');
    expect(await shipmentOf(order.id)).toBeNull();

    await set({ enabled: true, notifyCustomer: false, autoFulfill: true });
    const before = await ctx.platform.outboxMessage.count({ where: { tenantId: order.storeId } });
    expect((await post(body).expect(200)).body.result).toBe('applied');
    await post({ ...body, shipment_status_id: 7, shipment_status: 'DELIVERED' }).expect(200);
    expect(await shipmentOf(order.id)).toMatchObject({ deliveryStatus: 'DELIVERED' });
    const after = await ctx.platform.outboxMessage.findMany({
      where: { tenantId: order.storeId },
      orderBy: { createdAt: 'asc' },
      skip: before,
    });
    expect(after.filter((e) => /email/i.test(e.type))).toEqual([]);

    // A cancelled order is never shipped by a late update.
    const cancelled = await placeOrder();
    await ctx
      .http()
      .post(`${admin}/orders/${cancelled.id}/cancel`)
      .set(auth)
      .send({ reason: 'OTHER' })
      .expect((res) => expect([200, 201]).toContain(res.status));
    const late = shiprocket({
      awb: 'AWB2',
      statusId: 6,
      status: 'SHIPPED',
      orderId: String(cancelled.number),
    });
    expect((await post(late).expect(200)).body.result).toBe('not_ready');

    await ctx.http().delete(`${admin}/courier-updates/${hook.id}`).set(auth).expect(204);
    await post(body).expect(404);
  });

  it('takes the simple format from any other courier or tool, and keeps stores apart', async () => {
    const { placeOrder, post, shipmentOf } = await storeWith('custom');
    const order = await placeOrder();
    const shipped = await post({
      orderNumber: order.number,
      status: 'Shipped',
      courier: 'India Post',
      trackingNumber: 'EE123456789IN',
      trackingUrl: 'https://www.indiapost.gov.in/track?id=EE123456789IN',
    }).expect(200);
    expect(shipped.body.result).toBe('applied');
    expect(await shipmentOf(order.id)).toMatchObject({
      trackingCompany: 'India Post',
      trackingNumber: 'EE123456789IN',
    });
    await post({ trackingNumber: 'EE123456789IN', status: 'out for delivery' }).expect(200);
    await post({ trackingNumber: 'EE123456789IN', status: 'delivered' }).expect(200);
    expect(await shipmentOf(order.id)).toMatchObject({ deliveryStatus: 'DELIVERED' });

    // A body this format cannot read is refused, so whoever wires it up sees the mistake.
    await post({ status: 'delivered' }).expect(400);
    await post({ trackingNumber: 'X', status: 'teleported' }).expect(400);

    // Another store's webhook cannot touch this store's parcel.
    const other = await storeWith('custom');
    const stranger = await placeOrder();
    const tried = await other
      .post({ orderNumber: stranger.number, status: 'delivered' })
      .expect(200);
    expect(tried.body.result).toBe('no_match');
    expect(await shipmentOf(stranger.id)).toBeNull();
    const fromOutside = await other
      .post({ trackingNumber: 'EE123456789IN', status: 'returned' })
      .expect(200);
    expect(fromOutside.body.result).toBe('no_match');
    // Staff of another store cannot read or change this one's webhooks.
    const mine = await storeWith('custom');
    await ctx.http().get(`${mine.admin}/courier-updates`).set(other.auth).expect(404);
    await ctx
      .http()
      .delete(`${mine.admin}/courier-updates/${mine.hook.id}`)
      .set(other.auth)
      .expect(404);
  });
});
