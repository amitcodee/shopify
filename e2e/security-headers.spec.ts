import { expect, type Page, test } from '@playwright/test';
import { ADMIN_URL, createStore, openNewProduct, signUp, storefrontUrl } from './helpers';

function watchCsp(page: Page): string[] {
  const violations: string[] = [];
  page.on('console', (message) => {
    if (/Content Security Policy|Refused to (execute|load|apply)/i.test(message.text())) {
      violations.push(message.text());
    }
  });
  return violations;
}

test('admin and storefront send a nonce-based CSP and security headers without breaking pages', async ({
  browser,
}) => {
  const admin = await browser.newPage();
  const adminViolations = watchCsp(admin);
  const loginResponse = await admin.goto(`${ADMIN_URL}/login`);
  const adminHeaders = loginResponse?.headers() ?? {};
  expect(adminHeaders['content-security-policy']).toMatch(
    /script-src 'self' 'nonce-[^']+' 'strict-dynamic'/,
  );
  expect(adminHeaders['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(adminHeaders['x-frame-options']).toBe('DENY');
  expect(adminHeaders['x-content-type-options']).toBe('nosniff');
  expect(adminHeaders['x-powered-by']).toBeUndefined();

  // Exercise interactive pages (client components, server actions) under the policy.
  await signUp(admin);
  const { subdomain } = await createStore(admin, 'CSP Co');
  await openNewProduct(admin);
  await admin.getByLabel('Title', { exact: true }).fill('Lamp');
  await admin.getByLabel('Status', { exact: true }).selectOption('ACTIVE');
  await admin.getByLabel('Price for Default', { exact: true }).fill('10');
  await admin.getByLabel('Starting stock for Default').fill('5');
  await admin.getByRole('button', { name: 'Create product' }).click();
  await expect(admin.getByText('Product created.')).toBeVisible();

  const shopper = await browser.newPage();
  const shopperViolations = watchCsp(shopper);
  const home = await shopper.goto(storefrontUrl(subdomain));
  expect(home?.headers()['content-security-policy']).toMatch(/'nonce-[^']+'/);
  await shopper.goto(storefrontUrl(subdomain, '/products/lamp'));
  await shopper.getByRole('button', { name: 'Add to cart' }).click();
  await expect(shopper.getByText('Added to cart.')).toBeVisible();

  expect(adminViolations).toEqual([]);
  expect(shopperViolations).toEqual([]);
});

test('static files are served with nosniff (ZAP 10021)', async ({ request }) => {
  for (const origin of [ADMIN_URL, 'http://localhost:3210']) {
    const html = await (
      await request.get(`${origin}/${origin === ADMIN_URL ? 'login' : ''}`)
    ).text();
    const asset = /\/_next\/static\/[^"']+\.(?:js|css)/.exec(html)?.[0];
    expect(asset, `a static asset on ${origin}`).toBeTruthy();
    const res = await request.get(`${origin}${asset}`);
    expect(res.ok()).toBe(true);
    expect(res.headers()['x-content-type-options']).toBe('nosniff');
  }
});

test('the landing email box hands the email over without sending it to a server (ZAP-02)', async ({
  page,
}) => {
  const requested: string[] = [];
  page.on('request', (r) => requested.push(r.url()));
  await page.goto('http://localhost:3210/features/online-store');
  await page.getByPlaceholder('Enter your email').first().fill('zap02@example.com');
  await page.getByRole('button', { name: 'Start free trial' }).first().click();
  await expect(page).toHaveURL(new RegExp(`^${ADMIN_URL}/signup`));
  await expect(page.getByLabel('Email')).toHaveValue('zap02@example.com');
  await expect(page).not.toHaveURL(/zap02/);
  // Fragments never reach the network, so no request carried the address.
  expect(requested.filter((u) => u.includes('zap02'))).toEqual([]);
});
