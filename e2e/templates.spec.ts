import { expect, test } from '@playwright/test';
import { ADMIN_URL, createStore, storefrontUrl, uniqueSuffix, verifyEmail } from './helpers';

test('a template picked at sign-up starts the store; merchant applies another and shoppers preview others', async ({
  browser,
}) => {
  const merchant = await browser.newPage();
  const email = `e2e-${uniqueSuffix()}@example.com`;

  // Sign-up link from the marketing site carries the email (in the fragment, so servers never
  // log it) and the chosen template; the page then drops the email from the address bar.
  await merchant.goto(
    `${ADMIN_URL}/signup?template=beauty-glow#email=${encodeURIComponent(email)}`,
  );
  await expect(merchant.getByText(/start with the “Radiance” template/)).toBeVisible();
  await expect(merchant.getByLabel('Email')).toHaveValue(email);
  await expect(merchant).toHaveURL(/\/signup\?template=beauty-glow$/);
  await merchant.getByLabel('Your name').fill('Template Merchant');
  await merchant.getByLabel('Password', { exact: true }).fill('e2e-password-123456');
  await merchant.getByRole('button', { name: 'Create account' }).click();
  await expect(merchant).toHaveURL(/\/verify-email$/);
  await verifyEmail(merchant, email);

  // The template's industry is pre-selected in the onboarding wizard's "What will you sell?".
  await expect(merchant.locator('input[name="industry"]')).toHaveValue('beauty');
  const { subdomain, storeId } = await createStore(merchant, 'Glow Lab', { payments: false });

  // The store starts with Radiance (Beauty · Glow).
  const shopper = await browser.newPage();
  await shopper.goto(storefrontUrl(subdomain));
  await expect(shopper.locator('body')).toHaveAttribute('data-card', 'framed');
  await expect(shopper.locator('body')).not.toHaveAttribute('data-dark', '');

  // Template store: filter, then apply a dark template.
  await merchant.goto(`${ADMIN_URL}/s/${storeId}/settings/theme`);
  await expect(merchant.getByText('Radiance').first()).toBeVisible();
  await expect(merchant.getByText('530 templates')).toBeVisible();
  // Premium styles (Ignite and the like) are bought separately; Footwear Launch is the free
  // dark "launch" template.
  await merchant.getByRole('button', { name: 'Electronics & gadgets' }).click();
  await merchant.getByLabel('Search templates').fill('ign');
  await expect(merchant.getByText('Showing 1 of 530 templates')).toBeVisible();
  await expect(merchant.getByRole('link', { name: 'Preview Ignite' })).toHaveAttribute(
    'href',
    /\?theme_preview=electronics-launch$/,
  );
  await expect(
    merchant.getByRole('button', { name: /^Buy ₹[\d,]+ \+ GST the Launch premium/ }),
  ).toBeVisible();
  await expect(merchant.getByRole('button', { name: 'Apply Ignite' })).toHaveCount(0);

  await merchant.getByRole('button', { name: 'Footwear & bags' }).click();
  await merchant.getByLabel('Search templates').fill('footwear launch');
  await expect(merchant.getByRole('link', { name: 'Preview Footwear Launch' })).toHaveAttribute(
    'href',
    /\?theme_preview=footwear-launch$/,
  );
  await merchant.getByRole('button', { name: 'Apply Footwear Launch' }).click();
  await expect(merchant.getByText(/“Footwear Launch” applied/)).toBeVisible();

  await shopper.reload();
  await expect(shopper.locator('body')).toHaveAttribute('data-dark', '');
  await expect(shopper.locator('body')).toHaveAttribute('data-card', 'framed');

  // Shoppers (or the merchant) can preview any template without saving it.
  await shopper.goto(storefrontUrl(subdomain, '/?theme_preview=kids-colorblock'));
  await expect(shopper.getByText('Previewing “Crayon”')).toBeVisible();
  await expect(shopper.locator('body')).toHaveAttribute('data-card', 'shadow');
  await shopper.goto(storefrontUrl(subdomain, '/collections/all'));
  await expect(shopper.getByText('Previewing “Crayon”')).toBeVisible();
  await shopper.getByRole('link', { name: 'Exit preview' }).click();
  await expect(shopper.getByText(/Previewing/)).toHaveCount(0);
  await expect(shopper.locator('body')).toHaveAttribute('data-card', 'framed');

  // Unknown templates are ignored.
  await shopper.goto(storefrontUrl(subdomain, '/?theme_preview=not-a-template'));
  await expect(shopper.getByText(/Previewing/)).toHaveCount(0);
});
