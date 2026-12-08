import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, expect, test } from '@playwright/test';
import { ADMIN_URL, createStore, openNewProduct, signUp, storefrontUrl } from '../helpers';

/**
 * Audit phase 10: Lighthouse on production builds and a bounded local k6 run. Not part of the
 * regular suite (run with `playwright test -c playwright.perf.config.ts`). Results go to
 * `perf-results/` (git-ignored) and a summary to the console.
 */
const OUT = join(process.cwd(), 'perf-results');
const K6 = process.env.K6_BIN ?? 'k6';

interface Scores {
  page: string;
  performance: number;
  accessibility: number;
  bestPractices: number;
  seo: number;
  lcpMs: number;
  cls: number;
  tbtMs: number;
  ttfbMs: number;
}

function lighthouse(name: string, url: string, cookie?: string): Scores {
  const file = join(OUT, `lighthouse-${name.replace(/\W+/g, '-')}.json`);
  const args = [
    'dlx',
    'lighthouse@12',
    url,
    '--quiet',
    '--output=json',
    `--output-path=${file}`,
    '--only-categories=performance,accessibility,best-practices,seo',
    `--chrome-path=${chromium.executablePath()}`,
    // Quoted: pnpm is a .cmd shim on Windows, so this runs through a shell.
    '"--chrome-flags=--headless=new --no-sandbox"',
    // Mobile emulation with Lighthouse's default throttling (the stricter, published profile).
  ];
  if (cookie) {
    // A file, not inline JSON: keeps the session out of the command line and away from quoting.
    const headers = join(OUT, 'lighthouse-headers.json');
    writeFileSync(headers, JSON.stringify({ Cookie: cookie }));
    args.push(`--extra-headers=${headers}`);
  }
  execFileSync('pnpm', args, { stdio: 'pipe', shell: true, timeout: 180_000 });
  const report = JSON.parse(readFileSync(file, 'utf8'));
  const audit = (id: string) => report.audits[id]?.numericValue ?? NaN;
  const score = (id: string) => Math.round((report.categories[id]?.score ?? 0) * 100);
  return {
    page: name,
    performance: score('performance'),
    accessibility: score('accessibility'),
    bestPractices: score('best-practices'),
    seo: score('seo'),
    lcpMs: Math.round(audit('largest-contentful-paint')),
    cls: Number(audit('cumulative-layout-shift').toFixed(3)),
    tbtMs: Math.round(audit('total-blocking-time')),
    ttfbMs: Math.round(audit('server-response-time')),
  };
}

test('Lighthouse scores and a bounded load test', async ({ browser }) => {
  test.setTimeout(30 * 60_000);
  mkdirSync(OUT, { recursive: true });

  const merchant = await (await browser.newContext()).newPage();
  await signUp(merchant);
  const { subdomain, storeId } = await createStore(merchant, 'Speed Co');
  for (const title of ['Linen Shirt', 'Denim Shirt', 'Cotton Tee']) {
    await openNewProduct(merchant);
    await merchant.getByLabel('Title', { exact: true }).fill(title);
    await merchant.getByLabel('Status', { exact: true }).selectOption('ACTIVE');
    await merchant.getByLabel('Price for Default', { exact: true }).fill('30');
    await merchant.getByLabel('Starting stock for Default').fill('1000');
    await merchant.getByRole('button', { name: 'Create product' }).click();
    await expect(merchant.getByText('Product created.')).toBeVisible();
  }
  const cookie = (await merchant.context().cookies(ADMIN_URL))
    .map((c) => `${c.name}=${c.value}`)
    .join('; ');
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

  const scores = [
    lighthouse('landing', 'http://localhost:3210/'),
    lighthouse('store home', `${store}/`),
    lighthouse('store catalogue', `${store}/collections/all`),
    lighthouse('store product', `${store}${productPath}`),
    lighthouse('admin sign-in', `${ADMIN_URL}/login`),
    lighthouse('admin overview', `${ADMIN_URL}/s/${storeId}`, cookie),
    lighthouse('admin products', `${ADMIN_URL}/s/${storeId}/products`, cookie),
  ];
  writeFileSync(join(OUT, 'lighthouse-summary.json'), JSON.stringify(scores, null, 2));
  console.table(scores);

  const summary = join(OUT, 'k6-summary.json');
  let k6Failed = false;
  try {
    execFileSync(
      K6,
      [
        'run',
        '--quiet',
        `--summary-export=${summary}`,
        '-e',
        `STORE_URL=${store}`,
        '-e',
        `ORIGIN=${new URL(store).protocol}//127.0.0.1:${new URL(store).port}`,
        '-e',
        `PRODUCT=${productPath}`,
        join('e2e', 'perf', 'k6-storefront.js'),
      ],
      { stdio: 'pipe', timeout: 5 * 60_000 },
    );
  } catch {
    k6Failed = true; // thresholds crossed; the summary still records why
  }
  const k6 = JSON.parse(readFileSync(summary, 'utf8'));
  const trend = (name: string) => k6.metrics[name] ?? {};
  const rows = ['home', 'catalogue', 'product', 'search'].map((page) => {
    const m = trend(`http_req_duration{page:${page}}`);
    return { page, med: Math.round(m.med), p95: Math.round(m['p(95)']), max: Math.round(m.max) };
  });
  console.table(rows);
  console.log(
    'k6 requests',
    trend('http_reqs').count,
    'rps',
    Number(trend('http_reqs').rate).toFixed(1),
    'failed rate',
    trend('http_req_failed').value,
    'thresholds crossed',
    k6Failed,
  );
  expect(trend('http_req_failed').value).toBeLessThan(0.01);
});
