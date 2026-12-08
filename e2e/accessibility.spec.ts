import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { ADMIN_URL, createStore, openNewProduct, signUp, storefrontUrl } from './helpers';

/**
 * WCAG 2.2 A/AA scan (axe-core) of the main admin, storefront and checkout pages. Serious and
 * critical violations fail the test; the full list is attached to the report.
 */
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

interface Finding {
  page: string;
  id: string;
  impact: string;
  help: string;
  nodes: number;
  target: string;
}

async function scan(page: Page, name: string, findings: Finding[]) {
  await page.waitForLoadState('networkidle').catch(() => undefined);
  // `data-decorative`: pictures made of text (store thumbnails, the big 404). WCAG 1.4.3 exempts
  // purely decorative text; everything else is scanned.
  const result = await new AxeBuilder({ page })
    .withTags(TAGS)
    .exclude('[data-decorative]')
    .analyze();
  for (const v of result.violations) {
    findings.push({
      page: name,
      id: v.id,
      impact: v.impact ?? 'unknown',
      help: v.help,
      nodes: v.nodes.length,
      target: v.nodes
        .slice(0, 3)
        .map((n) => n.target.join(' '))
        .join(' | '),
    });
  }
}

test('main pages have no serious or critical WCAG 2.2 AA violations', async ({
  browser,
}, testInfo) => {
  test.setTimeout(240_000);
  const findings: Finding[] = [];

  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(`${ADMIN_URL}/login`);
  await scan(visitor, 'admin: sign in', findings);
  await visitor.goto(`${ADMIN_URL}/signup`);
  await scan(visitor, 'admin: sign up', findings);

  const merchant = await (await browser.newContext()).newPage();
  await signUp(merchant);
  const { subdomain, storeId } = await createStore(merchant, 'Access Co');
  await scan(merchant, 'admin: store overview', findings);
  await openNewProduct(merchant);
  await scan(merchant, 'admin: add product', findings);
  await merchant.getByLabel('Title', { exact: true }).fill('Linen Shirt');
  await merchant.getByLabel('Status', { exact: true }).selectOption('ACTIVE');
  await merchant.getByLabel('Price for Default', { exact: true }).fill('30');
  await merchant.getByLabel('Starting stock for Default').fill('10');
  await merchant.getByRole('button', { name: 'Create product' }).click();
  await expect(merchant.getByText('Product created.')).toBeVisible();
  for (const [path, name] of [
    ['/products', 'admin: products'],
    ['/orders', 'admin: orders'],
    ['/customers', 'admin: customers'],
    ['/settings', 'admin: settings'],
    ['/settings/theme', 'admin: theme'],
  ] as const) {
    await merchant.goto(`${ADMIN_URL}/s/${storeId}${path}`);
    await scan(merchant, name, findings);
  }

  const shopper = await (await browser.newContext()).newPage();
  await shopper.goto(storefrontUrl(subdomain));
  await scan(shopper, 'store: home', findings);
  await shopper.goto(storefrontUrl(subdomain, '/collections/all'));
  await scan(shopper, 'store: catalogue', findings);
  await shopper
    .getByRole('link', { name: /Linen Shirt/ })
    .first()
    .click();
  await expect(shopper.getByRole('heading', { name: 'Linen Shirt' })).toBeVisible();
  await scan(shopper, 'store: product', findings);
  await shopper.getByRole('button', { name: 'Add to cart' }).click();
  await expect(shopper.getByText('Added to cart.')).toBeVisible();
  await shopper.goto(storefrontUrl(subdomain, '/cart'));
  await scan(shopper, 'store: cart', findings);
  await shopper.goto(storefrontUrl(subdomain, '/checkout'));
  await scan(shopper, 'store: checkout', findings);
  await shopper.goto(storefrontUrl(subdomain, '/products/no-such-product'));
  await scan(shopper, 'store: not found', findings);
  await shopper.goto(storefrontUrl(subdomain, '/account/login'));
  await scan(shopper, 'store: account sign in', findings);

  await testInfo.attach('axe-findings.json', {
    body: JSON.stringify(findings, null, 2),
    contentType: 'application/json',
  });
  for (const f of findings) {
    console.log(`AXE ${f.impact.padEnd(8)} ${f.page.padEnd(24)} ${f.id} ×${f.nodes} — ${f.target}`);
  }
  const blocking = findings.filter((f) => f.impact === 'serious' || f.impact === 'critical');
  expect(blocking, 'serious/critical accessibility violations').toEqual([]);
});
