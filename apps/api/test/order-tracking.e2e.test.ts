import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { EMAIL_SENDER, type MemoryEmailSender } from '../src/email/email.js';
import { OutboxProcessor } from '../src/outbox/outbox.service.js';
import { shopperCanCancel } from '../src/checkout/checkout.service.js';
import {
  createStore,
  createTestApp,
  registerCustomer,
  resetDatabase,
  signup,
  storefrontClient,
  type TestContext,
} from './utils.js';

describe('Order tracking: shopper cancel and delivery status', () => {
  let ctx: TestContext;
  let phoneSeq = 0;

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetDatabase(ctx.owner);
  });

  afterAll(async () => {
    await ctx?.close();
  });

  /** A rupee store selling one lamp on cash on delivery, and a signed-in shopper. */
  async function codStore() {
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
        variants: [{ price: 50000, inventoryQuantity: 10, sku: 'LAMP' }],
      })
      .expect(201);
    const sf = storefrontClient(ctx, `${store.subdomain}.localhost:3200`);
    const email = `asha-${randomUUID().slice(0, 6)}@example.com`;
    const customer = await registerCustomer(ctx, sf, {
      name: 'Asha',
      email,
      password: 'asha-password-123',
    });
    const variantId = product.body.variants[0].id as string;

    async function placeOrder() {
      const cart = (await sf('post', '/cart').expect(201)).body.token as string;
      await sf('post', '/cart/lines', { cart }).send({ variantId, quantity: 2 }).expect(201);
      const placed = await sf('post', '/checkout', { cart, customer })
        .send({
          idempotencyKey: randomUUID(),
          email,
          paymentMethod: 'cod',
          shippingAddress: {
            name: 'Asha Rao',
            line1: '1 MG Road',
            city: 'Pune',
            postalCode: '411001',
            country: 'IN',
            // A fresh number per order (the store limits open cash orders per phone).
            phone: `98${String(++phoneSeq).padStart(8, '0')}`,
          },
        })
        .expect(201);
      const row = await ctx.platform.order.findFirstOrThrow({
        where: { storeId: store.id, number: placed.body.orderNumber },
      });
      const token = (placed.body.paymentUrl as string).split('/orders/')[1]!.split('?')[0]!;
      return { row, token };
    }

    const stock = async () =>
      (await ctx.platform.productVariant.findFirstOrThrow({ where: { id: variantId } }))
        .inventoryQuantity;
    return { store, auth, admin, sf, customer, placeOrder, stock, variantId, email };
  }

  it('lets the shopper cancel an unshipped cash-on-delivery order and puts the stock back', async () => {
    const { sf, customer, placeOrder, stock, store } = await codStore();
    const { row } = await placeOrder();
    expect(await stock()).toBe(8);

    const view = await sf('get', `/customers/me/orders/${row.number}`, { customer }).expect(200);
    expect(view.body).toMatchObject({ canCancel: true });
    // The light account read (checkout, account sidebar) skips the order list but counts it.
    const light = await sf('get', '/customers/me?orders=0', { customer }).expect(200);
    expect(light.body).toMatchObject({ orders: [], orderCount: 1 });
    const full = await sf('get', '/customers/me', { customer }).expect(200);
    expect(full.body.orders).toHaveLength(1);
    expect(view.body.statusPath).toMatch(/^\/orders\//);

    // Only the owner's session can cancel it from the account.
    await sf('post', `/customers/me/orders/${row.number}/cancel`).expect(401);
    const cancelled = await sf('post', `/customers/me/orders/${row.number}/cancel`, {
      customer,
    }).expect(200);
    expect(cancelled.body).toMatchObject({ status: 'CANCELLED', canCancel: false });
    expect(cancelled.body.cancelledAt).toBeTruthy();
    expect(await stock()).toBe(10);
    await sf('post', `/customers/me/orders/${row.number}/cancel`, { customer }).expect(409);

    const events = await ctx.platform.orderEvent.findMany({
      where: { storeId: store.id, orderId: row.id },
    });
    expect(events.map((e) => e.type)).toContain('cancelled');
    const mailbox = ctx.app.get<MemoryEmailSender>(EMAIL_SENDER);
    while ((await ctx.app.get(OutboxProcessor).processBatch()) > 0);
    const subjects = mailbox.sent.map((m) => m.subject);
    expect(subjects).toContain(`Order #${row.number} was cancelled`);
    expect(subjects).toContain(`Order #${row.number} was cancelled by the customer`);
  });

  it('cancels from the order-status link too, but not once it has shipped', async () => {
    const { sf, auth, admin, placeOrder } = await codStore();
    const first = await placeOrder();
    await sf('post', '/orders/not-a-real-token/cancel').expect(404);
    await sf('post', `/orders/${first.token}/cancel`).expect(200);

    const second = await placeOrder();
    await ctx
      .http()
      .post(`${admin}/orders/${second.row.id}/fulfillments`)
      .set(auth)
      .send({ trackingCompany: 'Delhivery', trackingNumber: 'DL123' })
      .expect(201);
    const view = await sf('get', `/orders/${second.token}`).expect(200);
    expect(view.body.canCancel).toBe(false);
    await sf('post', `/orders/${second.token}/cancel`).expect(409);
  });

  it('serialises parallel cancels: one succeeds, the rest see it is already cancelled', async () => {
    const { sf, placeOrder, store, variantId } = await codStore();
    // Untracked stock: no variant lock or stock constraint to serialise the cancels by accident.
    await ctx.platform.productVariant.update({
      where: { id: variantId },
      data: { trackInventory: false },
    });
    const { row, token } = await placeOrder();
    const results = await Promise.all(
      Array.from({ length: 4 }, () => sf('post', `/orders/${token}/cancel`)),
    );
    expect(results.map((r) => r.status).sort()).toEqual([200, 409, 409, 409]);
    const events = await ctx.platform.orderEvent.findMany({
      where: { storeId: store.id, orderId: row.id, type: 'cancelled' },
    });
    expect(events).toHaveLength(1);
  });

  it('does not let the shopper cancel an online order while its payment may still capture', () => {
    const base = { fulfillmentStatus: 'UNFULFILLED', financialStatus: 'PENDING' };
    expect(
      shopperCanCancel({ ...base, status: 'PENDING_PAYMENT', paymentProvider: 'razorpay' }),
    ).toBe(false);
    expect(shopperCanCancel({ ...base, status: 'PENDING_PAYMENT', paymentProvider: 'cod' })).toBe(
      true,
    );
    expect(shopperCanCancel({ ...base, status: 'OPEN', paymentProvider: 'cod' })).toBe(true);
  });

  it('rejects an Indian address whose PIN code is not 6 digits, so PIN rules cannot be skipped', async () => {
    const { sf, customer, variantId, email } = await codStore();
    const cart = (await sf('post', '/cart').expect(201)).body.token as string;
    await sf('post', '/cart/lines', { cart }).send({ variantId, quantity: 1 }).expect(201);
    const res = await sf('post', '/checkout', { cart, customer })
      .send({
        idempotencyKey: randomUUID(),
        email,
        paymentMethod: 'cod',
        shippingAddress: {
          name: 'Asha Rao',
          line1: '1 MG Road',
          city: 'Pune',
          postalCode: '411001-A',
          country: 'IN',
          phone: '9811111111',
        },
      })
      .expect(400);
    expect(JSON.stringify(res.body)).toMatch(/PIN code/i);
  });

  it('gives a limited discount code back when the shopper cancels the order', async () => {
    const { sf, auth, admin, customer, variantId, email } = await codStore();
    await ctx
      .http()
      .post(`${admin}/discounts`)
      .set(auth)
      .send({ code: 'ONCE', type: 'PERCENTAGE', value: 10, usageLimit: 1 })
      .expect(201);
    const order = async (phone: string) => {
      const cart = (await sf('post', '/cart').expect(201)).body.token as string;
      await sf('post', '/cart/lines', { cart }).send({ variantId, quantity: 1 }).expect(201);
      return sf('post', '/checkout', { cart, customer }).send({
        idempotencyKey: randomUUID(),
        email,
        paymentMethod: 'cod',
        discountCode: 'ONCE',
        shippingAddress: {
          name: 'Asha Rao',
          line1: '1 MG Road',
          city: 'Pune',
          postalCode: '411001',
          country: 'IN',
          phone,
        },
      });
    };
    const first = await order('9822222201');
    expect(first.status).toBe(201);
    await sf('post', `/customers/me/orders/${first.body.orderNumber}/cancel`, { customer }).expect(
      200,
    );
    const second = await order('9822222202');
    expect(second.body.message ?? '').not.toMatch(/usage limit/);
    expect(second.status).toBe(201);
  });

  it('credits the whole GST invoice back when a returned-to-origin order is cancelled', async () => {
    const { auth, admin, placeOrder, store } = await codStore();
    await ctx
      .http()
      .put(`${admin}/gst`)
      .set(auth)
      .send({
        gstin: '27AAPFU0939F1ZV',
        legalName: 'Lamp House Private Limited',
        address: '12 Linking Road, Mumbai 400050',
        invoicePrefix: 'LH',
      })
      .expect(200);
    const { row } = await placeOrder();
    const shipped = await ctx
      .http()
      .post(`${admin}/orders/${row.id}/fulfillments`)
      .set(auth)
      .send({ trackingCompany: 'Delhivery', trackingNumber: 'DL9' })
      .expect(201);
    const invoice = await ctx.platform.orderInvoice.findFirstOrThrow({
      where: { storeId: store.id, orderId: row.id },
    });
    await ctx
      .http()
      .post(`${admin}/orders/${row.id}/fulfillments/${shipped.body.fulfillments[0].id}/delivery`)
      .set(auth)
      .send({ status: 'RETURNED' })
      .expect(200);
    await ctx
      .http()
      .post(`${admin}/orders/${row.id}/cancel`)
      .set(auth)
      .send({ reason: 'CUSTOMER', restock: true, refund: false })
      .expect(201);

    const notes = await ctx.platform.creditNote.findMany({
      where: { storeId: store.id, orderId: row.id },
    });
    expect(notes).toHaveLength(1);
    expect((notes[0]!.data as { total: number }).total).toBe(
      (invoice.data as { total: number }).total,
    );
    // The shipment status of a cancelled order is final: no "delivered" email for it.
    await ctx
      .http()
      .post(`${admin}/orders/${row.id}/fulfillments/${shipped.body.fulfillments[0].id}/delivery`)
      .set(auth)
      .send({ status: 'DELIVERED', notifyCustomer: true })
      .expect(409);
  });

  it('tracks a shipment to delivered, and a returned-to-origin order can be cancelled', async () => {
    const { sf, auth, admin, placeOrder, stock } = await codStore();
    const { row, token } = await placeOrder();
    const shipped = await ctx
      .http()
      .post(`${admin}/orders/${row.id}/fulfillments`)
      .set(auth)
      .send({ trackingCompany: 'Delhivery', trackingNumber: 'DL123' })
      .expect(201);
    const fulfillment = shipped.body.fulfillments[0];
    expect(fulfillment).toMatchObject({ deliveryStatus: 'IN_TRANSIT', deliveredAt: null });
    const delivery = `${admin}/orders/${row.id}/fulfillments/${fulfillment.id}/delivery`;

    await ctx.http().post(delivery).set(auth).send({ status: 'OUT_FOR_DELIVERY' }).expect(200);
    const delivered = await ctx
      .http()
      .post(delivery)
      .set(auth)
      .send({ status: 'DELIVERED' })
      .expect(200);
    expect(delivered.body.fulfillments[0].deliveryStatus).toBe('DELIVERED');
    expect(delivered.body.fulfillments[0].deliveredAt).toBeTruthy();
    expect(delivered.body.events.map((e: { type: string }) => e.type)).toEqual(
      expect.arrayContaining(['delivery_out_for_delivery', 'delivery_delivered']),
    );
    const publicView = await sf('get', `/orders/${token}`).expect(200);
    expect(publicView.body.fulfillments[0].deliveryStatus).toBe('DELIVERED');

    // Not delivered after all: the courier brought it back. Now the store can cancel and restock.
    await ctx
      .http()
      .post(`${admin}/orders/${row.id}/cancel`)
      .set(auth)
      .send({ reason: 'CUSTOMER' })
      .expect(409);
    await ctx.http().post(delivery).set(auth).send({ status: 'RETURNED' }).expect(200);
    await ctx
      .http()
      .post(`${admin}/orders/${row.id}/cancel`)
      .set(auth)
      .send({ reason: 'CUSTOMER', restock: true, refund: false })
      .expect(201);
    expect(await stock()).toBe(10);

    // Unknown shipment, wrong status.
    await ctx
      .http()
      .post(`${admin}/orders/${row.id}/fulfillments/${randomUUID()}/delivery`)
      .set(auth)
      .send({ status: 'DELIVERED' })
      .expect(404);
    await ctx.http().post(delivery).set(auth).send({ status: 'LOST' }).expect(400);
  });

  it('filters orders, tags them, keeps staff notes and runs bulk actions', async () => {
    const { auth, admin, placeOrder } = await codStore();
    const a = await placeOrder();
    const b = await placeOrder();
    const c = await placeOrder();
    const list = (query: string) =>
      ctx.http().get(`${admin}/orders?${query}`).set(auth).expect(200);

    // Cash on delivery shows on the list, and filters.
    let page = await list('payment=cod');
    expect(page.body.total).toBe(3);
    expect(page.body.items[0]).toMatchObject({
      cashOnDelivery: true,
      deliveryStatus: null,
      tags: [],
    });
    expect((await list('payment=prepaid')).body.total).toBe(0);
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    expect((await list(`from=${today}&to=${today}`)).body.total).toBe(3);
    expect((await list('to=2020-01-01')).body.total).toBe(0);
    await ctx.http().get(`${admin}/orders?from=yesterday`).set(auth).expect(400);

    // Tags and a staff note.
    const tagged = await ctx
      .http()
      .put(`${admin}/orders/${a.row.id}/tags`)
      .set(auth)
      .send({ tags: 'Priority, gift' })
      .expect(200);
    expect(tagged.body.tags).toEqual(['priority', 'gift']);
    const noted = await ctx
      .http()
      .post(`${admin}/orders/${a.row.id}/comments`)
      .set(auth)
      .send({ message: 'Customer called: deliver after 6 pm' })
      .expect(201);
    expect(noted.body.events.at(-1)).toMatchObject({
      type: 'comment',
      message: 'Customer called: deliver after 6 pm',
    });
    await ctx
      .http()
      .post(`${admin}/orders/${a.row.id}/comments`)
      .set(auth)
      .send({ message: '  ' })
      .expect(400);
    expect((await list('tag=priority')).body.items.map((o: { id: string }) => o.id)).toEqual([
      a.row.id,
    ]);
    expect((await list('q=gift')).body.total).toBe(1);

    // Bulk: fulfil two, then mark delivered (the unshipped one is skipped), then tag all.
    const bulk = (body: object) =>
      ctx.http().post(`${admin}/orders/bulk`).set(auth).send(body).expect(200);
    let result = await bulk({ orderIds: [a.row.id, b.row.id], action: 'fulfill' });
    expect(result.body).toEqual({ updated: 2, skipped: [] });
    result = await bulk({ orderIds: [a.row.id, b.row.id], action: 'fulfill' });
    expect(result.body.updated).toBe(0);
    expect(result.body.skipped).toHaveLength(2);
    result = await bulk({ orderIds: [a.row.id, b.row.id, c.row.id], action: 'deliver' });
    expect(result.body).toEqual({
      updated: 2,
      skipped: [{ number: c.row.number, reason: 'Not shipped yet.' }],
    });
    expect((await list('delivery=DELIVERED')).body.total).toBe(2);
    page = await list('delivery=DELIVERED');
    expect(page.body.items[0].deliveryStatus).toBe('DELIVERED');
    // Running it again changes nothing and says so instead of counting them as updated.
    result = await bulk({ orderIds: [a.row.id, b.row.id], action: 'deliver' });
    expect(result.body).toEqual({
      updated: 0,
      skipped: [
        { number: a.row.number, reason: 'Already delivered.' },
        { number: b.row.number, reason: 'Already delivered.' },
      ],
    });

    result = await bulk({
      orderIds: [a.row.id, b.row.id, c.row.id],
      action: 'addTag',
      tag: 'Batch-1',
    });
    expect(result.body.updated).toBe(3);
    expect((await list('tag=batch-1')).body.total).toBe(3);
    await bulk({ orderIds: [a.row.id], action: 'removeTag', tag: 'batch-1' });
    expect((await list('tag=batch-1')).body.total).toBe(2);
    // Comma-separated input is several tags, as in the order's own tag editor.
    result = await bulk({ orderIds: [c.row.id], action: 'addTag', tag: 'Gift,  Rush  Order' });
    expect(result.body.updated).toBe(1);
    expect((await list('tag=rush order')).body.total).toBe(1);
    expect((await list('tag=gift')).body.total).toBeGreaterThanOrEqual(1);
    await ctx
      .http()
      .post(`${admin}/orders/bulk`)
      .set(auth)
      .send({ orderIds: [a.row.id], action: 'addTag' })
      .expect(400);
    // Another store's order ids are simply not found.
    const other = await codStore();
    result = await ctx
      .http()
      .post(`${other.admin}/orders/bulk`)
      .set(other.auth)
      .send({ orderIds: [a.row.id], action: 'addTag', tag: 'x' })
      .expect(200);
    expect(result.body).toEqual({ updated: 0, skipped: [] });

    // Bulk packing slips read every selected order in one call, never another store's.
    const details = await ctx
      .http()
      .get(`${admin}/orders/details?ids=${[c.row.id, a.row.id, a.row.id].join(',')}`)
      .set(auth)
      .expect(200);
    expect(details.body.map((o: { number: number }) => o.number)).toEqual(
      [a.row.number, c.row.number].sort((x, y) => x - y),
    );
    const foreign = await ctx
      .http()
      .get(`${other.admin}/orders/details?ids=${a.row.id}`)
      .set(other.auth)
      .expect(200);
    expect(foreign.body).toEqual([]);
    await ctx.http().get(`${admin}/orders/details?ids=nope`).set(auth).expect(400);
  });
});
