# Remediation log

Each fix: root cause, change, regression test, result. All on branch `audit/2026-12-07`.

## SEC-04 — paid side effects ran once per payment instead of once per order (High)

- **Reproduced first:** new test `checkout.e2e.test.ts` › "a second successful payment for one
  order runs the paid side effects only once (SEC-04)" failed on the unfixed code with 2 `paid`
  events for one order.
- **Root cause:** `OrderLifecycle.markPaid` locked only the Payment row. Each attempt has its own
  row, so a second capture re-ran discount use, invoice, gift cards, `orders/paid` and emails.
- **Fix:** `apps/api/src/orders/order-lifecycle.service.ts`. The order transition is claimed with
  a conditional `updateMany` (`paidAt: null`, not cancelled); only the claimant runs the side
  effects. A later capture is recorded as SUCCEEDED (so it can be refunded) plus a
  `duplicate_payment` order event. A cancelled order no longer uses up its discount code.
- **Result:** test passes; checkout, gift-cards and settings suites 28/28.

## SEC-05 — a crashed webhook's receipt swallowed its retries (Medium)

- **Root cause:** any existing `WebhookEvent` row was treated as done, even with `processedAt`
  null (process killed between insert and processing).
- **Fix:** new `apps/api/src/payments/webhook-receipts.ts` (`claimWebhookReceipt`): an unprocessed
  receipt older than a 2-minute lease is taken over; a fresh one returns 503 so the provider
  retries; only a processed one is a duplicate. Used by payment and Connect webhooks. The
  store-gateway return page treats "in flight" as success and shows the order.
- **Test:** `checkout.e2e.test.ts` › "a webhook receipt left unprocessed by a crash does not
  swallow the retry (SEC-05)": stale receipt → processed and order PAID; fresh receipt → 503;
  redelivery after success → duplicate.
- **Not done:** billing receipts (SEC-06) use a different path; open.

## SEC-02 — limited discounts were not held by unpaid orders (Medium)

- **Root cause:** the limit check compared only paid redemptions (`usedCount`), so any number of
  pending orders passed before the first payment.
- **Fix:** `DiscountRules.reserve` (`commerce-rules.ts`) locks the code row and counts
  `usedCount` + this code's unexpired PENDING_PAYMENT orders; `CheckoutService.place` refuses
  when the limit is reached. Holds end when the order is paid (then counted), cancelled or expires.
- **Test:** `settings.e2e.test.ts` › discount test: a second unpaid order with a one-use code is
  refused while the first awaits payment.

## SEC-01 — shopper accounts did not prove email ownership (High)

- **Root cause:** `CustomerAuthService.register` created a password and session for any new
  email. Guest orders attach to customers by email, so whoever registered first could see the
  real owner's later orders.
- **Fix:** a new email now gets the same treatment as an existing guest: a customer row without a
  password and an emailed activation link that sets the password and signs in. The storefront
  message is the same in both cases (also fixes UX-04, which revealed past purchases).
- **Tests:** `checkout.e2e.test.ts` customer-accounts test (register gives no session; the typed
  password does not sign in); shared helper `registerCustomer()` in `test/utils.ts` used by
  product-reviews and returns suites; Playwright `e2e/account.spec.ts` now activates through the
  emailed link (`packages/db/scripts/outbox-link-token.js`). API suites 21/21.
- **Residual:** customers who registered before this fix keep their accounts unverified. Handling
  them needs a `Customer.emailVerifiedAt` column (schema is being edited on master); open.
- **UX change:** registration now takes one extra step (open the email). Owner should be aware.

## DEP-01 — vulnerable dependencies (High)

- nodemailer `^7.0.13` → `^10.1.4` (resolves 10.6.3; 10.6.4 is held back by the repo's
  one-day `minimumReleaseAge`). Usage (`createTransport` + `sendMail`) is unchanged in v10.
- minimatch override range `<11.0.8` → `<11.0.10`.
- **Result:** `pnpm audit` → "No known vulnerabilities found" (was 2 low, 15 moderate, 4 high).

## QA-02 / QA-03 — CI gates red on master

- `pnpm format:check` exit 2 → 0: repo formatted with the pinned Prettier; `audit-evidence/`
  (UTF-16 captures) and the generated `template-preview.html` added to `.prettierignore`.
- `packages/contracts` lint: removed two needless type assertions; fixed BUG-001 below.

## BUG-001 — blog Markdown table cells

- `'\|'` in JavaScript is `'|'`, so pipes in cells broke tables in `/index.md` copies of posts.
  Now `'\\|'`. Test: `packages/contracts/src/blog.test.ts`.

## QA-01 — stale compiled contracts tests

- `packages/contracts/vitest.config.ts` limits tests to `src/**/*.test.ts`.

## INFRA fixes

- INFRA-003: `.dockerignore` excludes `**/*.env`, `deploy/env`, `.coolify-token`, keys, `memory`,
  `audit-evidence`, `reports`.
- INFRA-005 (part): `seed.ts` prints "(password from environment)" instead of SEED_* values.
- INFRA-009: `docker-compose.prod.yml` mounts `pgdata` at `/var/lib/postgresql` (Postgres 18).
- INFRA-002 (part): `scripts/coolify-sync.mjs` has no default panel URL and refuses plain HTTP
  unless `COOLIFY_ALLOW_HTTP=1`. Checked: both guards exit 1 with a clear message.
- INFRA-012 (part): server IP removed from `docs/deployment.md` and the script.
