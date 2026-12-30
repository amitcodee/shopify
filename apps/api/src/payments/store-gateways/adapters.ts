import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from 'node:crypto';
import type { IncomingHttpHeaders } from 'node:http';
import { currencyDigits, type GatewayMode, type StoreGatewayId } from '@repo/contracts';
import Stripe from 'stripe';
import {
  type CreatedPayment,
  type CreatePaymentInput,
  InvalidWebhookError,
  type PaymentProvider,
  type RefundRequest,
  type RefundResult,
  type WebhookOutcome,
} from '../payment-provider.js';
import { headerValue, type FetchLike, RazorpayClient } from '../razorpay/razorpay-client.js';
import { RazorpayPaymentProvider } from '../razorpay/razorpay-payment.provider.js';
import { StripePaymentProvider } from '../stripe-payment.provider.js';

/** `destinationAccountId` of payments that settle directly in the merchant's own account. */
export const OWN_ACCOUNT = 'own';
const OWN_PREFIX = 'own_';

/** Payment.provider for a store-owned gateway; test keys are named apart from live ones. */
export function ownProviderName(id: StoreGatewayId, mode: GatewayMode): string {
  return `${OWN_PREFIX}${id}${mode === 'test' ? '_test' : ''}`;
}

export function parseOwnProviderName(name: string): StoreGatewayId | null {
  if (!name.startsWith(OWN_PREFIX)) return null;
  return name.slice(OWN_PREFIX.length).replace(/_test$/, '') as StoreGatewayId;
}

/** The merchant's keys were refused, as opposed to the gateway being unreachable. */
export class GatewayKeysRejectedError extends Error {}

/** The fields of an auto-submitting page that posts the shopper to a gateway. */
export interface PayForm {
  action: string;
  fields: Record<string, string>;
}

export interface PayFormInput {
  reference: string;
  amount: number;
  currency: string;
  orderId: string;
  orderNumber: number;
  email: string;
  name: string;
  phone: string;
}

export interface GatewayReturn {
  query: Record<string, string>;
  rawBody: Buffer | undefined;
}

/** A gateway running on a merchant's own keys. */
export interface StoreGatewayAdapter extends PaymentProvider {
  /** Proves the keys work with a harmless call; throws GatewayKeysRejectedError if they do not. */
  verify(): Promise<void>;
  /** Gateways that post the shopper's browser to their page build that form here. */
  payForm?(input: PayFormInput): PayForm | Promise<PayForm>;
  /** Gateways that report the result on the shopper's return handle it here. */
  completeReturn?(input: GatewayReturn): Promise<WebhookOutcome>;
  /** Asks the gateway where a refund it accepted as pending stands now. */
  refundStatus?(refund: RefundLookup): Promise<RefundState>;
  /**
   * Asks the gateway whether a payment that is still pending here was paid: the safety net for
   * a webhook that is not set up or never arrived. Null when the gateway has nothing to say yet.
   */
  paymentStatus?(payment: PaymentLookup): Promise<WebhookOutcome | null>;
}

export interface PaymentLookup {
  /** What createPayment() returned as providerRef. */
  providerRef: string;
  amount: number;
  currency: string;
}

export type RefundState = 'SUCCEEDED' | 'FAILED' | 'PENDING';

export interface RefundLookup {
  /** What refund() returned as providerRef (the gateway's refund id where it has one). */
  refundRef: string;
  /** The key refund() was called with ("refund-<id>"); some gateways name refunds by it. */
  idempotencyKey: string;
  /** The payment's providerRef and providerPaymentId. */
  providerRef: string;
  providerPaymentId: string | null;
}

/** The refund id we derive from the idempotency key for gateways that take our own id. */
export function ownRefundId(idempotencyKey: string, length: number): string {
  return createHash('sha256').update(idempotencyKey).digest('hex').slice(0, length);
}

export interface AdapterContext {
  storeId: string;
  name: string;
  mode: GatewayMode;
  credentials: Record<string, string>;
  /** Public API addresses for this store and gateway. */
  urls: { returnUrl: string; payUrl: (reference: string) => string };
  fetch: FetchLike;
}

const request = (ctx: AdapterContext, url: string, init: RequestInit) =>
  ctx.fetch(url, { ...init, signal: AbortSignal.timeout(20_000) });

/** Minor units as the decimal string gateways expect ("1234.50"). */
export function decimalAmount(amount: number, currency: string): string {
  const digits = currencyDigits(currency);
  return (amount / 10 ** digits).toFixed(digits);
}

/** A decimal string back to minor units, without float rounding drift. */
export function minorAmount(value: unknown, currency: string): number {
  return Math.round(Number(value) * 10 ** currencyDigits(currency));
}

/** A gateway field as text: only strings and numbers count. */
function textOf(value: unknown): string {
  return typeof value === 'string' || typeof value === 'number' ? String(value) : '';
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

// ── Razorpay and Stripe: the platform adapters without the Connect/Route split ───

class OwnRazorpay implements StoreGatewayAdapter {
  private readonly client: RazorpayClient;
  private readonly inner: RazorpayPaymentProvider;
  readonly name: string;

  constructor(ctx: AdapterContext) {
    this.name = ctx.name;
    this.client = new RazorpayClient(
      ctx.credentials.keyId ?? '',
      ctx.credentials.keySecret ?? '',
      ctx.fetch,
    );
    this.inner = new RazorpayPaymentProvider(this.client, ctx.credentials.webhookSecret ?? '');
  }

  async verify(): Promise<void> {
    try {
      await this.client.request('GET', '/v1/payments?count=1');
    } catch (error) {
      if ((error as { status?: number }).status === 401) {
        throw new GatewayKeysRejectedError('Razorpay did not accept this key ID and secret.');
      }
      throw error;
    }
  }

  createPayment(input: CreatePaymentInput): Promise<CreatedPayment> {
    return this.inner.createPayment(input);
  }

  parseWebhook(rawBody: Buffer, headers: IncomingHttpHeaders): WebhookOutcome {
    return this.inner.parseWebhook(rawBody, headers);
  }

  refund(request_: RefundRequest): Promise<RefundResult> {
    return this.inner.refund({ ...request_, reverseTransfer: false });
  }

  /** The payment link itself says whether it was paid, and by which payment. */
  async paymentStatus(payment: PaymentLookup): Promise<WebhookOutcome | null> {
    const link = await this.client.request<{
      id: string;
      status?: string;
      amount_paid?: number;
      currency?: string;
      payments?: { payment_id?: string; status?: string }[] | null;
    }>('GET', `/v1/payment_links/${encodeURIComponent(payment.providerRef)}`);
    const type = `razorpay.link.${link.status ?? 'unknown'}`;
    if (link.status === 'paid') {
      const paid = link.payments?.find((p) => p.status === 'captured') ?? link.payments?.[0];
      return {
        kind: 'payment_succeeded',
        eventId: `check:${link.id}:paid`,
        type,
        providerRef: link.id,
        providerPaymentId: paid?.payment_id ?? null,
        amount: link.amount_paid ?? 0,
        currency: (link.currency ?? payment.currency).toUpperCase(),
      };
    }
    if (link.status === 'cancelled' || link.status === 'expired') {
      return {
        kind: 'payment_failed',
        eventId: `check:${link.id}:${link.status}`,
        type,
        providerRef: link.id,
      };
    }
    return null;
  }

  async refundStatus(refund: RefundLookup): Promise<RefundState> {
    const found = await this.client.request<{ status?: string }>(
      'GET',
      `/v1/refunds/${encodeURIComponent(refund.refundRef)}`,
    );
    return found.status === 'processed'
      ? 'SUCCEEDED'
      : found.status === 'failed'
        ? 'FAILED'
        : 'PENDING';
  }
}

class OwnStripe implements StoreGatewayAdapter {
  private readonly stripe: Stripe;
  private readonly inner: StripePaymentProvider;
  readonly name: string;

  constructor(ctx: AdapterContext) {
    this.name = ctx.name;
    this.stripe = new Stripe(ctx.credentials.secretKey ?? '');
    this.inner = new StripePaymentProvider(this.stripe, ctx.credentials.webhookSecret ?? '');
  }

  async verify(): Promise<void> {
    try {
      await this.stripe.balance.retrieve();
    } catch (error) {
      if (error instanceof Stripe.errors.StripeAuthenticationError) {
        throw new GatewayKeysRejectedError('Stripe did not accept this secret key.');
      }
      throw error;
    }
  }

  createPayment(input: CreatePaymentInput): Promise<CreatedPayment> {
    return this.inner.createPayment(input);
  }

  parseWebhook(rawBody: Buffer, headers: IncomingHttpHeaders): WebhookOutcome {
    return this.inner.parseWebhook(rawBody, headers);
  }

  refund(request_: RefundRequest): Promise<RefundResult> {
    return this.inner.refund({ ...request_, reverseTransfer: false });
  }

  /** The Checkout Session says whether it was paid. */
  async paymentStatus(payment: PaymentLookup): Promise<WebhookOutcome | null> {
    const session = await this.stripe.checkout.sessions.retrieve(payment.providerRef);
    if (session.payment_status === 'paid') {
      return {
        kind: 'payment_succeeded',
        eventId: `check:${session.id}:paid`,
        type: 'stripe.session.paid',
        providerRef: session.id,
        providerPaymentId:
          typeof session.payment_intent === 'string'
            ? session.payment_intent
            : (session.payment_intent?.id ?? null),
        amount: session.amount_total ?? 0,
        currency: (session.currency ?? '').toUpperCase(),
      };
    }
    if (session.status === 'expired') {
      return {
        kind: 'payment_failed',
        eventId: `check:${session.id}:expired`,
        type: 'stripe.session.expired',
        providerRef: session.id,
      };
    }
    return null;
  }

  async refundStatus(refund: RefundLookup): Promise<RefundState> {
    const found = await this.stripe.refunds.retrieve(refund.refundRef);
    return found.status === 'succeeded'
      ? 'SUCCEEDED'
      : found.status === 'failed' || found.status === 'canceled'
        ? 'FAILED'
        : 'PENDING';
  }
}

// ── PayU India: browser form post with SHA-512 hashes ────────────────────────────

const PAYU_PRODUCT_INFO = 'Store order';

export class PayuAdapter implements StoreGatewayAdapter {
  readonly name: string;
  private readonly key: string;
  private readonly salt: string;

  constructor(private readonly ctx: AdapterContext) {
    this.name = ctx.name;
    this.key = ctx.credentials.merchantKey ?? '';
    this.salt = ctx.credentials.merchantSalt ?? '';
  }

  private get host(): string {
    return this.ctx.mode === 'test' ? 'https://test.payu.in' : 'https://secure.payu.in';
  }

  private get infoHost(): string {
    return this.ctx.mode === 'test' ? 'https://test.payu.in' : 'https://info.payu.in';
  }

  private command(command: string, var1: string, extra: Record<string, string> = {}) {
    const hash = createHash('sha512')
      .update(`${this.key}|${command}|${var1}|${this.salt}`)
      .digest('hex');
    return request(this.ctx, `${this.infoHost}/merchant/postservice.php?form=2`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ key: this.key, command, var1, hash, ...extra }).toString(),
    });
  }

  async verify(): Promise<void> {
    // Looking up a transaction that cannot exist: bad keys get a hash or key error instead.
    const response = await this.command(
      'verify_payment',
      `check-${randomBytes(6).toString('hex')}`,
    );
    const text = await response.text();
    if (!response.ok) throw new Error(`PayU answered ${response.status}`);
    if (/invalid hash|invalid key|checksum|hash mismatch/i.test(text)) {
      throw new GatewayKeysRejectedError('PayU did not accept this merchant key and salt.');
    }
  }

  createPayment(input: CreatePaymentInput): Promise<CreatedPayment> {
    // PayU limits txnid to 25 characters. Each attempt needs its own.
    const reference = randomBytes(12).toString('hex');
    return Promise.resolve({
      providerRef: reference,
      checkoutUrl: this.ctx.urls.payUrl(reference),
      returnUrl: input.successUrl,
    });
  }

  payForm(input: PayFormInput): PayForm {
    const amount = decimalAmount(input.amount, input.currency);
    const firstname = input.name.split(/\s+/)[0] ?? input.name;
    const udf1 = input.orderId;
    const hash = createHash('sha512')
      .update(
        [
          this.key,
          input.reference,
          amount,
          PAYU_PRODUCT_INFO,
          firstname,
          input.email,
          udf1,
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          this.salt,
        ].join('|'),
      )
      .digest('hex');
    return {
      action: `${this.host}/_payment`,
      fields: {
        key: this.key,
        txnid: input.reference,
        amount,
        productinfo: PAYU_PRODUCT_INFO,
        firstname,
        email: input.email,
        phone: input.phone,
        udf1,
        surl: this.ctx.urls.returnUrl,
        furl: this.ctx.urls.returnUrl,
        hash,
      },
    };
  }

  /** The return post and the server-to-server webhook carry the same signed fields. */
  private outcome(rawBody: Buffer | undefined): WebhookOutcome {
    if (!rawBody) throw new InvalidWebhookError('Missing PayU fields');
    const text = rawBody.toString('utf8');
    const fields: Record<string, string> = text.trimStart().startsWith('{')
      ? (JSON.parse(text) as Record<string, string>)
      : Object.fromEntries(new URLSearchParams(text));
    const get = (name: string) => String(fields[name] ?? '');
    const reversed = [
      this.salt,
      get('status'),
      '',
      '',
      '',
      '',
      '',
      get('udf5'),
      get('udf4'),
      get('udf3'),
      get('udf2'),
      get('udf1'),
      get('email'),
      get('firstname'),
      get('productinfo'),
      get('amount'),
      get('txnid'),
      this.key,
    ].join('|');
    const charges = get('additionalCharges');
    const expected = createHash('sha512')
      .update(charges ? `${charges}|${reversed}` : reversed)
      .digest('hex');
    if (get('key') !== this.key || !safeEqual(expected, get('hash').toLowerCase())) {
      throw new InvalidWebhookError('Invalid PayU hash');
    }
    const status = get('status').toLowerCase();
    const type = `payu.${status}`;
    const eventId = `${get('mihpayid') || get('txnid')}:${status}`;
    if (status === 'success') {
      return {
        kind: 'payment_succeeded',
        eventId,
        type,
        providerRef: get('txnid'),
        providerPaymentId: get('mihpayid') || null,
        amount: minorAmount(get('amount'), 'INR'),
        currency: 'INR',
      };
    }
    if (status === 'failure' || status === 'failed' || status === 'cancel') {
      return { kind: 'payment_failed', eventId, type, providerRef: get('txnid') };
    }
    return { kind: 'ignored', eventId, type };
  }

  parseWebhook(rawBody: Buffer): WebhookOutcome {
    return this.outcome(rawBody);
  }

  completeReturn(input: GatewayReturn): Promise<WebhookOutcome> {
    return Promise.resolve(this.outcome(input.rawBody));
  }

  async refund(refund: RefundRequest): Promise<RefundResult> {
    if (!refund.providerPaymentId) throw new Error('Missing PayU payment id for refund');
    const token = createHash('sha256').update(refund.idempotencyKey).digest('hex').slice(0, 23);
    const response = await this.command('cancel_refund_transaction', refund.providerPaymentId, {
      var2: token,
      var3: decimalAmount(refund.amount, refund.currency),
    });
    if (!response.ok) throw new Error(`PayU refund answered ${response.status}`);
    const body = (await response.json()) as { status?: number; request_id?: string; msg?: string };
    if (Number(body.status) !== 1) throw new Error(`PayU refused the refund: ${body.msg ?? ''}`);
    return { providerRef: body.request_id ?? token, status: 'PENDING' };
  }

  /** verify_payment by our txnid: PayU's own record of the transaction. */
  async paymentStatus(payment: PaymentLookup): Promise<WebhookOutcome | null> {
    const response = await this.command('verify_payment', payment.providerRef);
    if (!response.ok) throw new Error(`PayU answered ${response.status}`);
    const body = (await response.json()) as {
      transaction_details?: Record<string, Record<string, unknown> | undefined>;
    };
    const found = body.transaction_details?.[payment.providerRef];
    const status = textOf(found?.status).toLowerCase();
    if (!found || status !== 'success') return null;
    const paymentId = textOf(found.mihpayid) || null;
    return {
      kind: 'payment_succeeded',
      eventId: `${paymentId ?? payment.providerRef}:success`,
      type: 'payu.verify.success',
      providerRef: payment.providerRef,
      providerPaymentId: paymentId,
      amount: minorAmount(found.transaction_amount ?? found.amt ?? 0, 'INR'),
      currency: 'INR',
    };
  }

  /** check_action_status by the request id PayU gave the refund. */
  async refundStatus(refund: RefundLookup): Promise<RefundState> {
    const response = await this.command('check_action_status', refund.refundRef);
    if (!response.ok) throw new Error(`PayU answered ${response.status}`);
    const body = (await response.json()) as { transaction_details?: Record<string, unknown> };
    // The entry is either { status } or keyed once more by PayU's transaction id.
    const entry = body.transaction_details?.[refund.refundRef];
    const pick = (value: unknown): string =>
      value && typeof value === 'object' && 'status' in value ? String(value.status) : '';
    const status = (
      pick(entry) || (entry && typeof entry === 'object' ? pick(Object.values(entry)[0]) : '')
    ).toLowerCase();
    if (status === 'success') return 'SUCCEEDED';
    if (status === 'failure' || status === 'failed' || status === 'cancelled') return 'FAILED';
    return 'PENDING';
  }
}

// ── Cashfree: payment links, signed webhooks ─────────────────────────────────────

const CASHFREE_VERSION = '2023-08-01';

export class CashfreeAdapter implements StoreGatewayAdapter {
  readonly name: string;

  constructor(private readonly ctx: AdapterContext) {
    this.name = ctx.name;
  }

  private call(method: string, path: string, body?: unknown) {
    const base =
      this.ctx.mode === 'test' ? 'https://sandbox.cashfree.com/pg' : 'https://api.cashfree.com/pg';
    return request(this.ctx, `${base}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'x-api-version': CASHFREE_VERSION,
        'x-client-id': this.ctx.credentials.appId ?? '',
        'x-client-secret': this.ctx.credentials.secretKey ?? '',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  async verify(): Promise<void> {
    // A link that cannot exist: working keys get 404, bad keys get 401 or 403.
    const response = await this.call('GET', `/links/check-${randomBytes(6).toString('hex')}`);
    if (response.status === 401 || response.status === 403) {
      throw new GatewayKeysRejectedError('Cashfree did not accept this app ID and secret key.');
    }
    if (response.status >= 500) throw new Error(`Cashfree answered ${response.status}`);
  }

  async createPayment(input: CreatePaymentInput): Promise<CreatedPayment> {
    const linkId = randomBytes(16).toString('hex');
    const response = await this.call('POST', '/links', {
      link_id: linkId,
      link_amount: Number(decimalAmount(input.amount, input.currency)),
      link_currency: input.currency,
      link_purpose: `Order #${input.orderNumber}`,
      customer_details: {
        customer_email: input.email,
        customer_phone: input.phone ?? '',
        ...(input.customerName ? { customer_name: input.customerName } : {}),
      },
      link_notify: { send_email: false, send_sms: false },
      link_meta: { return_url: input.successUrl },
      link_notes: { orderId: input.orderId },
    });
    const body = (await response.json()) as { link_url?: string; message?: string };
    if (!response.ok || !body.link_url) {
      throw new Error(`Cashfree link failed (${response.status}): ${body.message ?? ''}`);
    }
    return { providerRef: linkId, checkoutUrl: body.link_url };
  }

  parseWebhook(rawBody: Buffer, headers: IncomingHttpHeaders): WebhookOutcome {
    const timestamp = headerValue(headers['x-webhook-timestamp']) ?? '';
    const signature = headerValue(headers['x-webhook-signature']) ?? '';
    const expected = createHmac('sha256', this.ctx.credentials.secretKey ?? '')
      .update(`${timestamp}${rawBody.toString('utf8')}`)
      .digest('base64');
    if (!safeEqual(expected, signature))
      throw new InvalidWebhookError('Invalid Cashfree signature');

    const event = JSON.parse(rawBody.toString('utf8')) as {
      type?: string;
      data?: {
        link_id?: string;
        link_status?: string;
        link_amount_paid?: number;
        link_currency?: string;
        order?: { order_id?: string; transaction_id?: number | string };
      };
    };
    const type = event.type ?? 'unknown';
    const data = event.data;
    const eventId = `sha256:${createHash('sha256').update(rawBody).digest('hex')}`;
    if (type !== 'PAYMENT_LINK_EVENT' || !data?.link_id) return { kind: 'ignored', eventId, type };
    if (data.link_status === 'PAID') {
      const currency = (data.link_currency ?? '').toUpperCase();
      return {
        kind: 'payment_succeeded',
        eventId,
        type,
        providerRef: data.link_id,
        providerPaymentId: data.order?.order_id ?? null,
        amount: minorAmount(data.link_amount_paid ?? 0, currency || 'INR'),
        currency,
      };
    }
    if (data.link_status === 'EXPIRED' || data.link_status === 'CANCELLED') {
      return { kind: 'payment_failed', eventId, type, providerRef: data.link_id };
    }
    return { kind: 'ignored', eventId, type };
  }

  /** The payment link says whether it was paid; its paid order is what refunds go against. */
  async paymentStatus(payment: PaymentLookup): Promise<WebhookOutcome | null> {
    const id = encodeURIComponent(payment.providerRef);
    const response = await this.call('GET', `/links/${id}`);
    if (!response.ok) throw new Error(`Cashfree answered ${response.status}`);
    const link = (await response.json()) as {
      link_status?: string;
      link_amount_paid?: number;
      link_currency?: string;
    };
    const type = `cashfree.link.${(link.link_status ?? 'unknown').toLowerCase()}`;
    if (link.link_status === 'PAID') {
      const orders = await this.call('GET', `/links/${id}/orders`);
      const list: unknown = orders.ok ? await orders.json() : [];
      const paid = (
        Array.isArray(list) ? (list as { order_id?: string; order_status?: string }[]) : []
      ).find((o) => o.order_status === 'PAID');
      const currency = (link.link_currency ?? payment.currency).toUpperCase();
      return {
        kind: 'payment_succeeded',
        eventId: `check:${payment.providerRef}:paid`,
        type,
        providerRef: payment.providerRef,
        providerPaymentId: paid?.order_id ?? null,
        amount: minorAmount(link.link_amount_paid ?? 0, currency),
        currency,
      };
    }
    if (link.link_status === 'EXPIRED' || link.link_status === 'CANCELLED') {
      return {
        kind: 'payment_failed',
        eventId: `check:${payment.providerRef}:${link.link_status.toLowerCase()}`,
        type,
        providerRef: payment.providerRef,
      };
    }
    return null;
  }

  async refund(refund: RefundRequest): Promise<RefundResult> {
    if (!refund.providerPaymentId) throw new Error('Missing Cashfree order id for refund');
    const refundId = createHash('sha256').update(refund.idempotencyKey).digest('hex').slice(0, 40);
    const response = await this.call(
      'POST',
      `/orders/${encodeURIComponent(refund.providerPaymentId)}/refunds`,
      {
        refund_amount: Number(decimalAmount(refund.amount, refund.currency)),
        refund_id: refundId,
      },
    );
    const body = (await response.json()) as { refund_status?: string; message?: string };
    if (!response.ok) throw new Error(`Cashfree refund failed: ${body.message ?? ''}`);
    const status =
      body.refund_status === 'SUCCESS'
        ? 'SUCCEEDED'
        : body.refund_status === 'CANCELLED'
          ? 'FAILED'
          : 'PENDING';
    return { providerRef: refundId, status };
  }

  async refundStatus(refund: RefundLookup): Promise<RefundState> {
    if (!refund.providerPaymentId) return 'PENDING';
    const response = await this.call(
      'GET',
      `/orders/${encodeURIComponent(refund.providerPaymentId)}/refunds/${encodeURIComponent(refund.refundRef)}`,
    );
    if (!response.ok) throw new Error(`Cashfree answered ${response.status}`);
    const body = (await response.json()) as { refund_status?: string };
    return body.refund_status === 'SUCCESS'
      ? 'SUCCEEDED'
      : body.refund_status === 'CANCELLED'
        ? 'FAILED'
        : 'PENDING';
  }
}

// ── PayPal: orders are captured server-side when the shopper returns ─────────────

interface PaypalOrder {
  id: string;
  status: string;
  links?: { rel: string; href: string }[];
  purchase_units?: {
    payments?: {
      captures?: { id: string; status: string; amount: { value: string; currency_code: string } }[];
    };
  }[];
}

export class PaypalAdapter implements StoreGatewayAdapter {
  readonly name: string;

  constructor(private readonly ctx: AdapterContext) {
    this.name = ctx.name;
  }

  private get base(): string {
    return this.ctx.mode === 'test'
      ? 'https://api-m.sandbox.paypal.com'
      : 'https://api-m.paypal.com';
  }

  private async token(): Promise<string> {
    const basic = Buffer.from(
      `${this.ctx.credentials.clientId ?? ''}:${this.ctx.credentials.clientSecret ?? ''}`,
    ).toString('base64');
    const response = await request(this.ctx, `${this.base}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basic}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
    });
    if (response.status === 401) {
      throw new GatewayKeysRejectedError('PayPal did not accept this client ID and secret.');
    }
    if (!response.ok) throw new Error(`PayPal answered ${response.status}`);
    return ((await response.json()) as { access_token: string }).access_token;
  }

  private async call<T>(
    method: string,
    path: string,
    body?: unknown,
    requestId?: string,
  ): Promise<T> {
    const response = await request(this.ctx, `${this.base}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${await this.token()}`,
        'Content-Type': 'application/json',
        ...(requestId ? { 'PayPal-Request-Id': requestId } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const json = (await response.json()) as T & { message?: string };
    if (!response.ok) throw new Error(`PayPal ${response.status}: ${json.message ?? ''}`);
    return json;
  }

  async verify(): Promise<void> {
    await this.token();
  }

  async createPayment(input: CreatePaymentInput): Promise<CreatedPayment> {
    const order = await this.call<PaypalOrder>(
      'POST',
      '/v2/checkout/orders',
      {
        intent: 'CAPTURE',
        purchase_units: [
          {
            custom_id: input.orderId,
            description: `Order #${input.orderNumber}`,
            amount: {
              currency_code: input.currency,
              value: decimalAmount(input.amount, input.currency),
            },
          },
        ],
        application_context: {
          user_action: 'PAY_NOW',
          shipping_preference: 'NO_SHIPPING',
          return_url: this.ctx.urls.returnUrl,
          cancel_url: input.cancelUrl,
        },
      },
      input.idempotencyKey,
    );
    const approve = order.links?.find((l) => l.rel === 'approve' || l.rel === 'payer-action');
    if (!approve) throw new Error('PayPal did not return an approval link');
    return { providerRef: order.id, checkoutUrl: approve.href, returnUrl: input.successUrl };
  }

  /** No webhook is needed: the capture below is a server-to-server call we make ourselves. */
  parseWebhook(): WebhookOutcome {
    throw new InvalidWebhookError('PayPal payments are confirmed when the shopper returns');
  }

  async completeReturn(input: GatewayReturn): Promise<WebhookOutcome> {
    const id = input.query.token;
    if (!id) throw new InvalidWebhookError('Missing PayPal order');
    const path = `/v2/checkout/orders/${encodeURIComponent(id)}`;
    let order = await this.call<PaypalOrder>('GET', path);
    if (order.status === 'APPROVED') {
      order = await this.call<PaypalOrder>('POST', `${path}/capture`, {}, `capture-${id}`);
    }
    const capture = order.purchase_units?.[0]?.payments?.captures?.[0];
    const type = `paypal.${order.status.toLowerCase()}`;
    if (order.status === 'COMPLETED' && capture) {
      const currency = capture.amount.currency_code;
      return {
        kind: 'payment_succeeded',
        eventId: `capture:${capture.id}`,
        type,
        providerRef: order.id,
        providerPaymentId: capture.id,
        amount: minorAmount(capture.amount.value, currency),
        currency,
      };
    }
    return { kind: 'ignored', eventId: `order:${order.id}:${order.status}`, type };
  }

  /** Same as the shopper's return: an approved order is captured, a completed one is paid. */
  paymentStatus(payment: PaymentLookup): Promise<WebhookOutcome | null> {
    return this.completeReturn({ query: { token: payment.providerRef }, rawBody: undefined });
  }

  async refund(refund: RefundRequest): Promise<RefundResult> {
    if (!refund.providerPaymentId) throw new Error('Missing PayPal capture id for refund');
    const result = await this.call<{ id: string; status: string }>(
      'POST',
      `/v2/payments/captures/${encodeURIComponent(refund.providerPaymentId)}/refund`,
      {
        amount: {
          value: decimalAmount(refund.amount, refund.currency),
          currency_code: refund.currency,
        },
      },
      refund.idempotencyKey,
    );
    const status =
      result.status === 'COMPLETED'
        ? 'SUCCEEDED'
        : result.status === 'FAILED' || result.status === 'CANCELLED'
          ? 'FAILED'
          : 'PENDING';
    return { providerRef: result.id, status };
  }

  async refundStatus(refund: RefundLookup): Promise<RefundState> {
    const found = await this.call<{ status: string }>(
      'GET',
      `/v2/payments/refunds/${encodeURIComponent(refund.refundRef)}`,
    );
    return found.status === 'COMPLETED'
      ? 'SUCCEEDED'
      : found.status === 'FAILED' || found.status === 'CANCELLED'
        ? 'FAILED'
        : 'PENDING';
  }
}

// ── PhonePe: standard checkout, re-read from PhonePe when the shopper returns ────

interface PhonepeOrderStatus {
  orderId?: string;
  state?: string;
  amount?: number;
  paymentDetails?: { transactionId?: string; state?: string }[];
}

export class PhonepeAdapter implements StoreGatewayAdapter {
  readonly name: string;

  constructor(private readonly ctx: AdapterContext) {
    this.name = ctx.name;
  }

  private get base(): string {
    return this.ctx.mode === 'test'
      ? 'https://api-preprod.phonepe.com/apis/pg-sandbox'
      : 'https://api.phonepe.com/apis/pg';
  }

  private get tokenUrl(): string {
    return this.ctx.mode === 'test'
      ? 'https://api-preprod.phonepe.com/apis/pg-sandbox/v1/oauth/token'
      : 'https://api.phonepe.com/apis/identity-manager/v1/oauth/token';
  }

  private async token(): Promise<string> {
    const response = await request(this.ctx, this.tokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: this.ctx.credentials.clientId ?? '',
        client_version: this.ctx.credentials.clientVersion ?? '',
        client_secret: this.ctx.credentials.clientSecret ?? '',
        grant_type: 'client_credentials',
      }).toString(),
    });
    if (response.status === 400 || response.status === 401 || response.status === 403) {
      throw new GatewayKeysRejectedError('PhonePe did not accept these client details.');
    }
    if (!response.ok) throw new Error(`PhonePe answered ${response.status}`);
    return ((await response.json()) as { access_token: string }).access_token;
  }

  private async call<T>(method: string, path: string, body?: unknown): Promise<T> {
    const response = await request(this.ctx, `${this.base}${path}`, {
      method,
      headers: {
        Authorization: `O-Bearer ${await this.token()}`,
        'Content-Type': 'application/json',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const json = (await response.json()) as T & { message?: string };
    if (!response.ok) throw new Error(`PhonePe ${response.status}: ${json.message ?? ''}`);
    return json;
  }

  async verify(): Promise<void> {
    await this.token();
  }

  async createPayment(input: CreatePaymentInput): Promise<CreatedPayment> {
    const reference = randomBytes(16).toString('hex');
    const created = await this.call<{ redirectUrl?: string }>('POST', '/checkout/v2/pay', {
      merchantOrderId: reference,
      amount: input.amount,
      paymentFlow: {
        type: 'PG_CHECKOUT',
        message: `Order #${input.orderNumber}`,
        merchantUrls: { redirectUrl: `${this.ctx.urls.returnUrl}?reference=${reference}` },
      },
      metaInfo: { udf1: input.orderId },
    });
    if (!created.redirectUrl) throw new Error('PhonePe did not return a payment page');
    return {
      providerRef: reference,
      checkoutUrl: created.redirectUrl,
      returnUrl: input.successUrl,
    };
  }

  private outcome(reference: string, status: PhonepeOrderStatus, type: string): WebhookOutcome {
    const state = status.state ?? 'UNKNOWN';
    const eventId = `${reference}:${state}`;
    if (state === 'COMPLETED') {
      return {
        kind: 'payment_succeeded',
        eventId,
        type,
        providerRef: reference,
        providerPaymentId: status.paymentDetails?.[0]?.transactionId ?? status.orderId ?? null,
        amount: Number(status.amount ?? 0),
        currency: 'INR',
      };
    }
    if (state === 'FAILED')
      return { kind: 'payment_failed', eventId, type, providerRef: reference };
    return { kind: 'ignored', eventId, type };
  }

  /** PhonePe sends SHA-256 of "username:password", both chosen by the merchant. */
  parseWebhook(rawBody: Buffer, headers: IncomingHttpHeaders): WebhookOutcome {
    const { webhookUsername, webhookPassword } = this.ctx.credentials;
    if (!webhookUsername || !webhookPassword) {
      throw new InvalidWebhookError('PhonePe webhook details are not saved');
    }
    const expected = createHash('sha256')
      .update(`${webhookUsername}:${webhookPassword}`)
      .digest('hex');
    const given = (headerValue(headers.authorization) ?? '').replace(/^SHA256\s*/i, '');
    if (!safeEqual(expected, given.toLowerCase())) {
      throw new InvalidWebhookError('Invalid PhonePe webhook authorization');
    }
    const event = JSON.parse(rawBody.toString('utf8')) as {
      event?: string;
      payload?: PhonepeOrderStatus & { merchantOrderId?: string };
    };
    const reference = event.payload?.merchantOrderId;
    const type = event.event ?? 'unknown';
    if (!reference || !event.payload || !type.startsWith('checkout.order.')) {
      return {
        kind: 'ignored',
        eventId: `sha256:${createHash('sha256').update(rawBody).digest('hex')}`,
        type,
      };
    }
    return this.outcome(reference, event.payload, type);
  }

  /** The redirect itself proves nothing, so the result is read from PhonePe. */
  async completeReturn(input: GatewayReturn): Promise<WebhookOutcome> {
    const reference = input.query.reference;
    if (!reference) throw new InvalidWebhookError('Missing PhonePe order');
    const status = await this.call<PhonepeOrderStatus>(
      'GET',
      `/checkout/v2/order/${encodeURIComponent(reference)}/status`,
    );
    return this.outcome(reference, status, 'phonepe.return');
  }

  paymentStatus(payment: PaymentLookup): Promise<WebhookOutcome | null> {
    return this.completeReturn({ query: { reference: payment.providerRef }, rawBody: undefined });
  }

  async refund(refund: RefundRequest): Promise<RefundResult> {
    const merchantRefundId = createHash('sha256')
      .update(refund.idempotencyKey)
      .digest('hex')
      .slice(0, 40);
    const result = await this.call<{ refundId?: string; state?: string }>(
      'POST',
      '/payments/v2/refund',
      {
        merchantRefundId,
        originalMerchantOrderId: refund.providerRef,
        amount: refund.amount,
      },
    );
    const status =
      result.state === 'COMPLETED' ? 'SUCCEEDED' : result.state === 'FAILED' ? 'FAILED' : 'PENDING';
    return { providerRef: result.refundId ?? merchantRefundId, status };
  }

  /** Looked up by our merchantRefundId (derived from the same idempotency key). */
  async refundStatus(refund: RefundLookup): Promise<RefundState> {
    const found = await this.call<{ state?: string }>(
      'GET',
      `/payments/v2/refund/${encodeURIComponent(ownRefundId(refund.idempotencyKey, 40))}/status`,
    );
    return found.state === 'COMPLETED'
      ? 'SUCCEEDED'
      : found.state === 'FAILED'
        ? 'FAILED'
        : 'PENDING';
  }
}

// ── Paytm: initiate a transaction, post the shopper to Paytm, re-read the status ──

const PAYTM_IV = '@@@@&&&&####$$$$';

/** Paytm's checksum (PaytmChecksum): AES-128-CBC of sha256(params|salt) + salt. */
export function paytmSignature(params: string, merchantKey: string, salt?: string): string {
  const s = salt ?? randomBytes(3).toString('base64');
  const plain = `${createHash('sha256').update(`${params}|${s}`).digest('hex')}${s}`;
  const cipher = createCipheriv('aes-128-cbc', Buffer.from(merchantKey, 'utf8'), PAYTM_IV);
  return Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]).toString('base64');
}

export function paytmVerify(params: string, merchantKey: string, checksum: string): boolean {
  try {
    const decipher = createDecipheriv('aes-128-cbc', Buffer.from(merchantKey, 'utf8'), PAYTM_IV);
    const plain = Buffer.concat([
      decipher.update(Buffer.from(checksum, 'base64')),
      decipher.final(),
    ]).toString('utf8');
    const salt = plain.slice(-4);
    const expected = `${createHash('sha256').update(`${params}|${salt}`).digest('hex')}${salt}`;
    return safeEqual(expected, plain);
  } catch {
    return false;
  }
}

/** Form fields as Paytm signs them: values sorted by key, "|"-joined, "null" as empty. */
export function paytmFieldString(fields: Record<string, string>): string {
  return Object.keys(fields)
    .filter((key) => key !== 'CHECKSUMHASH')
    .sort()
    .map((key) => {
      const value = fields[key] ?? '';
      return value === 'null' ? '' : value;
    })
    .join('|');
}

interface PaytmResult {
  resultInfo?: { resultStatus?: string; resultCode?: string; resultMsg?: string };
}

export class PaytmAdapter implements StoreGatewayAdapter {
  readonly name: string;

  constructor(private readonly ctx: AdapterContext) {
    this.name = ctx.name;
  }

  private get host(): string {
    return this.ctx.mode === 'test'
      ? 'https://securestage.paytmpayments.com'
      : 'https://secure.paytmpayments.com';
  }

  private get mid(): string {
    return this.ctx.credentials.mid ?? '';
  }

  private get key(): string {
    return this.ctx.credentials.merchantKey ?? '';
  }

  private async call<T>(path: string, body: Record<string, unknown>): Promise<T & PaytmResult> {
    const signature = paytmSignature(JSON.stringify(body), this.key);
    const response = await request(this.ctx, `${this.host}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body, head: { signature } }),
    });
    if (!response.ok) throw new Error(`Paytm answered ${response.status}`);
    const json = (await response.json()) as { body?: T & PaytmResult };
    return json.body ?? ({} as T & PaytmResult);
  }

  async verify(): Promise<void> {
    if (Buffer.byteLength(this.key, 'utf8') !== 16) {
      throw new GatewayKeysRejectedError('A Paytm merchant key is 16 characters long.');
    }
    // An order that cannot exist: good keys get "not found", bad ones a checksum or MID error.
    const result = await this.call('/v3/order/status', {
      mid: this.mid,
      orderId: `check-${randomBytes(6).toString('hex')}`,
    });
    const message = `${result.resultInfo?.resultCode ?? ''} ${result.resultInfo?.resultMsg ?? ''}`;
    if (/checksum|invalid mid|mid is invalid|merchant/i.test(message)) {
      throw new GatewayKeysRejectedError('Paytm did not accept this MID and merchant key.');
    }
  }

  createPayment(input: CreatePaymentInput): Promise<CreatedPayment> {
    // A fresh Paytm order id per attempt (letters and digits, at most 50).
    const reference = randomBytes(16).toString('hex');
    return Promise.resolve({
      providerRef: reference,
      checkoutUrl: this.ctx.urls.payUrl(reference),
      returnUrl: input.successUrl,
    });
  }

  /** The transaction token lasts 15 minutes, so it is fetched each time the shopper is sent. */
  async payForm(input: PayFormInput): Promise<PayForm> {
    const custId = `C${createHash('sha256').update(input.email.toLowerCase()).digest('hex').slice(0, 32)}`;
    const initiated = await this.call<{ txnToken?: string }>(
      `/theia/api/v1/initiateTransaction?mid=${encodeURIComponent(this.mid)}&orderId=${encodeURIComponent(input.reference)}`,
      {
        requestType: 'Payment',
        mid: this.mid,
        websiteName:
          this.ctx.credentials.websiteName || (this.ctx.mode === 'test' ? 'WEBSTAGING' : 'DEFAULT'),
        orderId: input.reference,
        callbackUrl: `${this.ctx.urls.returnUrl}?reference=${input.reference}`,
        txnAmount: { value: decimalAmount(input.amount, input.currency), currency: 'INR' },
        userInfo: {
          custId,
          email: input.email,
          ...(input.phone ? { mobile: input.phone.replace(/\D/g, '').slice(-10) } : {}),
        },
      },
    );
    if (!initiated.txnToken) {
      throw new Error(`Paytm did not start the payment: ${initiated.resultInfo?.resultMsg ?? ''}`);
    }
    return {
      action: `${this.host}/theia/api/v1/showPaymentPage?mid=${encodeURIComponent(this.mid)}&orderId=${encodeURIComponent(input.reference)}`,
      fields: { mid: this.mid, orderId: input.reference, txnToken: initiated.txnToken },
    };
  }

  private outcome(
    reference: string,
    status: string,
    txnId: string,
    amount: string,
    type: string,
  ): WebhookOutcome {
    const eventId = `${txnId || reference}:${status}`;
    if (status === 'TXN_SUCCESS') {
      return {
        kind: 'payment_succeeded',
        eventId,
        type,
        providerRef: reference,
        providerPaymentId: txnId || null,
        amount: minorAmount(amount, 'INR'),
        currency: 'INR',
      };
    }
    if (status === 'TXN_FAILURE') {
      return { kind: 'payment_failed', eventId, type, providerRef: reference };
    }
    return { kind: 'ignored', eventId, type };
  }

  /** Paytm's server-to-server payment notification: signed form fields. */
  parseWebhook(rawBody: Buffer): WebhookOutcome {
    const fields = Object.fromEntries(new URLSearchParams(rawBody.toString('utf8')));
    const checksum = fields.CHECKSUMHASH ?? '';
    if (
      !checksum ||
      fields.MID !== this.mid ||
      !paytmVerify(paytmFieldString(fields), this.key, checksum)
    ) {
      throw new InvalidWebhookError('Invalid Paytm checksum');
    }
    return this.outcome(
      fields.ORDERID ?? '',
      fields.STATUS ?? '',
      fields.TXNID ?? '',
      fields.TXNAMOUNT ?? '0',
      `paytm.${(fields.STATUS ?? 'unknown').toLowerCase()}`,
    );
  }

  /** The posted callback is not trusted on its own: the result is read from Paytm. */
  async completeReturn(input: GatewayReturn): Promise<WebhookOutcome> {
    const reference = input.query.reference;
    if (!reference) throw new InvalidWebhookError('Missing Paytm order');
    const status = await this.call<{ txnId?: string; txnAmount?: string }>('/v3/order/status', {
      mid: this.mid,
      orderId: reference,
    });
    return this.outcome(
      reference,
      status.resultInfo?.resultStatus ?? '',
      status.txnId ?? '',
      status.txnAmount ?? '0',
      'paytm.return',
    );
  }

  paymentStatus(payment: PaymentLookup): Promise<WebhookOutcome | null> {
    return this.completeReturn({ query: { reference: payment.providerRef }, rawBody: undefined });
  }

  async refund(refund: RefundRequest): Promise<RefundResult> {
    if (!refund.providerPaymentId) throw new Error('Missing Paytm transaction id for refund');
    const refId = createHash('sha256').update(refund.idempotencyKey).digest('hex').slice(0, 40);
    const result = await this.call<{ refundId?: string }>('/refund/apply', {
      mid: this.mid,
      txnType: 'REFUND',
      orderId: refund.providerRef,
      txnId: refund.providerPaymentId,
      refId,
      refundAmount: decimalAmount(refund.amount, refund.currency),
    });
    const state = result.resultInfo?.resultStatus;
    if (state === 'TXN_FAILURE') {
      throw new Error(`Paytm refused the refund: ${result.resultInfo?.resultMsg ?? ''}`);
    }
    return {
      providerRef: result.refundId ?? refId,
      status: state === 'TXN_SUCCESS' ? 'SUCCEEDED' : 'PENDING',
    };
  }

  async refundStatus(refund: RefundLookup): Promise<RefundState> {
    const result = await this.call('/v2/refund/status', {
      mid: this.mid,
      orderId: refund.providerRef,
      refId: ownRefundId(refund.idempotencyKey, 40),
    });
    const state = result.resultInfo?.resultStatus;
    return state === 'TXN_SUCCESS' ? 'SUCCEEDED' : state === 'TXN_FAILURE' ? 'FAILED' : 'PENDING';
  }
}

// ── Easebuzz: server-created access key, SHA-512 hashes like PayU ────────────────

const EASEBUZZ_PRODUCT_INFO = 'Store order';
const EASEBUZZ_UDFS = 10;

export class EasebuzzAdapter implements StoreGatewayAdapter {
  readonly name: string;
  private readonly key: string;
  private readonly salt: string;

  constructor(private readonly ctx: AdapterContext) {
    this.name = ctx.name;
    this.key = ctx.credentials.merchantKey ?? '';
    this.salt = ctx.credentials.salt ?? '';
  }

  private get payHost(): string {
    return this.ctx.mode === 'test' ? 'https://testpay.easebuzz.in' : 'https://pay.easebuzz.in';
  }

  private get dashboardHost(): string {
    return this.ctx.mode === 'test'
      ? 'https://testdashboard.easebuzz.in'
      : 'https://dashboard.easebuzz.in';
  }

  private sha512(parts: string[]): string {
    return createHash('sha512').update(parts.join('|')).digest('hex');
  }

  /** Asks Easebuzz for a payment page key: key|txnid|amount|productinfo|firstname|email|udf1..10|salt. */
  private async initiate(fields: {
    txnid: string;
    amount: string;
    firstname: string;
    email: string;
    phone: string;
    udf1: string;
  }): Promise<{ status: number; data?: string; error_desc?: string }> {
    const udfs = [fields.udf1, ...Array<string>(EASEBUZZ_UDFS - 1).fill('')];
    const hash = this.sha512([
      this.key,
      fields.txnid,
      fields.amount,
      EASEBUZZ_PRODUCT_INFO,
      fields.firstname,
      fields.email,
      ...udfs,
      this.salt,
    ]);
    const response = await request(this.ctx, `${this.payHost}/payment/initiateLink`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: new URLSearchParams({
        key: this.key,
        txnid: fields.txnid,
        amount: fields.amount,
        productinfo: EASEBUZZ_PRODUCT_INFO,
        firstname: fields.firstname,
        email: fields.email,
        phone: fields.phone,
        udf1: fields.udf1,
        surl: this.ctx.urls.returnUrl,
        furl: this.ctx.urls.returnUrl,
        hash,
      }).toString(),
    });
    if (!response.ok) throw new Error(`Easebuzz answered ${response.status}`);
    return (await response.json()) as { status: number; data?: string; error_desc?: string };
  }

  async verify(): Promise<void> {
    // A page key for ₹1 that nobody opens: it expires unused. Bad keys are refused outright.
    const result = await this.initiate({
      txnid: `check${randomBytes(6).toString('hex')}`,
      amount: '1.00',
      firstname: 'Check',
      email: 'check@example.com',
      phone: '9999999999',
      udf1: '',
    });
    if (Number(result.status) !== 1) {
      const reason = String(result.error_desc ?? result.data ?? '').trim();
      throw new GatewayKeysRejectedError(
        `Easebuzz did not accept this merchant key and salt${reason ? `: ${reason}` : '.'}`,
      );
    }
  }

  async createPayment(input: CreatePaymentInput): Promise<CreatedPayment> {
    // Each attempt needs its own txnid; Easebuzz allows letters and digits.
    const reference = randomBytes(12).toString('hex');
    const result = await this.initiate({
      txnid: reference,
      amount: decimalAmount(input.amount, input.currency),
      firstname: (input.customerName ?? '').split(/\s+/)[0] || 'Customer',
      email: input.email,
      phone: (input.phone ?? '').replace(/\D/g, '').slice(-10),
      udf1: input.orderId,
    });
    if (Number(result.status) !== 1 || !result.data) {
      throw new Error(`Easebuzz refused the payment: ${result.error_desc ?? result.data ?? ''}`);
    }
    return {
      providerRef: reference,
      checkoutUrl: `${this.payHost}/pay/${encodeURIComponent(result.data)}`,
      returnUrl: input.successUrl,
    };
  }

  /** The return post and the webhook carry the same fields, signed in reverse with the salt. */
  private outcome(rawBody: Buffer | undefined): WebhookOutcome {
    if (!rawBody) throw new InvalidWebhookError('Missing Easebuzz fields');
    const text = rawBody.toString('utf8');
    const parsed: Record<string, unknown> = text.trimStart().startsWith('{')
      ? (JSON.parse(text) as Record<string, unknown>)
      : Object.fromEntries(new URLSearchParams(text));
    const get = (name: string) => {
      const value = parsed[name];
      return typeof value === 'string' || typeof value === 'number' ? String(value) : '';
    };
    const udfs = Array.from({ length: EASEBUZZ_UDFS }, (_, i) => get(`udf${EASEBUZZ_UDFS - i}`));
    const expected = this.sha512([
      this.salt,
      get('status'),
      ...udfs,
      get('email'),
      get('firstname'),
      get('productinfo'),
      get('amount'),
      get('txnid'),
      this.key,
    ]);
    if (get('key') !== this.key || !safeEqual(expected, get('hash').toLowerCase())) {
      throw new InvalidWebhookError('Invalid Easebuzz hash');
    }
    const status = get('status').toLowerCase();
    const type = `easebuzz.${status}`;
    const eventId = `${get('easepayid') || get('txnid')}:${status}`;
    if (status === 'success') {
      return {
        kind: 'payment_succeeded',
        eventId,
        type,
        providerRef: get('txnid'),
        providerPaymentId: get('easepayid') || null,
        amount: minorAmount(get('amount'), 'INR'),
        currency: 'INR',
      };
    }
    if (['failure', 'usercancelled', 'dropped', 'bounced'].includes(status)) {
      return { kind: 'payment_failed', eventId, type, providerRef: get('txnid') };
    }
    return { kind: 'ignored', eventId, type };
  }

  parseWebhook(rawBody: Buffer): WebhookOutcome {
    return this.outcome(rawBody);
  }

  completeReturn(input: GatewayReturn): Promise<WebhookOutcome> {
    return Promise.resolve(this.outcome(input.rawBody));
  }

  /** Transaction API v2.1 (key|txnid|salt): Easebuzz's own record of the transaction. */
  async paymentStatus(payment: PaymentLookup): Promise<WebhookOutcome | null> {
    const response = await request(this.ctx, `${this.dashboardHost}/transaction/v2.1/retrieve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body: new URLSearchParams({
        key: this.key,
        txnid: payment.providerRef,
        hash: this.sha512([this.key, payment.providerRef, this.salt]),
      }).toString(),
    });
    if (!response.ok) throw new Error(`Easebuzz answered ${response.status}`);
    const body = (await response.json()) as { status?: boolean; msg?: unknown };
    const entries = (Array.isArray(body.msg) ? body.msg : [body.msg]) as (
      Record<string, unknown> | undefined
    )[];
    const found = entries.find(
      (e) =>
        e &&
        typeof e === 'object' &&
        e.txnid === payment.providerRef &&
        textOf(e.status).toLowerCase() === 'success',
    );
    if (!body.status || !found) return null;
    const paymentId = textOf(found.easepayid) || null;
    return {
      kind: 'payment_succeeded',
      eventId: `${paymentId ?? payment.providerRef}:success`,
      type: 'easebuzz.retrieve.success',
      providerRef: payment.providerRef,
      providerPaymentId: paymentId,
      amount: minorAmount(found.amount ?? 0, 'INR'),
      currency: 'INR',
    };
  }

  /** Refund API v2: key|merchant_refund_id|easebuzz_id|refund_amount|salt. */
  async refund(refund: RefundRequest): Promise<RefundResult> {
    if (!refund.providerPaymentId) throw new Error('Missing Easebuzz payment id for refund');
    const refundId = ownRefundId(refund.idempotencyKey, 30);
    const amount = decimalAmount(refund.amount, refund.currency);
    const response = await request(this.ctx, `${this.dashboardHost}/transaction/v2/refund`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        key: this.key,
        merchant_refund_id: refundId,
        easebuzz_id: refund.providerPaymentId,
        refund_amount: amount,
        hash: this.sha512([this.key, refundId, refund.providerPaymentId, amount, this.salt]),
      }),
    });
    if (!response.ok) throw new Error(`Easebuzz refund answered ${response.status}`);
    const body = (await response.json()) as {
      status?: boolean | number;
      refund_id?: string;
      reason?: string;
    };
    if (body.status !== true && Number(body.status) !== 1) {
      throw new Error(`Easebuzz refused the refund: ${body.reason ?? ''}`);
    }
    return { providerRef: body.refund_id ?? refundId, status: 'PENDING' };
  }

  /** Refund status v1 lists the payment's refunds; ours is named by merchant_refund_id. */
  async refundStatus(refund: RefundLookup): Promise<RefundState> {
    if (!refund.providerPaymentId) return 'PENDING';
    const response = await request(this.ctx, `${this.dashboardHost}/refund/v1/retrieve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        key: this.key,
        easebuzz_id: refund.providerPaymentId,
        hash: this.sha512([this.key, refund.providerPaymentId, this.salt]),
      }),
    });
    if (!response.ok) throw new Error(`Easebuzz answered ${response.status}`);
    const body = (await response.json()) as {
      refunds?: { refund_id?: string; merchant_refund_id?: string; refund_status?: string }[];
    };
    const ours = ownRefundId(refund.idempotencyKey, 30);
    const found = body.refunds?.find(
      (r) => r.refund_id === refund.refundRef || r.merchant_refund_id === ours,
    );
    const status = (found?.refund_status ?? '').toLowerCase();
    if (status === 'refunded' || status === 'success') return 'SUCCEEDED';
    if (status.includes('fail') || status.includes('reject') || status.includes('cancel')) {
      return 'FAILED';
    }
    return 'PENDING';
  }
}

// ── CCAvenue: AES-encrypted browser form; the encrypted return is the proof ──────

const CCAVENUE_IV = Buffer.from([...Array(16).keys()]);

/** CCAvenue's kit: AES-128-CBC, key = MD5(working key), IV 0x00..0x0f, hex text. */
export function ccavenueEncrypt(plain: string, workingKey: string): string {
  const key = createHash('md5').update(workingKey).digest();
  const cipher = createCipheriv('aes-128-cbc', key, CCAVENUE_IV);
  return Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]).toString('hex');
}

export function ccavenueDecrypt(hex: string, workingKey: string): string {
  const key = createHash('md5').update(workingKey).digest();
  const decipher = createDecipheriv('aes-128-cbc', key, CCAVENUE_IV);
  return Buffer.concat([decipher.update(Buffer.from(hex, 'hex')), decipher.final()]).toString(
    'utf8',
  );
}

/** CCAvenue's API answered with status 1; the message is its plain-text reason. */
class CcavenueApiError extends Error {}

export class CcavenueAdapter implements StoreGatewayAdapter {
  readonly name: string;
  private readonly merchantId: string;
  private readonly accessCode: string;
  private readonly workingKey: string;

  constructor(private readonly ctx: AdapterContext) {
    this.name = ctx.name;
    this.merchantId = ctx.credentials.merchantId ?? '';
    this.accessCode = ctx.credentials.accessCode ?? '';
    this.workingKey = ctx.credentials.workingKey ?? '';
  }

  private get payHost(): string {
    return this.ctx.mode === 'test' ? 'https://test.ccavenue.com' : 'https://secure.ccavenue.com';
  }

  private get apiHost(): string {
    return this.ctx.mode === 'test' ? 'https://apitest.ccavenue.com' : 'https://api.ccavenue.com';
  }

  /** The order status / refund API. Its answer is "status=0&enc_response=…" on success. */
  private async api<T>(command: string, payload: Record<string, string>): Promise<T> {
    const response = await request(this.ctx, `${this.apiHost}/apis/servlet/DoWebTrans`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        enc_request: ccavenueEncrypt(JSON.stringify(payload), this.workingKey),
        access_code: this.accessCode,
        command,
        request_type: 'JSON',
        response_type: 'JSON',
        version: '1.2',
      }).toString(),
    });
    if (!response.ok) throw new Error(`CCAvenue answered ${response.status}`);
    const answer = new URLSearchParams(await response.text());
    const body = answer.get('enc_response') ?? '';
    if (answer.get('status') !== '0') throw new CcavenueApiError(body.trim());
    try {
      return JSON.parse(ccavenueDecrypt(body.trim(), this.workingKey)) as T;
    } catch {
      throw new CcavenueApiError('its answer did not decrypt with this working key');
    }
  }

  async verify(): Promise<void> {
    if (!/^[0-9A-Fa-f]{32}$/.test(this.workingKey)) {
      throw new GatewayKeysRejectedError(
        'A CCAvenue working key is 32 letters and digits (0-9, A-F).',
      );
    }
    if (!/^\d+$/.test(this.merchantId)) {
      throw new GatewayKeysRejectedError('A CCAvenue merchant ID is digits only.');
    }
    try {
      // Looking up an order that cannot exist: CCAvenue refuses wrong access codes and keys.
      await this.api('orderStatusTracker', { order_no: `check${randomBytes(6).toString('hex')}` });
    } catch (error) {
      if (!(error instanceof CcavenueApiError)) throw error;
      // The API only answers whitelisted server IPs; payments work without it, so let that pass.
      if (/\bip\b/i.test(error.message)) return;
      throw new GatewayKeysRejectedError(
        `CCAvenue did not accept these keys${error.message ? `: ${error.message}` : '.'}`,
      );
    }
  }

  createPayment(input: CreatePaymentInput): Promise<CreatedPayment> {
    // order_id: up to 30 letters and digits, new for each attempt.
    const reference = randomBytes(12).toString('hex');
    return Promise.resolve({
      providerRef: reference,
      checkoutUrl: this.ctx.urls.payUrl(reference),
      returnUrl: input.successUrl,
    });
  }

  payForm(input: PayFormInput): PayForm {
    const plain = new URLSearchParams({
      merchant_id: this.merchantId,
      order_id: input.reference,
      currency: input.currency,
      amount: decimalAmount(input.amount, input.currency),
      redirect_url: this.ctx.urls.returnUrl,
      cancel_url: this.ctx.urls.returnUrl,
      language: 'EN',
      billing_name: input.name,
      billing_email: input.email,
      billing_tel: input.phone,
      merchant_param1: input.orderId,
    }).toString();
    return {
      action: `${this.payHost}/transaction/transaction.do?command=initiateTransaction`,
      fields: {
        encRequest: ccavenueEncrypt(plain, this.workingKey),
        access_code: this.accessCode,
      },
    };
  }

  /** No webhook: CCAvenue posts the encrypted result with the shopper's return. */
  parseWebhook(): WebhookOutcome {
    throw new InvalidWebhookError('CCAvenue payments are confirmed when the shopper returns');
  }

  completeReturn(input: GatewayReturn): Promise<WebhookOutcome> {
    const posted = new URLSearchParams(input.rawBody?.toString('utf8') ?? '');
    const encrypted = posted.get('encResp') ?? input.query.encResp ?? '';
    if (!/^[0-9a-fA-F]+$/.test(encrypted)) {
      return Promise.reject(new InvalidWebhookError('Missing CCAvenue response'));
    }
    let plain: string;
    try {
      plain = ccavenueDecrypt(encrypted, this.workingKey);
    } catch {
      return Promise.reject(new InvalidWebhookError('CCAvenue response did not decrypt'));
    }
    const fields = new URLSearchParams(plain);
    const get = (name: string) => fields.get(name) ?? '';
    const reference = get('order_id');
    if (!reference) return Promise.reject(new InvalidWebhookError('Invalid CCAvenue response'));
    const status = get('order_status').toLowerCase();
    const type = `ccavenue.${status || 'unknown'}`;
    const eventId = `${get('tracking_id') || reference}:${status}`;
    if (status === 'success') {
      const currency = get('currency') || 'INR';
      return Promise.resolve({
        kind: 'payment_succeeded',
        eventId,
        type,
        providerRef: reference,
        providerPaymentId: get('tracking_id') || null,
        amount: minorAmount(get('amount'), currency),
        currency,
      });
    }
    if (status === 'failure' || status === 'aborted' || status === 'invalid') {
      return Promise.resolve({ kind: 'payment_failed', eventId, type, providerRef: reference });
    }
    return Promise.resolve({ kind: 'ignored', eventId, type });
  }

  /** orderStatusTracker by our order number (CCAvenue only answers whitelisted server IPs). */
  async paymentStatus(payment: PaymentLookup): Promise<WebhookOutcome | null> {
    const found = await this.api<{
      status?: number | string;
      order_status?: string;
      order_no?: string;
      reference_no?: number | string;
      order_amt?: number | string;
      order_currncy?: string;
    }>('orderStatusTracker', { order_no: payment.providerRef });
    const status = (found.order_status ?? '').toLowerCase();
    // A captured order reads "Shipped" (auto-confirmed) or "Successful".
    if (Number(found.status) !== 0 || found.order_no !== payment.providerRef) return null;
    if (status !== 'shipped' && status !== 'successful') return null;
    const currency = (found.order_currncy ?? payment.currency).toUpperCase();
    const trackingId = found.reference_no ? String(found.reference_no) : null;
    return {
      kind: 'payment_succeeded',
      eventId: `${trackingId ?? payment.providerRef}:success`,
      type: 'ccavenue.status.success',
      providerRef: payment.providerRef,
      providerPaymentId: trackingId,
      amount: minorAmount(found.order_amt ?? 0, currency),
      currency,
    };
  }

  async refund(refund: RefundRequest): Promise<RefundResult> {
    if (!refund.providerPaymentId) throw new Error('Missing CCAvenue tracking id for refund');
    const refundRef = ownRefundId(refund.idempotencyKey, 25);
    const result = await this.api<{
      Refund_Order_Result?: { refund_status?: number | string; reason?: string };
    }>('refundOrder', {
      reference_no: refund.providerPaymentId,
      refund_amount: decimalAmount(refund.amount, refund.currency),
      refund_ref_no: refundRef,
    });
    const outcome = result.Refund_Order_Result;
    if (Number(outcome?.refund_status) !== 0) {
      throw new Error(`CCAvenue refused the refund: ${outcome?.reason ?? ''}`);
    }
    return { providerRef: refundRef, status: 'SUCCEEDED' };
  }
}

export function createAdapter(id: StoreGatewayId, ctx: AdapterContext): StoreGatewayAdapter {
  switch (id) {
    case 'razorpay':
      return new OwnRazorpay(ctx);
    case 'stripe':
      return new OwnStripe(ctx);
    case 'payu':
      return new PayuAdapter(ctx);
    case 'cashfree':
      return new CashfreeAdapter(ctx);
    case 'paypal':
      return new PaypalAdapter(ctx);
    case 'phonepe':
      return new PhonepeAdapter(ctx);
    case 'paytm':
      return new PaytmAdapter(ctx);
    case 'easebuzz':
      return new EasebuzzAdapter(ctx);
    case 'ccavenue':
      return new CcavenueAdapter(ctx);
  }
}
