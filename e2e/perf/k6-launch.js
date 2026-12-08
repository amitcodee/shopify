// Launch-readiness load test: shoppers browsing and searching, buyers checking out and paying
// (mock provider), and merchants signing up, all at once. LOCAL ONLY: never point it at staging
// or production without the owner's approval. The launch Playwright spec passes these:
//   STORE_URL  http://shop-x.localhost:3210   ORIGIN  http://127.0.0.1:3210
//   API        http://127.0.0.1:4100          SECRET  the storefront shared secret
//   PRODUCT    /products/handle               SHOPPERS / BUYERS peak virtual users
import crypto from 'k6/crypto';
import http from 'k6/http';
import { check, sleep } from 'k6';

const STORE = __ENV.STORE_URL;
const ORIGIN = __ENV.ORIGIN ?? STORE;
const API = __ENV.API;
const SECRET = __ENV.SECRET;
const HOST = STORE.replace(/^https?:\/\//, '').replace(/\/.*$/, '');
const PRODUCT = __ENV.PRODUCT;
const SHOPPERS = Number(__ENV.SHOPPERS ?? 100);
const BUYERS = Number(__ENV.BUYERS ?? 20);

export const options = {
  scenarios: {
    shoppers: {
      executor: 'ramping-vus',
      exec: 'shopper',
      startVUs: 1,
      stages: [
        { duration: '30s', target: SHOPPERS },
        { duration: '60s', target: SHOPPERS },
        { duration: '15s', target: 0 },
      ],
    },
    buyers: {
      executor: 'ramping-vus',
      exec: 'buyer',
      startVUs: 1,
      stages: [
        { duration: '30s', target: BUYERS },
        { duration: '60s', target: BUYERS },
        { duration: '15s', target: 0 },
      ],
    },
    signups: {
      executor: 'constant-arrival-rate',
      exec: 'signup',
      rate: 2,
      timeUnit: '1s',
      duration: '90s',
      preAllocatedVUs: 10,
      maxVUs: 30,
    },
  },
  thresholds: {
    // Abort early if the app clearly fails; targets for one machine running every service.
    http_req_failed: [{ threshold: 'rate<0.01', abortOnFail: true, delayAbortEval: '20s' }],
    checks: ['rate>0.99'],
    'http_req_duration{page:home}': ['p(95)<2000'],
    'http_req_duration{page:catalogue}': ['p(95)<2000'],
    'http_req_duration{page:product}': ['p(95)<2000'],
    'http_req_duration{page:search}': ['p(95)<2000'],
    'http_req_duration{step:checkout}': ['p(95)<2500'],
    'http_req_duration{step:pay}': ['p(95)<2500'],
    'http_req_duration{step:signup}': ['p(95)<2500'],
  },
  summaryTrendStats: ['avg', 'med', 'p(90)', 'p(95)', 'max'],
};

// Each virtual user acts from its own address, like real visitors (the API trusts loopback
// proxies, so rate limits count per visitor, not per load generator).
const ip = () => `10.${__VU % 250}.${Math.floor(__ITER / 250) % 250}.${(__ITER % 250) + 1}`;

function signed(extra = {}) {
  const ts = String(Date.now());
  return Object.assign(
    {
      'Content-Type': 'application/json',
      'x-storefront-host': HOST,
      'x-storefront-ts': ts,
      'x-storefront-signature': crypto.hmac(
        'sha256',
        SECRET,
        `${HOST.toLowerCase()}\n${ts}`,
        'hex',
      ),
      'X-Forwarded-For': ip(),
    },
    extra,
  );
}

/** Random v4 UUID (checkout idempotency keys must be UUIDs). */
function uuid() {
  const b = new Uint8Array(crypto.randomBytes(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

let variantId = null;

export function shopper() {
  const pages = [
    ['home', '/'],
    ['catalogue', '/collections/all'],
    ['product', PRODUCT],
    ['search', `/search?q=${['shirt', 'tee', 'linen', 'denim'][__ITER % 4]}`],
  ];
  for (const [page, path] of pages) {
    const res = http.get(`${ORIGIN}${path}`, {
      tags: { page },
      headers: { Host: HOST, 'X-Forwarded-For': ip() },
    });
    check(res, { [`${page} 200`]: (r) => r.status === 200 });
    sleep(1);
  }
}

export function buyer() {
  if (!variantId) {
    const handle = PRODUCT.split('/').pop();
    const product = http.get(`${API}/api/v1/storefront/products/${handle}`, {
      headers: signed(),
      tags: { step: 'product' },
    });
    variantId = product.json('variants.0.id');
  }
  const cart = http.post(`${API}/api/v1/storefront/cart`, null, {
    headers: signed(),
    tags: { step: 'cart' },
  });
  const token = cart.json('token');
  const line = http.post(
    `${API}/api/v1/storefront/cart/lines`,
    JSON.stringify({ variantId, quantity: 1 }),
    { headers: signed({ 'x-cart-token': token }), tags: { step: 'cart' } },
  );
  check(line, { 'add to cart 201': (r) => r.status === 201 });
  if (line.status !== 201 && __ITER === 0) console.warn(`cart line ${line.status} ${line.body}`);
  const order = http.post(
    `${API}/api/v1/storefront/checkout`,
    JSON.stringify({
      email: `buyer-${__VU}-${__ITER}@example.com`,
      shippingAddress: {
        name: 'Load Buyer',
        line1: '1 Test Street',
        city: 'Pune',
        postalCode: '411001',
        country: 'us',
      },
      idempotencyKey: uuid(),
    }),
    { headers: signed({ 'x-cart-token': token }), tags: { step: 'checkout' } },
  );
  check(order, { 'checkout 201': (r) => r.status === 201 });
  if (order.status !== 201 && __ITER === 0) console.warn(`checkout ${order.status} ${order.body}`);
  const paymentUrl = order.json('paymentUrl') ?? '';
  const reference = String(paymentUrl).split('/checkout/pay/')[1];
  if (reference) {
    const paid = http.post(
      `${API}/api/v1/storefront/checkout/mock-payments/${reference}`,
      JSON.stringify({ outcome: 'succeed' }),
      { headers: signed(), tags: { step: 'pay' } },
    );
    check(paid, { 'payment 200': (r) => r.status === 200 });
  }
  sleep(2);
}

export function signup() {
  const res = http.post(
    `${API}/api/v1/auth/signup`,
    JSON.stringify({
      name: 'Load Merchant',
      email: `load-${__VU}-${__ITER}-${Date.now()}@example.com`,
      password: 'load-test-password-123',
    }),
    {
      headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ip() },
      tags: { step: 'signup' },
    },
  );
  check(res, { 'signup 201': (r) => r.status === 201 });
}
