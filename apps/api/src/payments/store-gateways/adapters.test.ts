import { createHash, createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { InvalidWebhookError } from '../payment-provider.js';
import {
  type AdapterContext,
  CashfreeAdapter,
  CcavenueAdapter,
  ccavenueDecrypt,
  ccavenueEncrypt,
  EasebuzzAdapter,
  decimalAmount,
  GatewayKeysRejectedError,
  minorAmount,
  ownRefundId,
  ownProviderName,
  parseOwnProviderName,
  PaypalAdapter,
  PaytmAdapter,
  paytmFieldString,
  paytmSignature,
  paytmVerify,
  PayuAdapter,
  PhonepeAdapter,
} from './adapters.js';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

function context(
  credentials: Record<string, string>,
  fetch: AdapterContext['fetch'] = () => Promise.reject(new Error('unexpected request')),
): AdapterContext {
  return {
    storeId: 'store',
    name: 'own_test',
    mode: 'test',
    credentials,
    urls: {
      returnUrl: 'https://api.example/return',
      payUrl: (reference) => `https://api.example/pay/${reference}`,
    },
    fetch,
  };
}

const sha512 = (text: string) => createHash('sha512').update(text).digest('hex');

describe('amounts and names', () => {
  it('converts between minor units and gateway decimals', () => {
    expect(decimalAmount(123450, 'INR')).toBe('1234.50');
    expect(decimalAmount(500, 'JPY')).toBe('500');
    expect(minorAmount('1234.50', 'INR')).toBe(123450);
    expect(minorAmount('19.99', 'USD')).toBe(1999);
  });

  it('names test and live payments apart and parses both back', () => {
    expect(ownProviderName('payu', 'live')).toBe('own_payu');
    expect(ownProviderName('payu', 'test')).toBe('own_payu_test');
    expect(parseOwnProviderName('own_payu_test')).toBe('payu');
    expect(parseOwnProviderName('razorpay')).toBeNull();
  });
});

describe('PayU', () => {
  const adapter = new PayuAdapter(context({ merchantKey: 'KEY', merchantSalt: 'SALT' }));
  const signed = (status: string, overrides: Record<string, string> = {}) => {
    const fields: Record<string, string> = {
      key: 'KEY',
      status,
      txnid: 'txn1',
      amount: '100.00',
      productinfo: 'Store order',
      firstname: 'Asha',
      email: 'a@example.com',
      udf1: 'order-1',
      mihpayid: '999',
      ...overrides,
    };
    fields.hash = sha512(
      `SALT|${fields.status}||||||||||order-1|a@example.com|Asha|Store order|${fields.amount}|txn1|KEY`,
    );
    return Buffer.from(new URLSearchParams(fields).toString());
  };

  it('signs the payment form with the documented field order', () => {
    const form = adapter.payForm({
      reference: 'txn1',
      amount: 10000,
      currency: 'INR',
      orderId: 'order-1',
      orderNumber: 7,
      email: 'a@example.com',
      name: 'Asha Rao',
      phone: '9876543210',
    });
    expect(form.action).toBe('https://test.payu.in/_payment');
    expect(form.fields).toMatchObject({
      txnid: 'txn1',
      amount: '100.00',
      firstname: 'Asha',
      surl: 'https://api.example/return',
    });
    expect(form.fields.hash).toBe(
      sha512('KEY|txn1|100.00|Store order|Asha|a@example.com|order-1||||||||||SALT'),
    );
  });

  it('accepts a correctly signed success and reports the payment', () => {
    expect(adapter.parseWebhook(signed('success'))).toMatchObject({
      kind: 'payment_succeeded',
      providerRef: 'txn1',
      providerPaymentId: '999',
      amount: 10000,
      currency: 'INR',
    });
    expect(adapter.parseWebhook(signed('failure')).kind).toBe('payment_failed');
  });

  it('rejects tampered amounts and a wrong merchant key', () => {
    const tampered = Buffer.from(signed('success').toString().replace('100.00', '1.00'));
    expect(() => adapter.parseWebhook(tampered)).toThrow(InvalidWebhookError);
    const other = new PayuAdapter(context({ merchantKey: 'OTHER', merchantSalt: 'SALT' }));
    expect(() => other.parseWebhook(signed('success'))).toThrow(InvalidWebhookError);
  });

  it('reports refused keys when checking them', async () => {
    const bad = new PayuAdapter(
      context({ merchantKey: 'KEY', merchantSalt: 'SALT' }, () =>
        Promise.resolve(new Response('Invalid Hash.')),
      ),
    );
    await expect(bad.verify()).rejects.toThrow(GatewayKeysRejectedError);
    const good = new PayuAdapter(
      context({ merchantKey: 'KEY', merchantSalt: 'SALT' }, () =>
        Promise.resolve(json({ status: 0, msg: '0 out of 1 Transactions Fetched Successfully' })),
      ),
    );
    await expect(good.verify()).resolves.toBeUndefined();
  });
});

describe('Cashfree', () => {
  const adapter = new CashfreeAdapter(context({ appId: 'APP', secretKey: 'SECRET' }));
  const body = Buffer.from(
    JSON.stringify({
      type: 'PAYMENT_LINK_EVENT',
      data: {
        link_id: 'link1',
        link_status: 'PAID',
        link_amount_paid: 250.5,
        link_currency: 'INR',
        order: { order_id: 'order1' },
      },
    }),
  );
  const signature = (raw: Buffer, secret = 'SECRET') =>
    createHmac('sha256', secret).update(`1700000000${raw.toString()}`).digest('base64');

  it('verifies the signature and reports a paid link', () => {
    expect(
      adapter.parseWebhook(body, {
        'x-webhook-timestamp': '1700000000',
        'x-webhook-signature': signature(body),
      }),
    ).toMatchObject({
      kind: 'payment_succeeded',
      providerRef: 'link1',
      providerPaymentId: 'order1',
      amount: 25050,
      currency: 'INR',
    });
  });

  it('rejects a forged signature', () => {
    expect(() =>
      adapter.parseWebhook(body, {
        'x-webhook-timestamp': '1700000000',
        'x-webhook-signature': signature(body, 'WRONG'),
      }),
    ).toThrow(InvalidWebhookError);
  });

  it('treats 401 as rejected keys and 404 as working keys', async () => {
    const answer = (status: number) =>
      new CashfreeAdapter(
        context({ appId: 'A', secretKey: 'S' }, () => Promise.resolve(json({}, status))),
      );
    await expect(answer(401).verify()).rejects.toThrow(GatewayKeysRejectedError);
    await expect(answer(404).verify()).resolves.toBeUndefined();
  });
});

describe('PhonePe', () => {
  const credentials = {
    clientId: 'ID',
    clientVersion: '1',
    clientSecret: 'SECRET',
    webhookUsername: 'user',
    webhookPassword: 'pass',
  };
  const authorization = createHash('sha256').update('user:pass').digest('hex');

  it('starts a payment on the test host with the amount in paise', async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const adapter = new PhonepeAdapter(
      context(credentials, (url, init) => {
        calls.push({ url, init });
        return Promise.resolve(
          url.endsWith('/oauth/token')
            ? json({ access_token: 'T' })
            : json({ orderId: 'P1', state: 'PENDING', redirectUrl: 'https://pay.phonepe/x' }),
        );
      }),
    );
    const created = await adapter.createPayment({
      storeId: 'store',
      orderId: 'order-1',
      orderNumber: 7,
      amount: 10050,
      currency: 'INR',
      email: 'a@example.com',
      successUrl: 'https://shop/orders/1',
      cancelUrl: 'https://shop/checkout',
      idempotencyKey: 'k',
      destination: null,
    });
    expect(created.checkoutUrl).toBe('https://pay.phonepe/x');
    const pay = calls.at(-1);
    expect(pay?.url).toBe('https://api-preprod.phonepe.com/apis/pg-sandbox/checkout/v2/pay');
    expect(new Headers(pay?.init.headers).get('authorization')).toBe('O-Bearer T');
    const body = JSON.parse(pay?.init.body as string);
    expect(body.amount).toBe(10050);
    expect(body.paymentFlow.merchantUrls.redirectUrl).toBe(
      `https://api.example/return?reference=${created.providerRef}`,
    );
  });

  it('marks paid from PhonePe status on return, never from the redirect alone', async () => {
    const status = (state: string) =>
      new PhonepeAdapter(
        context(credentials, (url) =>
          Promise.resolve(
            url.endsWith('/oauth/token')
              ? json({ access_token: 'T' })
              : json({
                  orderId: 'P1',
                  state,
                  amount: 10050,
                  paymentDetails: [{ transactionId: 'TX1' }],
                }),
          ),
        ),
      );
    const input = { query: { reference: 'R1' }, rawBody: undefined };
    await expect(status('COMPLETED').completeReturn(input)).resolves.toMatchObject({
      kind: 'payment_succeeded',
      providerRef: 'R1',
      providerPaymentId: 'TX1',
      amount: 10050,
      currency: 'INR',
    });
    await expect(status('FAILED').completeReturn(input)).resolves.toMatchObject({
      kind: 'payment_failed',
    });
    await expect(status('PENDING').completeReturn(input)).resolves.toMatchObject({
      kind: 'ignored',
    });
  });

  it('checks the webhook authorization', () => {
    const adapter = new PhonepeAdapter(context(credentials));
    const body = Buffer.from(
      JSON.stringify({
        event: 'checkout.order.completed',
        payload: { merchantOrderId: 'R1', orderId: 'P1', state: 'COMPLETED', amount: 500 },
      }),
    );
    expect(adapter.parseWebhook(body, { authorization })).toMatchObject({
      kind: 'payment_succeeded',
      providerRef: 'R1',
      amount: 500,
    });
    expect(() => adapter.parseWebhook(body, { authorization: 'wrong' })).toThrow(
      InvalidWebhookError,
    );
    const noWebhook = new PhonepeAdapter(context({ clientId: 'I', clientSecret: 'S' }));
    expect(() => noWebhook.parseWebhook(body, { authorization })).toThrow(InvalidWebhookError);
  });

  it('treats a refused token as rejected keys', async () => {
    const adapter = new PhonepeAdapter(context(credentials, () => Promise.resolve(json({}, 401))));
    await expect(adapter.verify()).rejects.toThrow(GatewayKeysRejectedError);
  });
});

describe('Paytm', () => {
  const KEY = 'abcdefgh12345678';
  const credentials = { mid: 'MID123', merchantKey: KEY };

  it('signs and verifies like PaytmChecksum, and refuses a wrong key', () => {
    const signature = paytmSignature('a|b', KEY);
    expect(paytmVerify('a|b', KEY, signature)).toBe(true);
    expect(paytmVerify('a|c', KEY, signature)).toBe(false);
    expect(paytmVerify('a|b', 'zzzzzzzz12345678', signature)).toBe(false);
    expect(paytmVerify('a|b', KEY, 'not-base64!')).toBe(false);
    expect(paytmFieldString({ B: '2', A: '1', C: 'null', CHECKSUMHASH: 'x' })).toBe('1|2|');
  });

  it('starts the transaction when the shopper is sent and posts them to Paytm', async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const adapter = new PaytmAdapter(
      context(credentials, (url, init) => {
        calls.push({ url, init });
        return Promise.resolve(
          json({ body: { resultInfo: { resultStatus: 'S' }, txnToken: 'TOKEN' } }),
        );
      }),
    );
    const form = await adapter.payForm({
      reference: 'R1',
      amount: 10050,
      currency: 'INR',
      orderId: 'order-1',
      orderNumber: 7,
      email: 'a@example.com',
      name: 'Asha',
      phone: '+91 98765 43210',
    });
    expect(form.action).toBe(
      'https://securestage.paytmpayments.com/theia/api/v1/showPaymentPage?mid=MID123&orderId=R1',
    );
    expect(form.fields).toEqual({ mid: 'MID123', orderId: 'R1', txnToken: 'TOKEN' });
    const sent = JSON.parse(calls[0]?.init.body as string);
    expect(calls[0]?.url).toContain('/theia/api/v1/initiateTransaction?mid=MID123&orderId=R1');
    expect(sent.body.txnAmount).toEqual({ value: '100.50', currency: 'INR' });
    expect(sent.body.websiteName).toBe('WEBSTAGING');
    expect(sent.body.userInfo.mobile).toBe('9876543210');
    expect(sent.body.callbackUrl).toBe('https://api.example/return?reference=R1');
    expect(paytmVerify(JSON.stringify(sent.body), KEY, sent.head.signature)).toBe(true);
  });

  it('marks paid from the Paytm status API on return', async () => {
    const status = (resultStatus: string) =>
      new PaytmAdapter(
        context(credentials, () =>
          Promise.resolve(
            json({ body: { resultInfo: { resultStatus }, txnId: 'TX1', txnAmount: '100.50' } }),
          ),
        ),
      );
    const input = { query: { reference: 'R1' }, rawBody: Buffer.from('STATUS=TXN_SUCCESS') };
    await expect(status('TXN_SUCCESS').completeReturn(input)).resolves.toMatchObject({
      kind: 'payment_succeeded',
      providerRef: 'R1',
      providerPaymentId: 'TX1',
      amount: 10050,
    });
    await expect(status('TXN_FAILURE').completeReturn(input)).resolves.toMatchObject({
      kind: 'payment_failed',
    });
    await expect(status('PENDING').completeReturn(input)).resolves.toMatchObject({
      kind: 'ignored',
    });
  });

  it('accepts only correctly signed payment notifications', () => {
    const adapter = new PaytmAdapter(context(credentials));
    const fields: Record<string, string> = {
      MID: 'MID123',
      ORDERID: 'R1',
      STATUS: 'TXN_SUCCESS',
      TXNID: 'TX1',
      TXNAMOUNT: '100.50',
      CURRENCY: 'INR',
    };
    const signed = new URLSearchParams({
      ...fields,
      CHECKSUMHASH: paytmSignature(paytmFieldString(fields), KEY),
    });
    expect(adapter.parseWebhook(Buffer.from(signed.toString()))).toMatchObject({
      kind: 'payment_succeeded',
      providerRef: 'R1',
      amount: 10050,
    });
    signed.set('TXNAMOUNT', '1.00');
    expect(() => adapter.parseWebhook(Buffer.from(signed.toString()))).toThrow(InvalidWebhookError);
  });

  it('rejects a merchant key of the wrong length without calling Paytm', async () => {
    const adapter = new PaytmAdapter(context({ mid: 'M', merchantKey: 'short' }));
    await expect(adapter.verify()).rejects.toThrow(GatewayKeysRejectedError);
  });
});

describe('PayPal', () => {
  it('captures an approved order on return and reports the money captured', async () => {
    const calls: string[] = [];
    const adapter = new PaypalAdapter(
      context({ clientId: 'ID', clientSecret: 'SECRET' }, (url, init) => {
        calls.push(`${init.method} ${url}`);
        if (url.endsWith('/oauth2/token')) return Promise.resolve(json({ access_token: 'T' }));
        if (url.endsWith('/capture')) {
          return Promise.resolve(
            json({
              id: 'O1',
              status: 'COMPLETED',
              purchase_units: [
                {
                  payments: {
                    captures: [
                      {
                        id: 'C1',
                        status: 'COMPLETED',
                        amount: { value: '19.99', currency_code: 'USD' },
                      },
                    ],
                  },
                },
              ],
            }),
          );
        }
        return Promise.resolve(json({ id: 'O1', status: 'APPROVED' }));
      }),
    );
    await expect(
      adapter.completeReturn({ query: { token: 'O1' }, rawBody: undefined }),
    ).resolves.toMatchObject({
      kind: 'payment_succeeded',
      providerRef: 'O1',
      providerPaymentId: 'C1',
      amount: 1999,
      currency: 'USD',
    });
    expect(calls.at(-1)).toContain('/v2/checkout/orders/O1/capture');
  });

  it('does not report payment for an order the shopper never approved', async () => {
    const adapter = new PaypalAdapter(
      context({ clientId: 'ID', clientSecret: 'SECRET' }, (url) =>
        Promise.resolve(
          url.endsWith('/oauth2/token')
            ? json({ access_token: 'T' })
            : json({ id: 'O1', status: 'CREATED' }),
        ),
      ),
    );
    const outcome = await adapter.completeReturn({ query: { token: 'O1' }, rawBody: undefined });
    expect(outcome.kind).toBe('ignored');
  });
});

describe('refund status lookups', () => {
  const lookup = {
    refundRef: 'REF1',
    idempotencyKey: 'refund-abc',
    providerRef: 'ORDER1',
    providerPaymentId: 'PAY1',
  };
  const recording = (reply: (url: string) => unknown) => {
    const urls: string[] = [];
    const fetch: AdapterContext['fetch'] = (url) => {
      urls.push(url);
      return Promise.resolve(json(reply(url)));
    };
    return { urls, fetch };
  };

  it('Cashfree reads the refund under the order', async () => {
    const { urls, fetch } = recording(() => ({ refund_status: 'SUCCESS' }));
    const adapter = new CashfreeAdapter(context({ appId: 'A', secretKey: 'S' }, fetch));
    await expect(adapter.refundStatus(lookup)).resolves.toBe('SUCCEEDED');
    expect(urls[0]).toBe('https://sandbox.cashfree.com/pg/orders/PAY1/refunds/REF1');
  });

  it('PayPal reads the refund by its id', async () => {
    const { urls, fetch } = recording((url) =>
      url.endsWith('/oauth2/token') ? { access_token: 'T' } : { status: 'FAILED' },
    );
    const adapter = new PaypalAdapter(context({ clientId: 'I', clientSecret: 'S' }, fetch));
    await expect(adapter.refundStatus(lookup)).resolves.toBe('FAILED');
    expect(urls.at(-1)).toBe('https://api-m.sandbox.paypal.com/v2/payments/refunds/REF1');
  });

  it('PhonePe and Paytm look refunds up by the id derived from the idempotency key', async () => {
    const id = ownRefundId('refund-abc', 40);
    const phonepe = recording((url) =>
      url.endsWith('/oauth/token') ? { access_token: 'T' } : { state: 'PENDING' },
    );
    await expect(
      new PhonepeAdapter(
        context({ clientId: 'I', clientVersion: '1', clientSecret: 'S' }, phonepe.fetch),
      ).refundStatus(lookup),
    ).resolves.toBe('PENDING');
    expect(phonepe.urls.at(-1)).toContain(`/payments/v2/refund/${id}/status`);

    const calls: RequestInit[] = [];
    const paytm = new PaytmAdapter(
      context({ mid: 'MID1', merchantKey: 'abcdefgh12345678' }, (_url, init) => {
        calls.push(init);
        return Promise.resolve(json({ body: { resultInfo: { resultStatus: 'TXN_SUCCESS' } } }));
      }),
    );
    await expect(paytm.refundStatus(lookup)).resolves.toBe('SUCCEEDED');
    expect(JSON.parse(calls[0]?.body as string).body).toEqual({
      mid: 'MID1',
      orderId: 'ORDER1',
      refId: id,
    });
  });
});

describe('Easebuzz', () => {
  const signed = (status: string, overrides: Record<string, string> = {}) => {
    const fields: Record<string, string> = {
      key: 'KEY',
      status,
      txnid: 'txn1',
      amount: '100.00',
      productinfo: 'Store order',
      firstname: 'Asha',
      email: 'a@example.com',
      udf1: 'order-1',
      easepayid: 'E99',
      ...overrides,
    };
    const udfs = [...Array<string>(9).fill(''), 'order-1'];
    fields.hash = sha512(
      ['SALT', fields.status, ...udfs, 'a@example.com', 'Asha', 'Store order', fields.amount]
        .concat(['txn1', 'KEY'])
        .join('|'),
    );
    return Buffer.from(new URLSearchParams(fields).toString());
  };
  const adapter = new EasebuzzAdapter(context({ merchantKey: 'KEY', salt: 'SALT' }));

  it('asks for a payment page with the documented hash and sends the shopper to it', async () => {
    const bodies: string[] = [];
    const urls: string[] = [];
    const live = new EasebuzzAdapter(
      context({ merchantKey: 'KEY', salt: 'SALT' }, (url, init) => {
        urls.push(url);
        bodies.push(init.body as string);
        return Promise.resolve(json({ status: 1, data: 'ACCESS123' }));
      }),
    );
    const created = await live.createPayment({
      storeId: 'store',
      orderId: 'order-1',
      orderNumber: 7,
      amount: 10000,
      currency: 'INR',
      email: 'a@example.com',
      phone: '+91 98765 43210',
      customerName: 'Asha Rao',
      successUrl: 'https://shop.example/done',
      cancelUrl: 'https://shop.example/cart',
      idempotencyKey: 'pay-1',
      destination: null,
    });
    expect(urls[0]).toBe('https://testpay.easebuzz.in/payment/initiateLink');
    expect(created.checkoutUrl).toBe('https://testpay.easebuzz.in/pay/ACCESS123');
    const sent = new URLSearchParams(bodies[0]);
    expect(sent.get('phone')).toBe('9876543210');
    expect(sent.get('hash')).toBe(
      sha512(
        ['KEY', created.providerRef, '100.00', 'Store order', 'Asha', 'a@example.com', 'order-1']
          .concat(Array<string>(9).fill(''), 'SALT')
          .join('|'),
      ),
    );
  });

  it('accepts a correctly signed success and refuses tampering', () => {
    expect(adapter.parseWebhook(signed('success'))).toMatchObject({
      kind: 'payment_succeeded',
      providerRef: 'txn1',
      providerPaymentId: 'E99',
      amount: 10000,
    });
    expect(adapter.parseWebhook(signed('userCancelled')).kind).toBe('payment_failed');
    const tampered = Buffer.from(signed('success').toString().replace('100.00', '1.00'));
    expect(() => adapter.parseWebhook(tampered)).toThrow(InvalidWebhookError);
  });

  it('reports refused keys when checking them', async () => {
    const bad = new EasebuzzAdapter(
      context({ merchantKey: 'KEY', salt: 'SALT' }, () =>
        Promise.resolve(json({ status: 0, error_desc: 'Invalid merchant key' })),
      ),
    );
    await expect(bad.verify()).rejects.toThrow(GatewayKeysRejectedError);
  });
});

describe('CCAvenue', () => {
  const workingKey = '0123456789ABCDEF0123456789ABCDEF';
  const credentials = { merchantId: '12345', accessCode: 'AVAB12CD34EF56GH', workingKey };

  it('encrypts like the CCAvenue kit and decrypts back', () => {
    const hex = ccavenueEncrypt('order_id=1&amount=1.00', workingKey);
    expect(hex).toMatch(/^[0-9a-f]+$/);
    expect(ccavenueDecrypt(hex, workingKey)).toBe('order_id=1&amount=1.00');
  });

  it('builds an encrypted form for the test host', () => {
    const form = new CcavenueAdapter(context(credentials)).payForm({
      reference: 'ref1',
      amount: 10000,
      currency: 'INR',
      orderId: 'order-1',
      orderNumber: 7,
      email: 'a@example.com',
      name: 'Asha Rao',
      phone: '9876543210',
    });
    expect(form.action).toBe(
      'https://test.ccavenue.com/transaction/transaction.do?command=initiateTransaction',
    );
    expect(form.fields.access_code).toBe('AVAB12CD34EF56GH');
    const plain = new URLSearchParams(ccavenueDecrypt(form.fields.encRequest ?? '', workingKey));
    expect(plain.get('order_id')).toBe('ref1');
    expect(plain.get('amount')).toBe('100.00');
    expect(plain.get('redirect_url')).toBe('https://api.example/return');
  });

  it('reads the encrypted return and refuses one made with another key', async () => {
    const adapter = new CcavenueAdapter(context(credentials));
    const response = (key: string, status: string) =>
      Buffer.from(
        `encResp=${ccavenueEncrypt(
          `order_id=ref1&tracking_id=T9&order_status=${status}&amount=100.00&currency=INR`,
          key,
        )}`,
      );
    await expect(
      adapter.completeReturn({ query: {}, rawBody: response(workingKey, 'Success') }),
    ).resolves.toMatchObject({
      kind: 'payment_succeeded',
      providerRef: 'ref1',
      providerPaymentId: 'T9',
      amount: 10000,
    });
    await expect(
      adapter.completeReturn({ query: {}, rawBody: response(workingKey, 'Aborted') }),
    ).resolves.toMatchObject({ kind: 'payment_failed' });
    await expect(
      adapter.completeReturn({
        query: {},
        rawBody: response('FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF', 'Success'),
      }),
    ).rejects.toThrow(InvalidWebhookError);
  });

  it('checks key formats, refuses rejected keys and lets an unlisted server IP pass', async () => {
    await expect(
      new CcavenueAdapter(context({ ...credentials, workingKey: 'short' })).verify(),
    ).rejects.toThrow(GatewayKeysRejectedError);
    const answer = (text: string) =>
      new CcavenueAdapter(context(credentials, () => Promise.resolve(new Response(text))));
    await expect(answer('status=1&enc_response=Invalid Access Code').verify()).rejects.toThrow(
      GatewayKeysRejectedError,
    );
    await expect(
      answer('status=1&enc_response=Request IP not whitelisted').verify(),
    ).resolves.toBeUndefined();
    const ok = ccavenueEncrypt(JSON.stringify({ error_desc: 'No record found' }), workingKey);
    await expect(answer(`status=0&enc_response=${ok}`).verify()).resolves.toBeUndefined();
  });
});
