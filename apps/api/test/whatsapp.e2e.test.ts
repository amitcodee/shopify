/* eslint-disable @typescript-eslint/require-await -- the in-memory gateway has nothing to await */
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  GatewayError,
  type GatewaySession,
  WHATSAPP_GATEWAY,
  type WhatsappGateway,
} from '../src/whatsapp/openwa-gateway.js';
import { WhatsappService } from '../src/whatsapp/whatsapp.service.js';
import {
  createStore,
  createTestApp,
  enablePayments,
  registerCustomer,
  resetDatabase,
  signup,
  storefrontClient,
  type TestContext,
  usePlan,
} from './utils.js';

/** Stands in for the OpenWA gateway: sessions in memory, sends recorded. */
class FakeGateway implements WhatsappGateway {
  configured = true;
  sessions = new Map<string, GatewaySession & { name: string }>();
  sent: {
    sessionId: string;
    phone: string;
    text: string;
    key: string;
    preview: { url: string; title: string } | null;
    image?: { data: Buffer; mimetype: string };
  }[] = [];
  /** Set to make the gateway refuse photos, as it does for one it cannot read. */
  refusePhotos = false;
  removed: string[] = [];
  /** Thrown by the next sends, when set. */
  failWith: GatewayError | null = null;
  started = 0;

  reset(): void {
    this.sessions.clear();
    this.sent = [];
    this.refusePhotos = false;
    this.removed = [];
    this.failWith = null;
    this.started = 0;
    this.configured = true;
  }

  /** The merchant scanned the QR with this number. */
  scan(sessionId: string, phone: string): void {
    const session = this.sessions.get(sessionId)!;
    session.status = 'ready';
    session.phone = phone;
  }

  async createSession(name: string): Promise<GatewaySession> {
    if ([...this.sessions.values()].some((s) => s.name === name)) {
      throw new GatewayError('conflict', 'Session name already exists');
    }
    const session = {
      id: randomUUID(),
      name,
      status: 'created' as const,
      phone: null,
      lastError: null,
    };
    this.sessions.set(session.id, session);
    return session;
  }

  async findSessionByName(name: string): Promise<GatewaySession | null> {
    return [...this.sessions.values()].find((s) => s.name === name) ?? null;
  }

  async getSession(sessionId: string): Promise<GatewaySession> {
    const session = this.sessions.get(sessionId);
    if (!session) throw new GatewayError('not_found', 'Session not found');
    return { ...session };
  }

  async startSession(sessionId: string): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (!session) throw new GatewayError('not_found', 'Session not found');
    this.started += 1;
    if (session.status !== 'ready') session.status = 'qr_ready';
  }

  async qr(sessionId: string): Promise<string | null> {
    return this.sessions.get(sessionId)?.status === 'qr_ready'
      ? 'data:image/png;base64,AAAA'
      : null;
  }

  async pairingCode(): Promise<string> {
    return 'ABCD1234';
  }

  async removeSession(sessionId: string): Promise<void> {
    this.removed.push(sessionId);
    this.sessions.delete(sessionId);
  }

  async sendText(
    sessionId: string,
    phone: string,
    text: string,
    key: string,
    preview?: { url: string; title: string } | null,
  ) {
    if (this.failWith) throw this.failWith;
    if (this.sessions.get(sessionId)?.status !== 'ready') {
      throw new GatewayError('not_ready', 'Session is not active');
    }
    this.sent.push({ sessionId, phone, text, key, preview: preview ?? null });
    return { messageId: `wa-${this.sent.length}` };
  }

  async sendImage(
    sessionId: string,
    phone: string,
    image: { data: Buffer; mimetype: string },
    caption: string,
    key: string,
  ) {
    if (this.failWith) throw this.failWith;
    if (this.sessions.get(sessionId)?.status !== 'ready') {
      throw new GatewayError('not_ready', 'Session is not active');
    }
    if (this.refusePhotos) throw new GatewayError('rejected', 'Unsupported media');
    this.sent.push({ sessionId, phone, text: caption, key, preview: null, image });
    return { messageId: `wa-${this.sent.length}` };
  }
}

describe('WhatsApp order updates', () => {
  let ctx: TestContext;
  const gateway = new FakeGateway();
  let phoneSeq = 0;

  beforeAll(async () => {
    ctx = await createTestApp({ overrides: [{ provide: WHATSAPP_GATEWAY, useValue: gateway }] });
    await resetDatabase(ctx.owner);
  });

  beforeEach(() => gateway.reset());

  afterAll(async () => {
    await ctx?.close();
  });

  /** Runs the delivery job until nothing is due (one message per store per run). */
  async function drain(): Promise<void> {
    const service = ctx.app.get(WhatsappService);
    for (let i = 0; i < 20; i++) {
      await ctx.platform.whatsappMessage.updateMany({
        where: { status: 'PENDING' },
        data: { nextAttemptAt: new Date(Date.now() - 1000) },
      });
      if ((await service.deliverDue()) === 0) return;
      if (gateway.failWith) return;
    }
  }

  /** A rupee store selling one lamp on cash on delivery. */
  async function codStore(
    options: { requireConfirmation?: boolean; plan?: 'pro' | 'standard'; paid?: boolean } = {},
  ) {
    const session = await signup(ctx);
    const store = await createStore(ctx, session.token, { currency: 'INR', payments: false });
    await usePlan(ctx, store.id, options.plan ?? 'pro');
    if (options.paid ?? true) {
      await ctx.platform.subscription.update({
        where: { storeId: store.id },
        data: { status: 'ACTIVE' },
      });
    }
    const auth = { Authorization: `Bearer ${session.token}` };
    const admin = `/api/v1/admin/stores/${store.id}`;
    await ctx
      .http()
      .put(`${admin}/store-gateways/cod`)
      .set(auth)
      .send({
        enabled: true,
        maxAmount: null,
        requireConfirmation: options.requireConfirmation ?? false,
      })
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
    const sf = storefrontClient(ctx, `${store.subdomain}.localhost:3200`);
    const email = `asha-${randomUUID().slice(0, 6)}@example.com`;
    const customer = await registerCustomer(ctx, sf, {
      name: 'Asha',
      email,
      password: 'asha-password-123',
    });
    const variantId = product.body.variants[0].id as string;

    async function placeOrder(
      phone: string | undefined = `98${String(++phoneSeq).padStart(8, '0')}`,
    ) {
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
            phone,
          },
        })
        .expect(201);
      const row = await ctx.platform.order.findFirstOrThrow({
        where: { storeId: store.id, number: placed.body.orderNumber },
      });
      return { row, phone };
    }

    /** Links the store's WhatsApp number as a merchant would. */
    async function link(number = '919812345678') {
      const started = await ctx.http().post(`${admin}/whatsapp/connect`).set(auth).expect(200);
      expect(started.body).toMatchObject({ available: true, state: 'scan', phone: null });
      const row = await ctx.platform.storeWhatsappLink.findUniqueOrThrow({
        where: { storeId: store.id },
      });
      const qr = await ctx.http().get(`${admin}/whatsapp/qr`).set(auth).expect(200);
      expect(qr.body).toMatchObject({ state: 'scan', qr: 'data:image/png;base64,AAAA' });
      gateway.scan(row.sessionId, number);
      const status = await ctx.http().get(`${admin}/whatsapp`).set(auth).expect(200);
      expect(status.body).toMatchObject({ state: 'ready', phone: number });
      return row.sessionId;
    }

    return { store, auth, admin, sf, placeOrder, link };
  }

  it('links a number by QR, then sends the confirmation, shipping and delivery messages on its own', async () => {
    const { store, auth, admin, placeOrder, link } = await codStore();
    const before = await ctx.http().get(`${admin}/whatsapp`).set(auth).expect(200);
    expect(before.body).toMatchObject({
      access: 'ok',
      available: true,
      state: 'not_connected',
      phone: null,
    });

    const sessionId = await link();
    const { row, phone } = await placeOrder();
    await drain();
    expect(gateway.sent).toHaveLength(1);
    expect(gateway.sent[0]).toMatchObject({ sessionId, phone: `91${phone}` });
    expect(gateway.sent[0]!.text).toContain(`Order #${row.number}`);
    expect(gateway.sent[0]!.text).toContain('Lamp × 2');
    expect(gateway.sent[0]!.text).toContain('Payment: Cash on delivery');
    // The link stands alone on the last line, short enough to read.
    expect(gateway.sent[0]!.text).toMatch(/\nhttps?:\/\/[^\s/]+\/o\/[A-Za-z0-9]{10}$/);
    // No photo on the product: plain text with a card for the link.
    expect(gateway.sent[0]!.image).toBeUndefined();

    await ctx
      .http()
      .post(`${admin}/orders/${row.id}/fulfillments`)
      .set(auth)
      .send({
        trackingCompany: 'Delhivery',
        trackingNumber: 'DL123',
        trackingUrl: 'https://track.example.com/DL123',
        notifyCustomer: true,
      })
      .expect(201);
    await drain();
    expect(gateway.sent).toHaveLength(2);
    expect(gateway.sent[1]!.text).toContain('has been shipped');
    expect(gateway.sent[1]!.text).toContain('Courier: Delhivery');
    expect(gateway.sent[1]!.text).toContain('Tracking number: DL123');

    const fulfillment = await ctx.platform.fulfillment.findFirstOrThrow({
      where: { orderId: row.id },
    });
    for (const status of ['OUT_FOR_DELIVERY', 'DELIVERED']) {
      await ctx
        .http()
        .post(`${admin}/orders/${row.id}/fulfillments/${fulfillment.id}/delivery`)
        .set(auth)
        .send({ status, notifyCustomer: true })
        .expect(200);
    }
    await drain();
    expect(gateway.sent.map((m) => m.text.split('\n')[0])).toEqual([
      expect.stringContaining('Order confirmed'),
      expect.stringContaining('on the way'),
      expect.stringContaining('Out for delivery'),
      expect.stringContaining('Delivered'),
    ]);
    // Every send carries its own idempotency key (the message id).
    expect(new Set(gateway.sent.map((m) => m.key)).size).toBe(4);

    const events = await ctx.platform.orderEvent.findMany({
      where: { storeId: store.id, orderId: row.id, type: 'whatsapp_sent' },
    });
    expect(events).toHaveLength(4);
    const log = await ctx.http().get(`${admin}/whatsapp/messages`).set(auth).expect(200);
    expect(log.body).toHaveLength(4);
    expect(log.body[0]).toMatchObject({ status: 'SENT', manual: false, orderNumber: row.number });
    expect(JSON.stringify(log.body)).not.toContain('Lamp');
  });

  it('sends nothing on its own when the merchant turned a message off, but still by hand', async () => {
    const { auth, admin, placeOrder, link } = await codStore();
    await link();
    await ctx
      .http()
      .put(`${admin}/whatsapp/settings`)
      .set(auth)
      .send({
        auto: {
          orderConfirmed: false,
          codConfirm: false,
          shipped: false,
          delivery: false,
          cancelled: false,
        },
      })
      .expect(200);
    const { row, phone } = await placeOrder();
    await drain();
    expect(gateway.sent).toHaveLength(0);

    const info = await ctx.http().get(`${admin}/whatsapp/orders/${row.id}`).set(auth).expect(200);
    expect(info.body).toMatchObject({
      ready: true,
      recipient: `91${phone}`,
      kinds: ['order_confirmed'],
      messages: [],
    });
    // "Shipped" does not fit an order that has not shipped.
    await ctx
      .http()
      .post(`${admin}/whatsapp/orders/${row.id}`)
      .set(auth)
      .send({ kind: 'shipped' })
      .expect(400);
    const sent = await ctx
      .http()
      .post(`${admin}/whatsapp/orders/${row.id}`)
      .set(auth)
      .send({ kind: 'order_confirmed' })
      .expect(200);
    expect(sent.body.messages).toMatchObject([{ status: 'PENDING', manual: true }]);
    await drain();
    expect(gateway.sent).toHaveLength(1);
    expect(gateway.sent[0]!.text).toContain('Order confirmed');
  });

  it('asks cash-on-delivery shoppers to confirm on WhatsApp, with the confirmation link', async () => {
    const { placeOrder, link } = await codStore({ requireConfirmation: true });
    await link();
    const { row } = await placeOrder();
    expect(row.status).toBe('PENDING_PAYMENT');
    await drain();
    expect(gateway.sent).toHaveLength(1);
    expect(gateway.sent[0]!.text).toMatch(/Tap to confirm.+\n\S+\/o\/[A-Za-z0-9]{10}$/m);
  });

  it('puts a short link in the message that leads to the order page, with a card to tap', async () => {
    const { store, sf, placeOrder, link } = await codStore({ requireConfirmation: true });
    await link();
    const { row } = await placeOrder();
    await drain();
    const confirm = gateway.sent[0]!;
    const confirmUrl = /https?:\/\/\S+\/o\/([A-Za-z0-9]{10})/.exec(confirm.text);
    expect(confirmUrl).not.toBeNull();
    // The whole link is short enough to read in a chat.
    expect(confirmUrl![0].length).toBeLessThan(60);
    expect(confirm.preview).toEqual({
      url: confirmUrl![0],
      title: `Tap to confirm order #${row.number}`,
    });
    const target = await sf('get', `/short-links/${confirmUrl![1]}`).expect(200);
    expect(target.body.path).toMatch(/^\/orders\/confirm\/[0-9a-f-]{36}\./);
    // The page behind the link is the real confirmation page of this order.
    const page = await sf('get', target.body.path as string).expect(200);
    expect(page.body).toMatchObject({ state: 'pending', order: { number: row.number } });

    // Confirming sends the order confirmation, whose short link is the status page.
    await sf('post', target.body.path as string).expect(200);
    await drain();
    const confirmed = gateway.sent[1]!;
    const statusCode = /\/o\/([A-Za-z0-9]{10})/.exec(confirmed.text)![1]!;
    expect(statusCode).not.toBe(confirmUrl![1]);
    expect(confirmed.preview?.title).toBe(`Tap to see order #${row.number}`);
    const status = await sf('get', `/short-links/${statusCode}`).expect(200);
    await sf('get', status.body.path as string).expect(200);

    // A code is the same every time, unknown codes and other stores get nothing.
    expect(await ctx.platform.orderShortLink.count({ where: { storeId: store.id } })).toBe(2);
    await sf('get', '/short-links/AAAAAAAAAA').expect(404);
    await sf('get', '/short-links/..%2Forders').expect(404);
    const other = await codStore();
    await other.sf('get', `/short-links/${statusCode}`).expect(404);
  });

  it('sends the product photo with the message as its caption, and the words alone when the photo is refused', async () => {
    const { store, auth, admin, placeOrder, link } = await codStore();
    const product = await ctx.platform.product.findFirstOrThrow({ where: { storeId: store.id } });
    const png = await sharp({
      create: { width: 900, height: 700, channels: 3, background: '#cc8844' },
    })
      .png()
      .toBuffer();
    await ctx
      .http()
      .post(`${admin}/products/${product.id}/images`)
      .set(auth)
      .attach('files', png, { filename: 'lamp.png', contentType: 'image/png' })
      .expect(201);
    await link();

    await placeOrder();
    await drain();
    expect(gateway.sent).toHaveLength(1);
    const withPhoto = gateway.sent[0]!;
    expect(withPhoto.text).toContain('Order confirmed');
    expect(withPhoto.text.length).toBeLessThanOrEqual(1024);
    // A JPEG (WhatsApp shows WebP as a sticker), no bigger than a phone needs.
    expect(withPhoto.image?.mimetype).toBe('image/jpeg');
    const meta = await sharp(withPhoto.image!.data).metadata();
    expect(meta.format).toBe('jpeg');
    expect(Math.max(meta.width, meta.height)).toBeLessThanOrEqual(800);

    gateway.refusePhotos = true;
    await placeOrder();
    await drain();
    expect(gateway.sent).toHaveLength(2);
    expect(gateway.sent[1]!.image).toBeUndefined();
    expect(gateway.sent[1]!.text).toContain('Order confirmed');
    expect(gateway.sent[1]!.preview?.title).toMatch(/^Tap to see order #/);
    const rows = await ctx.platform.whatsappMessage.findMany({ where: { storeId: store.id } });
    expect(rows.map((r) => r.status)).toEqual(['SENT', 'SENT']);
  });

  it('tells the shopper when the store cancels the order', async () => {
    const { auth, admin, placeOrder, link } = await codStore();
    await link();
    const { row } = await placeOrder();
    await ctx
      .http()
      .post(`${admin}/orders/${row.id}/cancel`)
      .set(auth)
      .send({ reason: 'CUSTOMER', restock: true, refund: false })
      .expect(201);
    await drain();
    expect(gateway.sent.at(-1)!.text).toContain('has been cancelled');
  });

  it('retries while the number is offline, then gives up on a number WhatsApp cannot reach', async () => {
    const { store, placeOrder, link } = await codStore();
    const sessionId = await link();
    const { row } = await placeOrder();
    gateway.sessions.get(sessionId)!.status = 'disconnected';
    await ctx.app.get(WhatsappService).deliverDue();
    let message = await ctx.platform.whatsappMessage.findFirstOrThrow({
      where: { orderId: row.id },
    });
    expect(message).toMatchObject({ status: 'PENDING', attempts: 1 });
    expect(message.nextAttemptAt.getTime()).toBeGreaterThan(Date.now() + 30_000);
    // The store sees the dropped link, and the gateway was asked to reconnect.
    expect(
      await ctx.platform.storeWhatsappLink.findUniqueOrThrow({ where: { storeId: store.id } }),
    ).toMatchObject({ state: 'disconnected' });
    expect(gateway.started).toBeGreaterThan(1);

    gateway.sessions.get(sessionId)!.status = 'ready';
    gateway.failWith = new GatewayError('unreachable_recipient', 'could not resolve the recipient');
    await drain();
    message = await ctx.platform.whatsappMessage.findFirstOrThrow({ where: { orderId: row.id } });
    expect(message).toMatchObject({ status: 'FAILED', attempts: 2 });
    expect(message.lastError).toContain('not on WhatsApp');
    const failed = await ctx.platform.orderEvent.findMany({
      where: { orderId: row.id, type: 'whatsapp_failed' },
    });
    expect(failed).toHaveLength(1);
    expect(gateway.sent).toHaveLength(0);
  });

  it('skips orders without a usable mobile number and stores that never linked', async () => {
    const linked = await codStore();
    await linked.link();
    const placed = await linked.placeOrder();
    await drain();
    expect(gateway.sent).toHaveLength(1);
    // The number on the order turns out to be unusable (landline, typo).
    await ctx.platform.order.update({
      where: { id: placed.row.id },
      data: { shippingAddress: { ...(placed.row.shippingAddress as object), phone: '12345' } },
    });
    await ctx.platform.customer.updateMany({
      where: { storeId: linked.store.id },
      data: { phone: null },
    });
    await ctx
      .http()
      .post(`${linked.admin}/orders/${placed.row.id}/fulfillments`)
      .set(linked.auth)
      .send({ notifyCustomer: true })
      .expect(201);
    await ctx
      .http()
      .post(`${linked.admin}/whatsapp/orders/${placed.row.id}`)
      .set(linked.auth)
      .send({ kind: 'shipped' })
      .expect(400);
    const unlinked = await codStore();
    await unlinked.placeOrder();
    await drain();
    expect(gateway.sent).toHaveLength(1);
    expect(await ctx.platform.whatsappMessage.count({ where: { storeId: linked.store.id } })).toBe(
      1,
    );
    expect(
      await ctx.platform.whatsappMessage.count({ where: { storeId: unlinked.store.id } }),
    ).toBe(0);
    // Sending by hand needs a linked number.
    const order = await ctx.platform.order.findFirstOrThrow({
      where: { storeId: unlinked.store.id },
    });
    await ctx
      .http()
      .post(`${unlinked.admin}/whatsapp/orders/${order.id}`)
      .set(unlinked.auth)
      .send({ kind: 'order_confirmed' })
      .expect(409);
  });

  it('sends a draft order invoice on WhatsApp too, with a short link to the pay page', async () => {
    const { store, auth, admin, sf, link } = await codStore();
    await enablePayments(ctx, store.id, auth.Authorization.replace('Bearer ', ''));
    await link();
    const variant = await ctx.platform.productVariant.findFirstOrThrow({
      where: { storeId: store.id },
    });
    const body = {
      email: 'ravi@example.com',
      lines: [{ variantId: variant.id, quantity: 1 }],
      shippingAddress: {
        name: 'Ravi Kumar',
        line1: '12 Mall Road',
        city: 'Jalandhar',
        postalCode: '144001',
        country: 'IN',
        phone: '98765 12345',
      },
    };
    const draft = await ctx.http().post(`${admin}/draft-orders`).set(auth).send(body).expect(201);
    await ctx
      .http()
      .post(`${admin}/draft-orders/${draft.body.id}/send-invoice`)
      .set(auth)
      .send({ message: 'Thanks for calling *us*.' })
      .expect(200);
    await drain();

    expect(gateway.sent).toHaveLength(1);
    const message = gateway.sent[0]!;
    expect(message.phone).toBe('919876512345');
    expect(message.text.split('\n')[0]).toBe('🧾 *Your invoice*');
    expect(message.text).toContain(`Invoice #D${draft.body.number}`);
    expect(message.text).toContain('• Lamp × 1');
    expect(message.text).toContain('To pay: *₹500.00*');
    // The merchant's note goes in without its formatting marks.
    expect(message.text).toContain('Thanks for calling us.');
    const url = /https?:\/\/\S+\/o\/([A-Za-z0-9]{10})$/.exec(message.text);
    expect(url, message.text).not.toBeNull();
    expect(message.preview).toEqual({
      url: url![0],
      title: `Tap to pay invoice #D${draft.body.number}`,
    });
    // The short link opens this draft's real pay page.
    const target = await sf('get', `/short-links/${url![1]}`).expect(200);
    expect(target.body.path).toMatch(/^\/invoices\/[0-9a-f-]{36}\./);
    const page = await sf('get', target.body.path as string).expect(200);
    expect(page.body).toMatchObject({ number: draft.body.number, total: 50000 });

    // Sending again reuses the same short link; a draft without a mobile sends email only.
    await ctx
      .http()
      .post(`${admin}/draft-orders/${draft.body.id}/send-invoice`)
      .set(auth)
      .send({})
      .expect(200);
    await drain();
    expect(gateway.sent[1]!.text).toContain(url![0]);
    const { phone: _phone, ...noPhone } = body.shippingAddress;
    const silent = await ctx
      .http()
      .post(`${admin}/draft-orders`)
      .set(auth)
      .send({ ...body, shippingAddress: noPhone })
      .expect(201);
    await ctx
      .http()
      .post(`${admin}/draft-orders/${silent.body.id}/send-invoice`)
      .set(auth)
      .send({})
      .expect(200);
    await drain();
    expect(gateway.sent).toHaveLength(2);
  });

  it('sends a test message, gives a pairing code and disconnects', async () => {
    const { store, auth, admin, placeOrder, link } = await codStore();
    const started = await ctx.http().post(`${admin}/whatsapp/connect`).set(auth).expect(200);
    expect(started.body.state).toBe('scan');
    const code = await ctx
      .http()
      .post(`${admin}/whatsapp/pairing-code`)
      .set(auth)
      .send({ phone: '98123 45678' })
      .expect(200);
    expect(code.body).toEqual({ code: 'ABCD1234' });
    // Not linked yet: no test message.
    await ctx
      .http()
      .post(`${admin}/whatsapp/test`)
      .set(auth)
      .send({ phone: '9812345678' })
      .expect(409);

    const sessionId = await link();
    await ctx
      .http()
      .post(`${admin}/whatsapp/test`)
      .set(auth)
      .send({ phone: '9811111111' })
      .expect(204);
    expect(gateway.sent).toHaveLength(1);
    expect(gateway.sent[0]).toMatchObject({ phone: '919811111111' });
    expect(gateway.sent[0]!.text).toContain('test message');

    await placeOrder();
    await ctx.http().delete(`${admin}/whatsapp`).set(auth).expect(204);
    expect(gateway.removed).toEqual([sessionId]);
    expect(await ctx.platform.storeWhatsappLink.count({ where: { storeId: store.id } })).toBe(0);
    // The waiting confirmation is dropped, not sent from a number that is gone.
    await drain();
    expect(gateway.sent).toHaveLength(1);
    const after = await ctx.http().get(`${admin}/whatsapp`).set(auth).expect(200);
    expect(after.body).toMatchObject({ state: 'not_connected', phone: null });
  });

  it('is a paid Pro feature: no linking on Standard or during the trial, and no sending after a downgrade', async () => {
    const standard = await codStore({ plan: 'standard' });
    const onStandard = await ctx.http().get(`${standard.admin}/whatsapp`).set(standard.auth);
    expect(onStandard.body).toMatchObject({ access: 'upgrade', state: 'not_connected' });
    const refused = await ctx
      .http()
      .post(`${standard.admin}/whatsapp/connect`)
      .set(standard.auth)
      .expect(402);
    expect(refused.body).toMatchObject({ code: 'feature_not_in_plan' });

    const trial = await codStore({ paid: false });
    const onTrial = await ctx.http().get(`${trial.admin}/whatsapp`).set(trial.auth).expect(200);
    expect(onTrial.body).toMatchObject({ access: 'trial' });
    const waiting = await ctx
      .http()
      .post(`${trial.admin}/whatsapp/connect`)
      .set(trial.auth)
      .expect(402);
    expect(waiting.body).toMatchObject({ code: 'feature_needs_paid_subscription' });
    expect(gateway.sessions.size).toBe(0);

    // A paid Pro store links, then moves down to Standard: the link stays but nothing goes out.
    const paid = await codStore();
    await paid.link();
    await usePlan(ctx, paid.store.id, 'standard');
    const { row } = await paid.placeOrder();
    await drain();
    expect(gateway.sent).toHaveLength(0);
    const info = await ctx
      .http()
      .get(`${paid.admin}/whatsapp/orders/${row.id}`)
      .set(paid.auth)
      .expect(200);
    expect(info.body).toMatchObject({ ready: false });
    await ctx
      .http()
      .post(`${paid.admin}/whatsapp/orders/${row.id}`)
      .set(paid.auth)
      .send({ kind: 'order_confirmed' })
      .expect(402);
    await ctx
      .http()
      .post(`${paid.admin}/whatsapp/test`)
      .set(paid.auth)
      .send({ phone: '9812345678' })
      .expect(402);
    // Disconnecting always works, and back on Pro the messages flow again.
    await usePlan(ctx, paid.store.id, 'pro');
    await paid.placeOrder();
    await drain();
    expect(gateway.sent).toHaveLength(1);
    await usePlan(ctx, paid.store.id, 'standard');
    await ctx.http().delete(`${paid.admin}/whatsapp`).set(paid.auth).expect(204);
  });

  it('keeps one store away from another store’s WhatsApp and says so when the platform has no gateway', async () => {
    const a = await codStore();
    const b = await codStore();
    await a.link();
    const { row } = await a.placeOrder();
    await ctx.http().get(`${a.admin}/whatsapp`).set(b.auth).expect(404);
    await ctx.http().delete(`${a.admin}/whatsapp`).set(b.auth).expect(404);
    await ctx.http().get(`${b.admin}/whatsapp/orders/${row.id}`).set(b.auth).expect(404);
    await ctx
      .http()
      .post(`${b.admin}/whatsapp/orders/${row.id}`)
      .set(b.auth)
      .send({ kind: 'order_confirmed' })
      .expect(409);
    const log = await ctx.http().get(`${b.admin}/whatsapp/messages`).set(b.auth).expect(200);
    expect(log.body).toEqual([]);
    await ctx.http().get(`${a.admin}/whatsapp`).expect(401);

    gateway.configured = false;
    const off = await ctx.http().get(`${b.admin}/whatsapp`).set(b.auth).expect(200);
    expect(off.body).toMatchObject({ available: false, state: 'not_connected' });
    await ctx.http().post(`${b.admin}/whatsapp/connect`).set(b.auth).expect(503);
  });
});
