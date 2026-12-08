// Bounded local load test (audit phase 10). Never point this at staging or production without
// the owner's approval. Usage (the perf Playwright config passes these):
//   k6 run -e STORE_URL=http://shop-x.localhost:3210 -e ORIGIN=http://127.0.0.1:3210 \
//     -e PRODUCT=/products/handle e2e/perf/k6-storefront.js
import http from 'k6/http';
import { check, sleep } from 'k6';

// k6 does not resolve *.localhost like browsers do: connect to ORIGIN, address the store by Host.
const STORE = __ENV.STORE_URL;
const ORIGIN = __ENV.ORIGIN ?? STORE;
const HOST = STORE.replace(/^https?:\/\//, '').replace(/\/.*$/, '');
const PRODUCT = __ENV.PRODUCT;

export const options = {
  scenarios: {
    shoppers: {
      executor: 'ramping-vus',
      startVUs: 1,
      stages: [
        { duration: '15s', target: 10 },
        { duration: '30s', target: 20 },
        { duration: '10s', target: 0 },
      ],
    },
  },
  thresholds: {
    // Stop early if the app is clearly failing; these are local, single-machine targets.
    http_req_failed: [{ threshold: 'rate<0.01', abortOnFail: true }],
    'http_req_duration{page:home}': ['p(95)<1500'],
    'http_req_duration{page:product}': ['p(95)<1500'],
    'http_req_duration{page:catalogue}': ['p(95)<1500'],
    'http_req_duration{page:search}': ['p(95)<1500'],
  },
  summaryTrendStats: ['avg', 'med', 'p(90)', 'p(95)', 'max'],
};

export default function shopper() {
  const pages = [
    ['home', '/'],
    ['catalogue', '/collections/all'],
    ['product', PRODUCT],
    ['search', '/search?q=shirt'],
  ];
  for (const [page, path] of pages) {
    const res = http.get(`${ORIGIN}${path}`, { tags: { page }, headers: { Host: HOST } });
    check(res, { [`${page} 200`]: (r) => r.status === 200 });
    sleep(0.5);
  }
}
