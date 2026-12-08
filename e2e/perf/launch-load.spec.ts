import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { createStore, openNewProduct, signUp, storefrontUrl } from '../helpers';

/**
 * Launch readiness: shoppers browse and search, buyers check out and pay, merchants sign up, all
 * at once, against the production builds started by the Playwright config. Local only. Run with
 * `K6_BIN=… playwright test -c playwright.perf.config.ts launch-load`; peak users via
 * SHOPPERS / BUYERS (default 100 / 20).
 */
const OUT = join(process.cwd(), 'perf-results');
const K6 = process.env.K6_BIN ?? 'k6';
const SECRET = 'e2e-storefront-secret-0123456789abcdef';

test('launch load: browse, search, checkout and sign-ups together', async ({ browser }) => {
  test.setTimeout(20 * 60_000);
  mkdirSync(OUT, { recursive: true });

  const merchant = await (await browser.newContext()).newPage();
  await signUp(merchant);
  const { subdomain } = await createStore(merchant, 'Launch Co');
  for (const title of ['Linen Shirt', 'Denim Shirt', 'Cotton Tee']) {
    await openNewProduct(merchant);
    await merchant.getByLabel('Title', { exact: true }).fill(title);
    await merchant.getByLabel('Status', { exact: true }).selectOption('ACTIVE');
    await merchant.getByLabel('Price for Default', { exact: true }).fill('30');
    await merchant.getByLabel('Starting stock for Default').fill('100000');
    await merchant.getByRole('button', { name: 'Create product' }).click();
    await expect(merchant.getByText('Product created.')).toBeVisible();
  }
  const store = storefrontUrl(subdomain).replace(/\/$/, '');
  const shopper = await (await browser.newContext()).newPage();
  await shopper.goto(`${store}/collections/all`);
  const productPath = new URL(
    (await shopper
      .getByRole('link', { name: /Linen Shirt/ })
      .first()
      .getAttribute('href'))!,
    store,
  ).pathname;

  const summary = join(OUT, 'k6-launch-summary.json');
  const port = new URL(store).port;
  let crossed = false;
  try {
    execFileSync(
      K6,
      [
        'run',
        '--quiet',
        `--summary-export=${summary}`,
        ...['-e', `STORE_URL=${store}`],
        ...['-e', `ORIGIN=http://127.0.0.1:${port}`],
        ...['-e', 'API=http://127.0.0.1:4100'],
        ...['-e', `SECRET=${SECRET}`],
        ...['-e', `PRODUCT=${productPath}`],
        ...['-e', `SHOPPERS=${process.env.SHOPPERS ?? 100}`],
        ...['-e', `BUYERS=${process.env.BUYERS ?? 20}`],
        join('e2e', 'perf', 'k6-launch.js'),
      ],
      { stdio: 'pipe', timeout: 10 * 60_000 },
    );
  } catch (error) {
    crossed = true; // a threshold was crossed; the summary records which
    const { stderr } = error as { stderr?: Buffer };
    if (stderr) writeFileSync(join(OUT, 'k6-launch.log'), stderr);
  }
  const k6 = JSON.parse(readFileSync(summary, 'utf8'));
  const m = (name: string) => k6.metrics[name] ?? {};
  const rows = [
    ...['home', 'catalogue', 'product', 'search'].map((p) => [p, `http_req_duration{page:${p}}`]),
    ...['cart', 'checkout', 'pay', 'signup'].map((s) => [s, `http_req_duration{step:${s}}`]),
  ].map(([name, key]) => ({
    name,
    med: Math.round(m(key!).med),
    p95: Math.round(m(key!)['p(95)']),
    max: Math.round(m(key!).max),
  }));
  console.table(rows);
  console.log(
    'requests',
    m('http_reqs').count,
    'rps',
    Number(m('http_reqs').rate).toFixed(1),
    'failed rate',
    m('http_req_failed').value,
    'checks passed',
    m('checks').value,
    'thresholds crossed',
    crossed,
  );
  expect(m('http_req_failed').value).toBeLessThan(0.01);
  expect(m('checks').value).toBeGreaterThan(0.99);
  expect(crossed).toBe(false);
});
