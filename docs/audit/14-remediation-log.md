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

## Round 2 (2026-12-08)

### API-01 — split card/gift-card refund asked the provider for the whole amount (Medium)

- **Reproduced first:** `gift-cards.e2e.test.ts` › "issues a card shown once…" now spies on the
  mock provider's `refund`; on the unfixed code it received `amount: 1500` for a 1000 card payment.
- **Root cause:** `orders.service.ts` booked `toPayment` (card share) but called
  `provider.refund` with `input.amount`. A real provider rejects it (refund fails, both rows
  FAILED); a lax one over-refunds.
- **Fix:** send `pending.refund.amount`. Credit note, event, webhook, audit and email keep the total.
- **Result:** gift-cards, payments, razorpay, checkout suites 32/32; tsc 0; eslint 0.

### AI-04 — platform-key Ask AI had SDK default timeout (10 min) and 2 retries (Low)

- **Fix:** `settings/theme-ai.ts` `new Anthropic({ apiKey, timeout: 120_000, maxRetries: 1 })`,
  same bound as `ai/ai-client.ts`. tsc 0. No unit test (constructor option only).

### QA-02 — stale `safe-http.test.ts` expectation

- `fetchImage` returns `finalUrl` since a09454c; the test now also asserts the URL at the end of the
  redirect chain. 7/7.

### API-02 — shopper activate/reset hashed the password before checking the token (Medium)

- **Reproduced first:** `checkout.e2e.test.ts` › "customer accounts…" posts a fake token to
  `/customers/activate` and `/customers/reset` and asserts `PasswordService.hash` is not called;
  failed on the unfixed code (2 calls).
- **Fix:** `customer-auth.service.ts` `completeLink` looks up a live token first (claim still
  re-checked in the transaction); `checkout.controller.ts` adds `@Throttle` 10/min to both routes.
- **Result:** checkout suite 16/16; tsc 0; eslint 0. The 429 is not covered by a test (throttler is
  skipped in `NODE_ENV=test`); same decorator as the working login throttle.

### API-05 — oversized / badly encoded request bodies answered 500 (Low)

- **Reproduced first:** `health.e2e.test.ts` › "answers an oversized or badly encoded body with 4xx"
  got 500 for a 200 kB JSON body.
- **Root cause:** body-parser errors are not `HttpException`s; `toProblem` mapped them to 500,
  logged a stack and reported them to Sentry.
- **Fix:** `common/problem-details.filter.ts` keeps the status of errors carrying `expose: true`
  and a 4xx `status` (413, 415, 400).
- **Result:** health suite 5/5 (413 and 415 asserted); tsc 0; eslint 0.

### DB-01 — retention cleanup and closed-store erasure never ran on short uptimes (Medium)

- **Reproduced first:** new `apps/api/src/jobs/jobs.service.test.ts` (fake timers): after boot
  plus 10 minutes `cleanup` had run 0 times.
- **Root cause:** `setInterval` only; deploys/restarts more often than the 24 h / 6 h period meant
  the jobs never fired (dev DB: 7,893 expired carts since 2026-10-19).
- **Fix:** `jobs.service.ts` gives `cleanup` and `erase-closed-stores` a first run 5 minutes after
  boot (same overlap guard); shutdown clears these timers too.
- **Result:** 2/2 (first run happens once; nothing runs after shutdown); tsc 0; eslint 0.
- **Not done:** deletes are still single statements, not batched. The first production run will
  clear the whole backlog at once; size it before deploying (`SELECT count(*)` on expired carts).

### API-03 — no per-account lockout on shopper sign-in (Medium)

- **Reproduced first:** `checkout.e2e.test.ts` › "customer accounts…": 9 wrong passwords from 9
  different `X-Forwarded-For` addresses, then the right one twice; with the limit disabled the
  11th attempt got 200 instead of 429.
- **Fix:** `customer-auth.service.ts` `login` counts attempts per store + email (SHA-256 key, no
  email stored) in the existing throttler storage (Postgres or Redis): 10 per 15 minutes, then
  15 minutes blocked, 429 "Too many sign-in attempts". Unknown emails are counted the same way,
  so the 429 reveals nothing about which accounts exist. No migration.
- **Trade-off:** someone who knows a shopper's email can lock that account for 15 minutes (same
  as merchant login). Successful sign-ins count too (10 per 15 min is generous for shoppers).
- **Result:** checkout suite 16/16; tsc 0; eslint 0.

### QA-03 — Playwright suite out of date with the UI (36 of 45 failing, no app bug)

- A "Show password" toggle made `getByLabel('Password')` match two elements: locators now use
  `{ exact: true }` (7 files).
- `marketing-seo.spec.ts` belongs to `playwright.marketing.config.ts` (own server on :3220); the
  main config now has `testIgnore` for it.
- `marketing.spec.ts`: template `beauty-classic` no longer exists (now `beauty-glow`, Radiance);
  the essential-only cookie notice became the "Cookie preferences" consent banner on 2026-12-05.

### REL-01 — documented restore left tables owned by `postgres` (Medium, docs)

- **Fix:** `docs/deployment.md` now restores into a fresh `shop_restore` owned by `shop_owner`
  with `pg_restore --role=shop_owner`, checks table owners, then swaps the databases by rename,
  with api/worker stopped. Mirrors `scripts/restore-db.ps1`, which already did this locally.
- **Local drill (2026-12-08):** dump of `shop_dev` with `--no-owner` (as production) restored by
  the new steps into scratch `shop_restore_drill`: pg_restore exit 0; every table owned by
  `shop_owner`; 53 forced-RLS tables, 53 policies; `shop_app` SELECT/INSERT kept; public schema
  ACL without PUBLIC; row counts equal (Product 10/10, Order 6/6, Customer 4/4); `prisma migrate
deploy` as `shop_owner` connects (no pending); `ALTER TABLE` and `CREATE INDEX` as `shop_owner`
  succeed (rolled back). Scratch DB and dump deleted afterwards.
- **Not verified:** the drill ran on the local Postgres 18, not inside the production compose
  stack; the database rename swap and the api/worker stop/start were not exercised.

### AI-01 / API-04 — no per-store cap on platform-paid Ask AI (Medium)

- **Reproduced first:** `theme-editor.e2e.test.ts` › "caps platform-paid Ask AI calls per store per
  day": with `THEME_AI_DAILY_LIMIT=10000` call 31 got 200 instead of 429.
- **Fix:** `settings/theme-editor.ts` counts platform-key calls per store in the throttler storage
  (24 h window) before calling the model; past `THEME_AI_DAILY_LIMIT` (new env, default 30,
  documented in `deploy/env/api.env.example`) it answers 429 and never calls the provider. A
  store's own model (AI design app) is billed to the store and not capped.
- **Result:** theme-editor + ai suites 12/12 (provider not called past the cap; other stores
  unaffected); tsc 0; eslint 0.
- **Owner decision:** 30/day for every plan is a placeholder; per-plan allowances are a pricing call.

### QA-03 (cont.) — more stale Playwright tests

- `createStore` helper: onboarding became a 7-chapter wizard on 2026-12-05 ("Create store" →
  Continue × 6, "Create my store").
- Verify-email resend sends a code now ("Send a new code" / "We sent a new code.").
- 2FA setup: method choice → "Show QR code" → key shown in groups of four → "Turn on two-factor
  authentication" → "Two-factor authentication is on".
- Templates: the industry is a hidden `industry` input in the wizard, not a labelled select.
- Store dashboard: "Welcome to <name>" heading became "Store overview" (name in the store
  switcher link); audit log shows labels ("Store updated") instead of action keys.
- Template catalogue: 530 templates (was 420).
- **State 2026-12-08 (midday):** focused subset 5 of 7; the rest of the suite still stale.

### QA-03 (done) — suite re-baselined against this week's admin redesigns

Every spec was re-run and updated to the current UI; only test code changed, except FE-03 below.

- Store currency now defaults to INR: `createStore` picks USD so price assertions hold.
- New helpers: `openNewProduct` (Products → Add product, exact link names) and `signOut` (inside a
  store, Sign out lives in the top-right account menu).
- Sidebar: Drafts, Purchase orders, Segments, Pages and Blog are children of Orders, Products,
  Customers and Online store; link names matched exactly (the breadcrumb and back links repeat
  them).
- Settings: shipping zones, rates and tax rates are created in side sheets (dialogs).
- Developer tools need the Pro plan: the spec switches the trial store to Pro first.
- Blog: the post editor is a block editor (Title, Summary, Paragraph blocks; "Publish now"
  radio, then "Publish").
- Phone menu: a "Menu" disclosure in the header replaces the old "Menu ·" text.
- Platform console: "Store management" with store cards and per-action popovers; MRR is checked
  as at least the subscribed store's price, because other specs share the test database.
- Templates: Ignite is now a premium style (Buy ₹…, no Apply); the spec asserts that and applies
  the free dark "Footwear Launch" template instead.
- Marketing sitemap: `<lastmod>` is now emitted for editorial articles only (fixed release dates,
  by design); the spec asserts lastmod appears on `/blog/…` URLs only.
- Landing headline is now "Build your online store in India".
- **Result 2026-12-08:** `pnpm exec playwright test` 35/35 passed (exit 0);
  `playwright test -c playwright.marketing.config.ts` 10/10 passed.

## New findings from the Playwright run

- **FE-01 — withdrawn (not a bug).** The "dead Add product button" was the test's locator:
  `getByRole('link', { name: 'Add product' }).first()` matched the page header's help link
  ("How it works", guide `add-products`), which opens the help page in a new tab, so the admin
  tab never navigated. With an exact name match the real button works at once; no product code
  changed.
- **FE-03 (Medium, fixed) — storefront soft 404s.** A missing product, collection, page, blog
  post or policy answered **200** (with `noindex`), for browsers and Googlebot alike: the
  `(store)/loading.tsx` Suspense boundary made Next stream the page shell before `notFound()`
  ran. Evidence before the fix: `e2e/storefront.spec.ts` "missing product → 404" failed with 200;
  a probe got 200 for `/products/nope`, `/collections/nope`, `/pages/nope`, `/blog/nope`. Fix: the
  store-wide loading skeleton moved to `search/` and `cart/`, which never 404. After: those URLs
  return 404, valid pages 200; storefront spec passes. Trade-off: other store pages no longer show
  the skeleton while loading (the previous page stays until the next one is ready).
- **FE-02 — withdrawn (not reproduced).** The admin has no analytics code at all (no GA/GTM
  reference in its source or `.next` build). A probe of `/signup` plus the whole sign-up flow
  logged no analytics requests and no console or CSP errors. On the marketing site GTM loads, GA
  `g/collect` returns 204 and Clarity collects, with no CSP violation. The original report most
  likely came from the storefront help tab that the FE-01 locator opened by mistake.

## Round 2, part 2 (2026-12-08)

### API-06 — N+1 queries in segment and collection lists (Medium, fixed)

- Segments: `list()` ran the full customer-stats aggregate once per segment. Now the stats CTE is
  built once and each segment is a `COUNT(*) FILTER (WHERE …)` column (`countEach`); the
  conditions are still compiled from typed fields with bound values.
- Collections: each rule (tag) collection ran its own product query. `ruleMembers` resolves all
  tags in one query (`unnest(tags)` + `LATERAL … LIMIT 500`), same rule (ACTIVE, has tag), same
  cap and order; an `id` tiebreak was added to both paths so ties order the same way.
- Tests first: `segments.e2e` (4 segments; spy on the per-segment `count`) failed with "called
  4 times"; `catalog.e2e` (rule collections, draft product excluded; spy on `productIds`) failed
  with "called 3 times". Both pass after the fix, with the same counts and ids as before.

### DB-02 — Order (storeId, email) index (Medium, fixed)

- New migration `20261208120000_order_store_email_index`: `CREATE INDEX CONCURRENTLY IF NOT
EXISTS "Order_storeId_email_idx"`, alone in its file (it cannot run in a transaction block),
  so the Order table stays writable while it builds. `@@index([storeId, email])` in the schema.
- Applied to the test database with `prisma migrate deploy`; `prisma migrate diff` from the
  database to the schema reports an empty migration (no drift).
- The case-insensitive (`ILIKE`) email lookups in checkout recovery cannot use this index; they
  are bounded by store and date and were not part of the finding.

### API-08 — refund idempotency (Low, fixed)

- Refund input takes an optional `idempotencyKey` (UUID), stored on the refund rows with a unique
  index on (orderId, paymentId, idempotencyKey). Under the existing order row lock, a key that
  already has live refund rows returns the order without refunding again; the same key with a
  different amount is a 409. Rows that FAILED at the provider give their key up, so a retry after
  a provider failure really retries.
- The admin order page renders a fresh key into the refund form (server-side `randomUUID()`),
  so a double click or a resubmit after a lost response refunds once; a successful refund
  revalidates the page and issues a new key.
- Test first (`payments.e2e`): two concurrent identical requests plus a retry → one refund row,
  one provider call; different amount with the same key → 409; new key → second refund. Before
  the fix the API rejected the key (400). Migration `20261208150000_refund_idempotency_key`;
  `prisma migrate diff` shows no drift.

### DB-07 — paged lists repeat and drop rows (Low, fixed)

- 12 OFFSET-paged queries ordered only by a timestamp (orders, customers, draft orders, returns,
  gift cards, audit log, abandoned checkouts, blog posts, three platform lists, support tickets)
  now add `id` as a tiebreak, so the order is total.
- Test first (`list-paging.e2e`): 300 customers with the same `createdAt`, paged 9 at a time while
  some are updated between pages (as in real use). Before: only 201 distinct customers came back
  (99 repeated, 99 never shown). After: all 300 exactly once. Without the updates the old code
  happened to pass, so the test keeps them.
- Not done: keyset pagination and the full `count` per page (finding's second half).

### DB-05 — foreign keys without an index (Low, fixed)

- A catalogue query found 11 foreign keys with no index leading on their own column (composite
  `(storeId, x)` keys counted as covered when an index starts with `x`): Order.giftCardId,
  Refund.paymentId, Dispute.paymentId, DraftOrder.customerId, GiftCard.customerId,
  PurchaseOrder.locationId, Subscription.planId, PlatformInvoice.subscriptionId,
  ApiToken.createdById, SupportTicket.openedById, SupportTicketMessage.authorId.
- Migration `20261208170000_foreign_key_indexes` (ten small tables, plain CREATE INDEX) and
  `20261208170100_order_gift_card_index` (Order, CONCURRENTLY, alone in its file). Same names in
  the schema; `prisma migrate diff`: no drift; the catalogue query now returns 0 rows.

### Regression after part 2

- After DB-05/07: two full API runs were 339/340, each with one different test timing out under
  memory pressure (1.7 GB free): online-store `beforeAll` (30 s hook) and a sign-up transaction
  over Prisma's 5 s limit (2 small inserts; the password hash is outside it). Both files pass on
  re-run; the six affected files 33/33. Playwright list-heavy specs 8/8. Lint/typecheck 7/7.

- After API-08: API 339/339; full Playwright 35/35 (checkout spec issues a refund through the
  admin form); turbo lint + typecheck 15/15.
- `vitest run` (API): 338/338. `nest build` 0. Playwright segments, admin-catalog, online-store,
  storefront, checkout: 7/7. Lint + typecheck (api, db) 0. `prettier --check .` 0.
