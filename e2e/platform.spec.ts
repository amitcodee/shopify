import { execFileSync } from 'node:child_process';
import { expect, test } from '@playwright/test';
import { ADMIN_URL, createStore, signUp, storefrontUrl } from './helpers';

test('merchant upgrades their plan; platform admin suspends and reactivates the store', async ({
  browser,
}) => {
  // Merchant subscribes during the trial (sandbox billing: the ₹99 intro month plus 18% GST is charged).
  const merchant = await browser.newPage();
  await signUp(merchant, 'Plan Merchant');
  const { subdomain, storeId } = await createStore(merchant, 'Plan Store');
  await merchant.goto(`${ADMIN_URL}/s/${storeId}/settings/billing`);
  await expect(merchant.getByRole('heading', { name: 'Standard plan' })).toBeVisible();
  await expect(merchant.getByText(/days? left in your free trial/).first()).toBeVisible();
  await merchant.getByRole('button', { name: 'Subscribe now' }).click();
  await expect(merchant.getByRole('cell', { name: '₹116.82' })).toBeVisible();

  // A super-admin manages the platform.
  const adminPage = await browser.newPage();
  const { email } = await signUp(adminPage, 'Platform Admin');
  execFileSync(process.execPath, ['scripts/make-platform-admin.js', email], { cwd: 'packages/db' });
  await adminPage.goto(`${ADMIN_URL}/platform`);
  await expect(adminPage.getByRole('heading', { name: 'Platform overview' })).toBeVisible();
  // MRR includes the subscribed store (₹799 a month); other specs may have subscribed stores
  // in the same test database too, so check it is at least that.
  const mrrText = await adminPage
    .locator('p')
    .filter({ hasText: /^₹[\d,]+\.\d{2}$/ })
    .first()
    .textContent();
  expect(Number((mrrText ?? '').replace(/[₹,]/g, ''))).toBeGreaterThanOrEqual(799);

  // The link carries a count of new stores ("Store management 2").
  await adminPage
    .getByRole('link', { name: /^Store management\b/ })
    .first()
    .click();
  // Stores are cards in a list; each action opens a small popover.
  const row = adminPage
    .getByRole('listitem')
    .filter({ has: adminPage.getByRole('link', { name: 'Plan Store', exact: true }) });
  await expect(row).toContainText('Standard');
  await row.locator('summary[title="Suspend store"]').click();
  await row.getByLabel('Reason').fill('Policy review');
  await row.getByRole('button', { name: 'Suspend store' }).click();
  await expect(row).toContainText('Policy review');

  const shopper = await browser.newPage();
  await shopper.goto(storefrontUrl(subdomain));
  await expect(shopper.getByRole('heading', { name: /couldn.t find this store/ })).toBeVisible();

  await merchant.goto(`${ADMIN_URL}/s/${storeId}`);
  await expect(merchant.getByText(/This store is suspended by the platform/)).toBeVisible();
  await expect(merchant.getByText(/Contact support@example.com/)).toBeVisible();

  await adminPage.reload();
  await row.locator('summary[title="Reactivate store"]').click();
  await row.getByRole('button', { name: 'Reactivate' }).click();
  // The suspension reason disappears once reactivated.
  await expect(row).not.toContainText('Policy review');
  await shopper.reload();
  await expect(shopper.getByRole('link', { name: 'Plan Store' })).toBeVisible();

  await adminPage.getByRole('link', { name: 'Audit log' }).click();
  await expect(adminPage.getByText('store.suspended')).toBeVisible();
  await expect(adminPage.getByText('store.reactivated')).toBeVisible();

  // Regular merchants cannot open the platform console.
  await merchant.goto(`${ADMIN_URL}/platform`);
  await expect(merchant.getByRole('heading', { name: 'Not found' })).toBeVisible();
});
