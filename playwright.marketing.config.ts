import { defineConfig, devices } from '@playwright/test';

process.env.MARKETING_TEST_URL = 'http://localhost:3220';

/** Focused search and rendering regression checks without the API database or admin app. */
export default defineConfig({
  testDir: './e2e',
  testMatch: 'marketing-seo.spec.ts',
  workers: 1,
  timeout: 120_000,
  expect: { timeout: 15_000 },
  reporter: 'list',
  use: { baseURL: process.env.MARKETING_TEST_URL, trace: 'retain-on-failure' },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], channel: process.env.PLAYWRIGHT_CHANNEL },
    },
  ],
  webServer: [
    {
      command: 'node e2e/fixtures/marketing-api.mjs',
      url: 'http://127.0.0.1:4120/health',
      reuseExistingServer: false,
    },
    {
      command:
        'node apps/storefront/node_modules/next/dist/bin/next start apps/storefront --port 3220',
      url: 'http://localhost:3220',
      reuseExistingServer: false,
      timeout: 180_000,
      env: {
        API_URL: 'http://127.0.0.1:4120',
        STOREFRONT_SHARED_SECRET: 'marketing-test-only-not-a-real-secret',
        STOREFRONT_ROOT_DOMAIN: 'localhost:3220',
        ADMIN_PUBLIC_URL: 'http://localhost:3110',
        PUBLIC_API_URL: 'http://127.0.0.1:4120',
      },
    },
  ],
});
