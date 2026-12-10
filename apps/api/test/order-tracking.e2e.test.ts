import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { EMAIL_SENDER, type MemoryEmailSender } from '../src/email/email.js';
import { OutboxProcessor } from '../src/outbox/outbox.service.js';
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
        variants: [{ price: 50000, inventoryQuantity: 5, sku: 'LAMP' }],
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
            phone: '9876543210',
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
    return { store, auth, admin, sf, customer, placeOrder, stock };
  }

  it('lets the shopper cancel an unshipped cash-on-delivery order and puts the stock back', async () => {
    const { sf, customer, placeOrder, stock, store } = await codStore();
    const { row } = await placeOrder();
    expect(await stock()).toBe(3);

    const view = await sf('get', `/customers/me/orders/${row.number}`, { customer }).expect(200);
    expect(view.body).toMatchObject({ canCancel: true });
    expect(view.body.statusPath).toMatch(/^\/orders\//);

    // Only the owner's session can cancel it from the account.
    await sf('post', `/customers/me/orders/${row.number}/cancel`).expect(401);
    const cancelled = await sf('post', `/customers/me/orders/${row.number}/cancel`, {
      customer,
    }).expect(200);
    expect(cancelled.body).toMatchObject({ status: 'CANCELLED', canCancel: false });
    expect(cancelled.body.cancelledAt).toBeTruthy();
    expect(await stock()).toBe(5);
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
    expect(await stock()).toBe(5);

    // Unknown shipment, wrong status.
    await ctx
      .http()
      .post(`${admin}/orders/${row.id}/fulfillments/${randomUUID()}/delivery`)
      .set(auth)
      .send({ status: 'DELIVERED' })
      .expect(404);
    await ctx.http().post(delivery).set(auth).send({ status: 'LOST' }).expect(400);
  });
});
