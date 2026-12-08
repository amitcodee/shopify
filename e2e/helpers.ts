import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { expect, type Page } from '@playwright/test';
import { E2E_ENCRYPTION_KEY } from '../playwright.config';

export const ADMIN_URL = 'http://localhost:3110';
export const STOREFRONT_PORT = 3210;

export function storefrontUrl(subdomain: string, path = '/'): string {
  return `http://${subdomain}.localhost:${STOREFRONT_PORT}${path}`;
}

export function uniqueSuffix(): string {
  return randomUUID().slice(0, 8);
}

export async function signUp(page: Page, name = 'E2E Merchant') {
  const email = `e2e-${uniqueSuffix()}@example.com`;
  const password = 'e2e-password-123456';
  await page.goto(`${ADMIN_URL}/signup`);
  await page.getByLabel('Your name').fill(name);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/verify-email$/);
  await verifyEmail(page, email);
  return { email, password };
}

/** The API keeps sent email in memory during E2E, so build emailed links out of band. */
export function emailLinkToken(purpose: 'verify-email' | 'reset-password', email: string): string {
  return execFileSync(process.execPath, ['scripts/email-link-token.js', purpose, email], {
    cwd: 'packages/db',
    env: { ...process.env, APP_ENCRYPTION_KEY: E2E_ENCRYPTION_KEY },
    encoding: 'utf8',
  });
}

/** Token of the newest emailed storefront link (random tokens, e.g. account activation). */
export function outboxLinkToken(email: string, pathPrefix: string): string {
  return execFileSync(process.execPath, ['scripts/outbox-link-token.js', email, pathPrefix], {
    cwd: 'packages/db',
    encoding: 'utf8',
  });
}

/** Opens the verification link and confirms; lands on store onboarding. */
export async function verifyEmail(page: Page, email: string) {
  await page.goto(`${ADMIN_URL}/verify-email/${emailLinkToken('verify-email', email)}`);
  await page.getByRole('button', { name: 'Confirm email' }).click();
  await expect(page).toHaveURL(/\/onboarding$/);
}

/** Creates a store and (unless `payments: false`) sets up sandbox payments through the UI. */
export async function createStore(
  page: Page,
  name: string,
  { payments = true, currency = 'USD' } = {},
) {
  const subdomain = `shop-${uniqueSuffix()}`;
  await page.getByLabel('Store name').fill(name);
  await page.getByLabel('Store address').fill(subdomain);
  // Onboarding is a 7-chapter wizard (since 2026-12-05); the other answers are optional or
  // pre-filled, so step through with Continue and open the store on the last chapter.
  // The wizard defaults to INR; the specs were written for a USD store.
  for (let chapter = 2; chapter <= 7; chapter += 1) {
    if (chapter === 7) await page.getByLabel('Store currency').selectOption(currency);
    await page.getByRole('button', { name: 'Continue →' }).click();
    await expect(page.getByText(`Chapter ${chapter} of 7`)).toBeVisible();
  }
  await page.getByRole('button', { name: 'Create my store' }).click();
  // The store dashboard (redesigned: "Store overview", store name in the store switcher).
  await expect(page.getByRole('heading', { name: 'Store overview', level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: `${name} Switch store`, exact: true })).toBeVisible();
  const storeId = /\/s\/([0-9a-f-]{36})/.exec(page.url())?.[1];
  if (!storeId) throw new Error(`Unexpected URL after store creation: ${page.url()}`);
  if (payments) {
    await enablePayments(page, storeId);
    await page.goto(`${ADMIN_URL}/s/${storeId}`);
  }
  return { subdomain, storeId };
}

/** Settings → Payments → sandbox onboarding, ending with an active payouts account. */
export async function enablePayments(page: Page, storeId: string) {
  await page.goto(`${ADMIN_URL}/s/${storeId}/settings/payments`);
  await page.getByRole('button', { name: 'Set up Sandbox' }).click();
  await expect(page.getByRole('heading', { name: 'Sandbox onboarding' })).toBeVisible();
  await page.getByRole('button', { name: 'Complete onboarding' }).click();
  await expect(page.getByText('Payments are set up.')).toBeVisible();
}

/**
 * Sidebar → Products → Add product, waiting for each page. The dashboard has its own "Add
 * product" button, and the products page header has a help link whose name contains "add
 * products", so match exactly and only once the products page is showing.
 */
export async function openNewProduct(page: Page) {
  await page.getByRole('link', { name: 'Products', exact: true }).first().click();
  await expect(page.getByRole('heading', { name: 'Products', level: 1 })).toBeVisible();
  await page.getByRole('link', { name: 'Add product', exact: true }).first().click();
  await expect(page.getByRole('heading', { name: 'Add product', level: 1 })).toBeVisible();
}

/** Signs out from anywhere in the admin: inside a store it sits in the account menu. */
export async function signOut(page: Page) {
  const direct = page.getByRole('button', { name: 'Sign out' });
  if (!(await direct.isVisible())) {
    await page.locator('summary', { hasText: 'Account menu' }).click();
  }
  await direct.click();
}
