import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import {
  ADMIN_URL,
  createStore,
  enablePayments,
  signUp,
  storefrontUrl,
  uniqueSuffix,
} from '../helpers';

/**
 * Captures the admin screenshots shown in the marketing guides (/guides/*) from the real
 * production builds, with a demo store. Run on demand:
 *   pnpm exec playwright test -c playwright.screenshots.config.ts
 * then `node scripts/guide-screenshots.mjs` converts them to WebP in the storefront's public
 * folder. Not part of the regular suite.
 */
const RAW = join(process.cwd(), 'perf-results', 'guide-shots');
const PHOTOS = join(process.cwd(), 'apps', 'storefront', 'public', 'media', 'templates', 'food');

const PRODUCTS = [
  { title: 'Wildflower Honey 500 g', price: '449', stock: '40', photo: 'p1.webp' },
  { title: 'Assam Tea Leaves 250 g', price: '299', stock: '120', photo: 'p2.webp' },
  { title: 'Butter Croissants, Box of 4', price: '260', stock: '25', photo: 'p3.webp' },
  { title: 'Single-Origin Coffee Beans 250 g', price: '549', stock: '60', photo: 'p4.webp' },
];

async function shot(page: Page, name: string) {
  await page.waitForLoadState('networkidle').catch(() => undefined);
  // Show the production host and a plain demo email instead of local test values.
  await page.evaluate(() => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      node.textContent = (node.textContent ?? '')
        .replace(/\.?localhost:32\d0/g, (m) =>
          m.startsWith('.') ? '.makeeshop.in' : 'makeeshop.in',
        )
        .replace(/e2e-[0-9a-f]{8}@example\.com/g, 'asha@chaico.example')
        .replace(/(?:https?:\/\/)?shop-[0-9a-f]{8}/g, 'https://chai-co');
    }
    window.scrollTo(0, 0);
  });
  await page.screenshot({ path: join(RAW, `${name}.png`) });
}

test('capture guide screenshots', async ({ browser }) => {
  test.setTimeout(10 * 60_000);
  mkdirSync(RAW, { recursive: true });
  const context = await browser.newContext({ viewport: { width: 1366, height: 860 } });
  const page = await context.newPage();

  // create-your-store
  await page.goto(`${ADMIN_URL}/signup`);
  await page.getByLabel('Your name').fill('Asha Verma');
  await page.getByLabel('Email').fill(`asha-${uniqueSuffix()}@example.com`);
  await page.getByLabel('Password', { exact: true }).fill('chai-co-password-2026');
  await shot(page, 'create-your-store-1');
  await signUp(page, 'Asha Verma');
  await page.getByLabel('Store name').fill('Chai Co');
  await page.getByLabel('Store address').fill(`chai-co-${uniqueSuffix().slice(0, 4)}`);
  await shot(page, 'create-your-store-2');
  const { subdomain, storeId } = await createStore(page, 'Chai Co', {
    payments: false,
    currency: 'INR',
  });
  const admin = (path = '') => `${ADMIN_URL}/s/${storeId}${path}`;

  // set-up-payments (before and after the sandbox account)
  await page.goto(admin('/settings/payments'));
  await shot(page, 'set-up-payments-1');
  await enablePayments(page, storeId);
  await page.goto(admin('/settings/payments'));
  await shot(page, 'set-up-payments-2');

  // add-products
  for (const [i, p] of PRODUCTS.entries()) {
    await page.goto(admin('/products/new'));
    await page.getByLabel('Title', { exact: true }).fill(p.title);
    await page.getByLabel('Status', { exact: true }).selectOption('ACTIVE');
    await page.getByLabel('Price for Default', { exact: true }).fill(p.price);
    await page.getByLabel('Starting stock for Default').fill(p.stock);
    if (i === 0) await shot(page, 'add-products-1');
    await page.getByRole('button', { name: 'Create product' }).click();
    await expect(page.getByText('Product created.')).toBeVisible();
    await page.getByLabel('Upload image').setInputFiles({
      name: p.photo,
      mimeType: 'image/webp',
      buffer: readFileSync(join(PHOTOS, p.photo)),
    });
    await page.getByLabel('Alt text').fill(p.title);
    await page.getByRole('button', { name: 'Upload', exact: true }).click();
    await expect(page.getByRole('img', { name: p.title }).first()).toBeVisible();
  }
  await page.goto(admin('/products'));
  await shot(page, 'add-products-2');

  // shipping-and-taxes
  await page.goto(admin('/settings/shipping'));
  await shot(page, 'shipping-and-taxes-1');
  await page.goto(admin('/settings/taxes'));
  await shot(page, 'shipping-and-taxes-2');

  // apply-a-template
  await page.goto(admin('/settings/theme'));
  await shot(page, 'apply-a-template-1');
  const shopper = await context.newPage();
  await shopper.goto(storefrontUrl(subdomain, '/collections/all'));
  await shot(shopper, 'apply-a-template-2');

  // connect-a-domain, multi-currency, invite-staff, api-and-webhooks
  for (const [name, path] of [
    ['connect-a-domain-1', '/settings/domains'],
    ['multi-currency-1', '/settings/currencies'],
    ['invite-staff-1', '/settings/staff'],
    ['api-and-webhooks-1', '/settings/developer'],
    ['run-a-discount-1', '/discounts'],
    ['run-a-discount-2', '/gift-cards'],
  ] as const) {
    await page.goto(admin(path));
    await shot(page, name);
  }

  // fulfil-and-refund: a shopper buys tea in the sandbox, then the merchant opens the order.
  const buyer = await browser.newPage();
  const product = await buyer.goto(storefrontUrl(subdomain, '/collections/all'));
  expect(product?.ok()).toBeTruthy();
  await buyer
    .getByRole('link', { name: /Assam Tea Leaves/ })
    .first()
    .click();
  await buyer.getByRole('button', { name: 'Add to cart' }).click();
  await expect(buyer.getByText('Added to cart.')).toBeVisible();
  await buyer.goto(storefrontUrl(subdomain, '/cart'));
  await buyer.getByRole('link', { name: 'Check out' }).click();
  await expect(buyer.getByRole('heading', { name: 'Checkout' })).toBeVisible();
  await buyer.getByLabel('Email').fill('ravi@example.com');
  await buyer.getByLabel('Full name').fill('Ravi Kumar');
  await buyer.getByLabel('Address', { exact: true }).fill('14 MG Road');
  const country = buyer.getByLabel('Country', { exact: true });
  if (await country.count()) await country.selectOption('IN');
  await buyer.getByLabel('City').fill('Pune');
  await buyer.getByLabel('Postal code').fill('411001');
  const state = buyer.getByLabel('State', { exact: true });
  if (await state.count()) {
    const tag = await state.evaluate((el) => el.tagName);
    if (tag === 'SELECT') await state.selectOption({ label: 'Maharashtra' });
    else await state.fill('Maharashtra');
  }
  const phone = buyer.getByLabel(/Phone/);
  if (await phone.count()) await phone.first().fill('9876543210');
  await buyer.getByRole('button', { name: 'Continue to payment' }).click();
  await expect(buyer).toHaveURL(/\/checkout\/pay\/mockpay_/);
  await buyer.getByRole('button', { name: 'Pay now (test card succeeds)' }).click();
  await expect(buyer.getByRole('heading', { name: 'Thank you for your order!' })).toBeVisible();

  await page.goto(admin('/orders'));
  await shot(page, 'fulfil-and-refund-1');
  await page.getByRole('link', { name: /#1001/ }).first().click();
  await expect(page.getByText('Ravi Kumar').first()).toBeVisible();
  await shot(page, 'fulfil-and-refund-2');
});
