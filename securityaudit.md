# Make E Shop security and quality audit

**Assessment date:** 6 December 2026  
**Target:** https://makeeshop.in and its linked admin, API and demo storefront  
**Local source revision:** `3aedf223ff5338a34ea36caa42a89580fe10fc54`  
**Saved live-response window:** 07:08:29–07:24:13 UTC / 12:38:29–12:54:13 IST  
**Report status:** Completed for the scope below; authenticated end-to-end testing remains outstanding.  
**Overall assessment:** High-priority source defects require remediation and staging verification. No live account takeover, data breach or payment bypass was performed or demonstrated.

## 1. Executive assessment

The public pages and basic access controls worked in the sampled requests. HTTP redirects to HTTPS; the main HTML responses carry nonce-based CSP, HSTS and framing protections. Unauthenticated API requests, a fabricated admin session and an unsigned billing webhook were rejected. These are useful controls, but they do not resolve the business-logic problems identified in the source.

The highest-priority problems are:

1. **A shopper identity can be established without proving email ownership.** Later guest orders are associated by that same email, creating a path to future order/address disclosure.
2. **An authenticated Razorpay mandate can change paid-plan entitlements before its first subscription charge.** It can also cause cancellation of the previous mandate.
3. **Multiple payment attempts for one order are not handled idempotently at the order level.** Separate successful payments repeat fulfillment-related side effects.

Other actionable findings cover limited-discount overuse, interrupted webhook recovery, outdated dependencies, degraded Redis health, an advertised integration without an implementation found in this checkout, incomplete grievance contact content, inconsistent template counts, stale compiled tests and missing release identification.

**Finding count: 12 — 3 High, 6 Medium, 3 Low.** These are report findings, not twelve proven production exploits. The dependency finding groups 21 advisory records across two packages rather than counting each advisory as a separate proven application vulnerability.

No application fixes, deployments, production configuration changes, real purchases, refunds, emails or account creation were made during this audit.

## 2. Scope, approach and evidence strength

### Scope actually exercised

| Perspective                    | Work performed                                                                                                                                                                                                       |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Visitor / prospective merchant | Read homepage, pricing, template catalog, security and policy content; inspect signup/login entry pages, public links and redirects.                                                                                 |
| Shopper                        | Fetch demo catalog, a product, search with/without results, cart, empty checkout and unauthenticated account entry. Inspect returned HTML and stream redirects.                                                      |
| Adversarial tester             | Unauthenticated API probes; invalid admin cookie; framework-prefetch header; unsigned webhook; empty login payload; harmless search escaping; CORS preflight; two accidental-file exposure checks.                   |
| Source reviewer                | Trace customer identity, checkout, discounts, payment state transitions, billing, webhook receipts, staff authorization, tenant context, uploads, SSRF protections, configuration, cookies, public claims and tests. |
| Local tester                   | Execute real service methods against stubbed persistence/provider boundaries; run existing database-free API tests and contract tests; query current npm dependency advisories.                                      |

### Evidence labels

- **LIVE:** The saved HTTP response directly demonstrates the observation.
- **LOCAL:** A test executed current service code with controlled stubs. It demonstrates the code branch, not deployed database behavior or a real provider transaction.
- **SOURCE:** The implementation was traced, but the complete scenario was not executed.
- **DEPENDENCY:** The registry reports an affected package/version. Application reachability needs separate analysis.
- **UNTESTED:** No result is claimed.

### Material limitations

- Browser automation failed with `The browser access host is unavailable`. There was **no rendered-browser interaction, screenshot review, mobile viewport test, keyboard walkthrough, console capture or accessibility certification**. Reading server-rendered HTML is not equivalent to clicking through a functioning browser.
- No dedicated staging credentials or two disposable tenants were supplied. Merchant login/MFA, staff roles, tenant-to-tenant access, customer recovery, upload forms and completed checkout were not tested end to end against production.
- No database integration suite was run. Its normal global setup applies migrations; this audit instead used an isolated configuration that loads no `.env`, migrates nothing and uses no real payment provider.
- No load test, password guessing, account enumeration campaign, destructive payload, private-network probe, customer record enumeration or payment submission was performed.
- TLS certificate verification succeeded for the HTTPS requests using the client's trust store. Cipher inventory, certificate expiry, DNS/email authentication and origin firewall configuration were not audited.
- The live health endpoint reports `0.0.0-dev`, so the deployed commit could not be matched to the local revision. A local defect must be verified on the deployed release before describing it as a confirmed live exploit.
- Earlier security-review documents were used as context, not accepted as proof that previous fixes are deployed or still effective.

### Evidence artifacts

- [HTTP manifest](audit-evidence/http-manifest.json): 39 requests, exact URLs, methods, supplied headers/bodies, status codes, server dates, response file paths and SHA-256 body hashes.
- [HTTP analysis](audit-evidence/http-analysis.json): status totals, escaping checks, document size and Next.js stream redirects.
- [Audit reproduction tests](audit-evidence/source-validation.test.ts) and [isolated configuration](audit-evidence/vitest.config.mts).
- [API and reproduction test results](audit-evidence/source-validation-results.txt).
- [Source contract test results](audit-evidence/contracts-source-tests.txt) and [default contract test results](audit-evidence/contracts-tests.txt).
- [Dependency audit](audit-evidence/dependency-audit.json) and [concise advisory inventory](audit-evidence/dependency-summary.json).

## 3. Prioritized finding register

Severity reflects potential application impact and prerequisites. Priority is the recommended work order. No CVSS score is assigned where live reachability or deployment parity is unverified.

| ID     | Severity | Priority | Finding                                                                                     | Evidence             |
| ------ | -------- | -------- | ------------------------------------------------------------------------------------------- | -------------------- |
| SEC-01 | High     | P1       | New shopper accounts do not prove email ownership before receiving a session                | LOCAL + SOURCE       |
| SEC-02 | Medium   | P1       | Discount usage limits do not reserve uses before payment                                    | LOCAL + SOURCE       |
| SEC-03 | High     | P1       | Mandate authentication switches plan entitlements before a subscription charge              | LOCAL + SOURCE       |
| SEC-04 | High     | P1       | Multiple payments can repeat one order's paid side effects                                  | LOCAL + SOURCE       |
| SEC-05 | Medium   | P1       | An interrupted webhook receipt can permanently suppress a retry                             | LOCAL + SOURCE       |
| DEP-01 | Medium   | P1       | Dependency advisory backlog: Nodemailer runtime dependency and minimatch tooling dependency | DEPENDENCY + SOURCE  |
| OPS-01 | Medium   | P2       | Live readiness reports Redis down                                                           | LIVE, observed twice |
| UX-01  | Medium   | P2       | Pro pricing advertises Google Sheets integrations without an implementation found           | LIVE + SOURCE        |
| UX-02  | Medium   | P2       | Grievance page promises a named officer but renders only generic support contact            | LIVE + SOURCE        |
| QA-01  | Low      | P2       | Default contract tests collect stale compiled tests                                         | LOCAL                |
| UX-03  | Low      | P3       | Homepage counts retired styles as currently available free styles                           | LIVE + SOURCE        |
| OPS-02 | Low      | P2       | Public release identifier remains `0.0.0-dev`                                               | LIVE + SOURCE        |

## 4. Security and payment findings

### SEC-01 — Unverified shopper registration enables email pre-registration abuse

**Severity:** High. **Confidence:** High in source behavior; production exploitation untested.  
**Category:** Identity verification / account pre-registration / object authorization chain.

**Affected implementation**

- `apps/api/src/customers/customer-auth.service.ts`: `register()` creates a new customer with `passwordHash` and immediately returns `createSession()`.
- `apps/api/src/checkout/checkout.service.ts:255`: guest checkout upserts the customer by `(storeId, email)` and associates the order with that customer ID.
- `apps/api/src/customers/customer-auth.service.ts`: `account()` and `accountOrder()` authorize order access using the session's customer ID.
- `apps/api/src/checkout/checkout.service.ts:786`: the public order representation includes the shipping address.

**Observed behavior**

When the email has no existing customer row, registration establishes a usable password and session without sending an ownership challenge. The isolated reproduction confirms a session is created and the email outbox is not called.

The existing-guest branch is safer: it sends an activation link before assigning a password. That does not protect the reverse sequence, where somebody registers an email first and its real owner later checks out as a guest.

**Safe staging reproduction**

1. Use a disposable store and an email address owned by the test team that has no customer record there.
2. From browser A, register that address and keep the resulting session without opening the mailbox.
3. From browser B, check out as a guest with the same address using sandbox payment and synthetic shipping information.
4. In browser A, request the account's orders and the newly created order.

**Expected:** Access to orders associated with an email requires verified ownership.  
**Code-derived actual:** Both paths share the same customer identity, allowing the original registrant to access later orders through the account endpoints.

**Impact and prerequisites**

An attacker must pre-register an email before its legitimate owner has an account/guest record in that store. Later guest purchases can become visible to that attacker, including delivery information and purchase history. This is not proof that arbitrary existing accounts can be taken over.

**Remediation**

- Require a single-use email challenge for every new shopper account before creating an authenticated session.
- Store pending registration separately, or keep the customer unverified without an active password/session.
- Review guest-order linking: use verified identity rather than email equality alone for account access.
- Review already-created unverified identities and revoke affected sessions as part of migration; fixing only future signup leaves existing pre-registrations intact.

**Acceptance test:** The four-step sequence must not expose the later order before mailbox verification; expired, reused and wrong-store activation tokens must fail.

**Evidence:** `SEC-01` test in [source-validation.test.ts](audit-evidence/source-validation.test.ts). The complete guest-order disclosure chain is source-traced, not a live order test.

### SEC-02 — Limited-use discounts can be applied to too many pending orders

**Severity:** Medium. **Confidence:** High in the timing flaw; database concurrency reproduction outstanding.  
**Category:** Business-logic race / missing reservation.

**Affected implementation**

- `apps/api/src/commerce/commerce-rules.ts:90–124`: `evaluate()` checks `usedCount` without reserving a use.
- `apps/api/src/commerce/commerce-rules.ts:127–137`: `redeem()` increments only after payment and caps the counter at `usageLimit`.
- `apps/api/src/checkout/checkout.service.ts:226`: checkout accepts the evaluation and persists the discounted price.
- `apps/api/src/orders/order-lifecycle.service.ts:562`: redemption occurs after a successful payment.

**Observed behavior**

Two evaluations both accept a code with one use left. The test executes the real evaluator and confirms it makes no reservation write. The source then preserves both discounted order totals while the post-payment counter can stop at one.

**Safe staging reproduction**

1. Create a code with `usageLimit = 1` and `usedCount = 0`.
2. Create two independent carts and place both online-payment orders before paying either.
3. Pay both through a sandbox gateway.
4. Compare the number of discounted paid orders with the code's counter.

**Expected:** At most one order can claim the final use.  
**Code-derived actual:** Both can be priced with the discount; capping the counter hides the excess rather than preventing it.

**Impact:** Merchants can lose control of promotional budgets and reporting can undercount actual discounted purchases. Stock and per-email pending-order limits constrain some cases but do not enforce the discount's global usage limit.

**Remediation:** Atomically reserve a discount use when placing an order, include active reservations in availability, release on cancellation/expiry, and consume that same reservation once on payment. Do not reject or silently reprice an already successful payment.

**Acceptance test:** Concurrent placement for a one-use code yields one successful reservation; timeout releases it; retries and duplicate payment events consume it once; the ledger reconciles with paid and reserved orders.

### SEC-03 — Billing treats mandate authentication as sufficient for a plan switch

**Severity:** High. **Confidence:** High in the service transition; real gateway flow untested.  
**Category:** Payment state / entitlement authorization.

**Affected implementation:** `apps/api/src/platform/billing.service.ts:564–644`, especially `authorised`, the old-mandate cancellation and assignment of `data.planId`.

**Observed behavior**

`authenticated`, `active`, `pending` and `halted` all enter the block that changes `planId`, provider reference and billing interval. For a replacement mandate, the previous mandate can be cancelled before the new subscription pays.

The local test supplies an authenticated subscription with `paid_count: 0` and no billing period. The real service still writes the Pro plan and asks the stub provider to cancel the previous subscription.

Razorpay distinguishes subscription authentication from its charge/active lifecycle; future-start subscriptions can remain authenticated before their first charge. See [Razorpay subscription states](https://razorpay.com/docs/payments/subscriptions/states/).

**Safe staging reproduction**

1. Start with a Standard subscription still within its paid period.
2. Begin an upgrade to Pro with a future-start sandbox mandate.
3. Authenticate the new mandate while confirming no subscription invoice has been paid.
4. Apply/sync that provider state and inspect plan features, previous mandate state and invoice history.

**Expected:** Preserve current paid entitlements and record a pending upgrade until the defined paid activation condition occurs.  
**Actual in the local test:** The target plan is applied on authentication alone, and the old mandate cancellation is requested.

**Impact:** Premature access to paid features, billing discontinuity and unclear cancellation/recovery behavior. This does not demonstrate indefinite free service: period checks, grace periods and later provider states can constrain duration. If temporary upgrades are intentional, they need an explicit policy and abuse-resistant accounting rather than an incidental state mapping.

**Remediation:** Separate mandate authorization, payment settlement and entitlement activation. Validate the target plan and payment period, retain the previous mandate until the agreed transition point, and make concurrent sync/webhook processing conditional on the current subscription revision.

**Acceptance test:** `authenticated` with zero paid invoices leaves the current paid plan intact; the verified first subscription charge activates the pending plan exactly once; failed and stale replacement mandates cannot cancel or overwrite the current subscription.

### SEC-04 — Payment idempotency is scoped to the payment row, not the order

**Severity:** High. **Confidence:** High in both tested service paths; gateway/database concurrency untested.  
**Category:** Double payment / repeated financial side effects.

**Affected implementation**

- `apps/api/src/checkout/checkout.service.ts:677–754`: `openPayment()` calls the provider and creates a payment without a serialized order-level check/reuse.
- `apps/api/src/payments/store-gateways/adapters.ts`: several adapters create a fresh reference for each attempt; a shared idempotency key does not guarantee identical behavior across providers.
- `apps/api/src/orders/order-lifecycle.service.ts:534–590`: `markPaid()` locks the payment row, returns for the same successful payment, but does not make paid-order side effects conditional on a first order-level transition.
- `apps/api/src/orders/order-lifecycle.service.ts:776–821`: purchased gift-card issuance loops through the order's gift-card lines.

**Observed behavior**

Two simultaneous local calls to `openPayment()` produce two provider calls and two local payment records with a non-idempotent provider stub. When two distinct payments on one order succeed, `markPaid()` invokes paid-order webhooks, discount redemption and gift-card issuance twice. Replaying the same payment is correctly ignored.

**Safe staging reproduction**

1. Use one synthetic unpaid order and a test provider that creates separate references per attempt.
2. Concurrently resume/open payment twice.
3. Complete both sandbox payment attempts.
4. Check charges, order events, issued gift cards, confirmation emails, discounts and outbound `orders/paid` notifications.

**Expected:** Payment attempts are serialized/reused appropriately; fulfillment and issuance occur once per order. Any second captured payment is recorded as an overpayment requiring reconciliation.  
**Actual in the local tests:** Separate payments trigger the order's paid side effects twice.

**Impact and limits**

Possible duplicate charges and notifications, repeated external fulfillment instructions, inconsistent discount accounting and repeated gift-card issuance. Two genuine successful provider payments are required for the demonstrated repeated-side-effect path; this is not an unsigned-webhook or free-money exploit. The gift-card method invocation was observed with a spy; actual gift-card rows were not created.

**Remediation**

- Introduce a consistent order/payment locking order or a conditional order transition.
- Ensure only the first valid payment transition runs fulfillment, issuance and notification side effects.
- Use a durable attempt record and stable provider idempotency semantics; serialize or reconcile attempts where the provider does not offer them.
- Record additional captured payments distinctly and offer a reliable refund/reconciliation workflow.
- Add uniqueness/idempotency constraints for per-order gift-card units and outbox business events.

**Acceptance test:** Concurrent opening and distinct payment successes still produce one order fulfillment/issuance event; all charges remain visible and reconcile correctly. Include cancellation-vs-payment races and gift-card/split-payment cases.

### SEC-05 — Webhook deduplication can discard an unprocessed retry

**Severity:** Medium. **Confidence:** High in the retry branch; process-crash integration test outstanding.  
**Category:** Crash consistency / durable event processing.

**Affected implementation:** `apps/api/src/payments/payment-webhooks.service.ts`, private `process()`.

**Observed behavior**

The service first inserts a unique webhook receipt. If the insert reports a duplicate, it immediately acknowledges the event without checking `processedAt`. Business processing and the later `processedAt` update happen separately. Ordinary exceptions delete the receipt, but abrupt process termination cannot execute that cleanup.

**Safe staging reproduction**

1. Insert/receive a valid sandbox event and terminate its worker after receipt insertion but before the order update.
2. Confirm the receipt has no `processedAt` value.
3. Deliver the same signed event again.
4. Inspect whether the payment transition is attempted.

**Expected:** An unfinished receipt is recoverable.  
**Actual in the local duplicate branch test:** The service returns `{received: true, duplicate: true}` without invoking payment processing. It does not distinguish completed and unfinished receipts.

**Impact:** A successfully paid order can remain unpaid locally after a crash. Additional provider events or a separate reconciliation path may recover particular cases, but retries of this event alone do not repair them. Billing subscription sync and pending-refund polling are not proof of general checkout-payment recovery.

**Remediation:** Use an inbox with explicit pending/processing/processed states, a lease or atomic claim, and recovery of stale claims. Commit the business transition and processed marker together when feasible, or make the transition idempotent and replayable. Do not acknowledge an event as complete solely because its receipt exists.

**Acceptance test:** Kill the worker at each receipt/processing/commit boundary, retry, and confirm exactly one eventual business transition.

## 5. Dependencies and operational findings

### DEP-01 — Current lockfile has unresolved security advisories

**Severity:** Medium for the application finding; registry severities include High. **Priority:** P1.  
**Evidence:** Fresh successful registry query via `pnpm audit --json`; command exits 1 because advisories exist.

| Registry result        | Count |
| ---------------------- | ----: |
| Critical               |     0 |
| High                   |     4 |
| Moderate               |    15 |
| Low                    |     2 |
| Total advisory records |    21 |

Twenty records affect the direct runtime dependency `nodemailer@7.0.13`. One low advisory affects `minimatch@11.0.9` through the development dependency `@nestjs/cli`.

**Reachability assessment**

`apps/api/src/email/email.ts:103–125` constructs a server-controlled SMTP transport and explicitly sends only `from`, `to`, `replyTo`, `subject`, `text` and `html`. The reviewed path does not expose a caller-controlled `raw` mail object, custom envelope size, JSON transport or OAuth token-fetch configuration. The shared email contract bounds addresses to 254 characters and validates their format. These constraints materially reduce several reported attack paths.

Therefore this audit confirms an **affected dependency**, not demonstrated file read, SSRF, recipient injection, credential theft or denial of service in Make E Shop. For example, the [Nodemailer raw-message advisory](https://github.com/nodemailer/nodemailer/security/advisories/GHSA-p6gq-j5cr-w38f) concerns a message option absent from this wrapper. The [address-parser advisory](https://github.com/nodemailer/nodemailer/security/advisories/GHSA-v53p-9fqp-m79j) warrants reviewing every recipient source, especially if future features accept richer address data.

**Impact:** Avoidable exposure to known vulnerable library code, release-gate failures and risk when email features expand. Actual deployed dependency versions remain unverified.

**Remediation:** Upgrade Nodemailer through a compatibility-tested path to a supported release outside all listed affected ranges; the collected inventory's highest minimum patch is `10.1.4`. Update the minimatch/tooling chain to a patched release (`11.0.10` or later for the cited advisory). Re-run the audit after updating because advisories change. Do not apply unreviewed major-version overrides to silence the scan.

**Acceptance test:** Audit has no unresolved High/Critical findings; approved exceptions document reachability. Exercise SMTP TLS, reset/verification emails, recipient handling, HTML/text rendering and outbox retries with a test mailbox. No production email was sent here.

The repository CI contains `pnpm audit --audit-level high`; the sampled dependency inventory would fail that gate. CI was not run remotely during this audit.

### OPS-01 — Redis is degraded on the live deployment

**Severity:** Medium. **Evidence:** LIVE on two requests several minutes apart.

`GET https://api.makeeshop.in/api/v1/health/ready` returned HTTP 200 with:

```json
{ "status": "ok", "database": "up", "redis": "down" }
```

Evidence: [first response](audit-evidence/api-ready.json), [repeat response](audit-evidence/ready-repeat.json), and their timestamps in the manifest.

**Impact:** Redis-backed caching/invalidation is unavailable from the API's perspective, and rate limiting may use the PostgreSQL fallback. That can increase database traffic and latency. Redis being down does **not** prove throttling is disabled or the database is unhealthy: fallback behavior exists and its local unit tests passed.

`health.controller.ts` intentionally does not fail readiness for Redis, so an HTTP-status-only monitor will miss this degradation.

**Remediation:** Check Redis service health, connection URL, credentials, container networking and error logs. Add a separate degraded-dependency alert while retaining the application's intentional readiness/fallback behavior. Check cross-instance invalidation and throttling during failover.

**Acceptance test:** Readiness repeatedly reports Redis up; simulate Redis failure only in staging and verify shared limiting, bounded latency and recovery/invalidation behavior.

### OPS-02 — The live service cannot identify its deployed release

**Severity:** Low. **Evidence:** LIVE + SOURCE.

The health response reports `version: "0.0.0-dev"`. `apps/api/src/config/env.ts:58` uses that default when a build version is not set.

**Impact:** Operators cannot use this signal to verify that a security patch is deployed, distinguish instances during rollout or correlate failures to a release. This was a concrete audit limitation. The string alone does not prove the application is running in development mode.

**Remediation:** Inject an immutable image/commit/build identifier, record the migration version in authenticated operational diagnostics, and verify consistent rollout across API, worker, admin and storefront.

**Acceptance test:** The health/build signal maps to the deployed artifact and the release record lists all component versions. Avoid adding secrets or internal infrastructure details to public health output.

## 6. User experience and test-quality findings

### UX-01 — Pro pricing advertises an integration not found in the implementation

**Severity:** Medium. **Evidence:** LIVE claim + SOURCE implementation gap.

The live Pro pricing card includes “Integrations (Google Sheets and more)”. The renderer at `apps/storefront/src/components/landing/pricing-page.tsx:198` displays this whenever the plan has the `integrations` flag.

The reviewed API/admin source contains the plan feature flag and generic developer-token/webhook support, but no Google Sheets connection, authorization, synchronization service or merchant configuration flow was found. Earlier project notes also describe this as a flag without a built integration. Those notes support the source search; they are not deployment proof.

**Reproduction:** Open `/pricing`, read the Pro feature, then compare with the implemented integration routes/services and settings screens. An authenticated live search for the feature remains outstanding.

**Impact:** Merchants can purchase Pro expecting an available connection that the reviewed product cannot provide.

**Remediation:** Remove or clearly mark the claim as planned until there is a working supported connection. Generic API/webhook access should be described as such. If the integration exists outside this repository, link its actual setup and support documentation and verify that journey.

**Acceptance test:** Every marketed paid feature has a reachable, working merchant setup flow and a successful end-to-end integration test.

### UX-02 — Grievance contact content is incomplete

**Severity:** Medium for user trust/support completeness. **Evidence:** LIVE + SOURCE. No statutory compliance conclusion is made.

The live `/legal/grievance` page says the officer's name and contact details appear below. The returned page contains only `support@makeeshop.in` and a suggested email subject, without a named officer.

The UI renders business/complaint-contact fields conditionally (`legal-pages.tsx:245`, `business-details.tsx:56`). This allows the page to publish its promise even when those fields are absent.

**Impact:** A user following the named grievance route cannot identify the contact promised by the page. This is a directly observable content/configuration defect; legal applicability requires a separate review.

**Remediation:** Populate verified business and grievance details, or adjust the page to accurately describe the available escalation channel. Add publication validation for required fields. Verify both the recipient and the support procedure internally.

**Acceptance test:** The page renders the real designated name and contact information, and the listed route is handled. No test complaint was sent during this audit.

### QA-01 — The default test command executes stale generated contract tests

**Severity:** Low. **Evidence:** LOCAL, reproduced.

Commands and outcomes:

```text
pnpm --filter @repo/contracts test
20 files: 19 passed, 1 failed
88 tests: 84 passed, 4 failed
Failure location: dist/themes.test.js

node packages/contracts/node_modules/vitest/vitest.mjs run --root packages/contracts src
10 files passed; 44 tests passed
```

The failing generated tests expect 540 templates and retired template choices, while the current source tests expect the active 420-template catalog. `tsconfig.build.json` excludes source test files from new output, but does not remove old compiled tests already present in `dist`.

**Impact:** Local test status depends on historical build artifacts, duplicate tests inflate counts and stale failures obscure current regressions. This is not evidence that the current source theme tests fail or that a clean CI checkout has the same failure.

**Remediation:** Configure test discovery to include only source tests and exclude generated output; clean build outputs in the build workflow. Re-run under the project's declared Node version as well: this machine ran Node `22.21.1`, while the project requests `>=24.11.0 <25`.

**Acceptance test:** The documented default command runs the same source suite after clean and incremental builds, with no `dist/**/*.test.js` collected.

### UX-03 — The homepage's free-style count includes retired designs

**Severity:** Low. **Evidence:** LIVE + SOURCE.

The homepage describes 30 free styles and 15 premium styles across 12 industries, while the catalog reports 240 free + 180 paid = 420 templates. The active catalog has 35 styles per industry: 20 free + 15 paid.

`home-cinematic.tsx:217` subtracts premium styles from all `THEME_STYLES`, including compatibility-only retired styles. The actual template catalog excludes retired styles.

**Impact:** Inconsistent product claims and unclear design availability.

**Remediation:** Derive all counts from the active catalog, using distinct active style IDs and their pricing metadata. Keep retired styles available for existing stores without counting them as new catalog choices.

**Acceptance test:** Homepage, pricing, filters and catalog counts agree: 420 active templates, 240 free, 180 paid, 12 industries, 35 active styles per industry for this revision.

## 7. Live test results and observations

The evidence manifest contains 39 saved requests: 25 HTTP 200, one 204, one 301, three 307, one 308, two 400, two 401 and four 404. An initial successful HEAD reachability check is not counted among those 39 saved request/response pairs. Initial sandbox/browser failures are tooling limitations, not site outages.

| Test                                         | Observed result                                                     | Interpretation                                                                          |
| -------------------------------------------- | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| HTTP root                                    | 301 to HTTPS                                                        | HTTPS redirection observed.                                                             |
| `www` root                                   | 308 to apex                                                         | Canonical redirect observed.                                                            |
| Homepage, pricing, templates                 | 200 with content                                                    | Public acquisition pages respond. Content defects are recorded above.                   |
| Admin login/signup                           | 200 with form markup                                                | Entry pages render server content; submission and browser behavior untested.            |
| Admin `/platform`, no session                | 307                                                                 | Unauthenticated page access redirected.                                                 |
| Admin `/platform`, fabricated cookie         | 307 to `/login?expired=1`                                           | Cookie presence alone did not grant access.                                             |
| Admin `/platform`, `next-router-prefetch: 1` | 307 to `/login?expired=1`                                           | Backend auth still enforced despite middleware matcher exemption.                       |
| API `/auth/me`, no bearer                    | 401                                                                 | No anonymous identity data returned.                                                    |
| API `/storefront/shop`, unsigned             | 401                                                                 | Signed storefront boundary enforced for this route.                                     |
| Login with `{}`                              | 400, field validation errors                                        | Missing credentials rejected without attempting a real account login.                   |
| Billing webhook with `{}`, no signature      | 400, invalid signature                                              | Unsigned billing input rejected. Other webhook variants not live-tested.                |
| CORS with `Origin: https://audit.invalid`    | 204; no `Access-Control-Allow-Origin`                               | No CORS grant to the arbitrary origin. `Allow-Credentials: true` alone is not a bypass. |
| Unknown API route                            | 404, problem JSON                                                   | No stack trace in sampled error.                                                        |
| Unknown marketing route                      | 404                                                                 | Proper not-found status in the sampled route.                                           |
| Root `/.env`, `/.git/HEAD`                   | 404                                                                 | Neither file exposed at the checked URLs; not a comprehensive secret scan.              |
| Demo home/product                            | 200 with catalog and product data                                   | Public catalog paths work at HTTP/HTML level.                                           |
| Search `linen`                               | One matching product                                                | Basic search result found.                                                              |
| Search random absent product                 | Zero results with recovery copy                                     | Empty search state present.                                                             |
| Search inert markup plus quotes              | Escaped text; no raw `<audit-probe>` element                        | Basic output escaping observed. Not a full reflected/stored/DOM XSS test.               |
| Demo cart without cookie                     | Empty cart + continue-shopping link                                 | Empty state present.                                                                    |
| Demo checkout without cart                   | HTTP 200 streaming response containing redirect to `/cart`          | Next.js stream redirect; not classified as a stuck checkout from raw status alone.      |
| Demo account without session                 | HTTP 200 streaming response containing redirect to `/account/login` | Account gate indicated; destination interaction untested.                               |
| Root robots and sitemap                      | 200                                                                 | Both available; every sitemap URL was not crawled.                                      |
| Admin robots                                 | 200 with `Disallow: /`                                              | Crawler exclusion present; robots is not an access control.                             |
| Readiness                                    | Redis down, database up, twice                                      | OPS-01.                                                                                 |

### Headers and session design

- Normal homepage, demo and admin HTML responses had CSP, HSTS, `nosniff` and framing protections. Homepage CSP used a nonce and `strict-dynamic`, without script `unsafe-inline`/`unsafe-eval` in the sampled response.
- Different sampled requests received different nonce values. This does not prove all cache paths handle nonces correctly.
- Source setters use HttpOnly, Secure in production, SameSite=Lax, host-scoped cookies for normal cart/customer/admin sessions. A newly issued authenticated production cookie was not obtained, so this is source evidence.
- The prefetch-header admin redirect lacked the middleware security headers. Access still failed correctly; record this as a hardening follow-up, not an authentication bypass. Consider static defense headers for responses outside the proxy matcher.
- `http://api:4000` appears in image CSP origins. It reveals a generic internal service name; no secret was exposed, and CSP also upgrades insecure requests. Remove internal-only origins from public policy if unnecessary, but do not treat this alone as SSRF.

### Performance and accessibility observations

- Homepage HTML was **630,906 bytes uncompressed**. A compression-enabled fetch reported **58,992 transferred bytes** with `Content-Encoding: gzip`; the saved body is decompressed HTML. A claim that compression is absent would be incorrect.
- Homepage HTML contains **144 image elements**. Much of the content is template preview markup. This merits a rendered-browser performance check, but image count alone does not establish poor LCP or a download of every image.
- No missing `alt` attributes were found by the simple HTML extraction on sampled homepage, pricing, login, demo-home and product image tags. Quality of alternative text, visual contrast, focus behavior, screen-reader behavior and touch targets remain untested.
- The demo advertises a placeholder merchant contact and sample catalog. This is acceptable only if the experience is clearly intended as a demo. No emails or orders were sent to that placeholder.

## 8. Source controls reviewed without a new confirmed defect

This section records positive implementation evidence, not a blanket security guarantee.

| Area                  | Evidence reviewed                                                                                               | Limit                                                                                 |
| --------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Staff authentication  | Global auth guard; hashed random sessions; disabled-user checks; TOTP replay-step claim                         | Full login/recovery and revocation races not exercised against DB.                    |
| Tenant authorization  | `StoreAccessGuard` verifies membership and permissions; `TenantDb.run()` establishes tenant transaction context | Actual deployed RLS policies/roles and cross-tenant endpoints not integration-tested. |
| API-token restriction | Store-scoped path check and case-insensitive denial of token-management paths                                   | Current source inspected; deployed fix unverified.                                    |
| Staff invitations     | Current inviter authority rechecked at acceptance                                                               | Role-change race tests not run.                                                       |
| Customer exports      | Order export data requires `orders:read`                                                                        | Live permissions untested.                                                            |
| Payment authenticity  | Signature validation and amount/currency checks; live unsigned billing event rejected                           | Race/idempotency defects remain; signature checking alone is insufficient.            |
| SSRF protection       | Public-address checks, DNS pinning, no webhook redirects; image redirect revalidation and byte limits           | Existing unit tests passed; no production private-network requests sent.              |
| Uploaded images       | Decode/re-encode to WebP; SVG refused; size/pixel limits; constrained media key                                 | Real upload UI/object-storage permissions untested.                                   |
| Custom domains        | TXT proof, verified-owner conflict checks, uniqueness logic                                                     | No DNS changes or takeover attempts made.                                             |
| Raw SQL / XSS review  | Reviewed queries use bound parameters; structured-data rendering uses escaping helper patterns                  | This was a targeted review, not proof of absence across all code paths.               |
| Rate limiting         | Shared Redis/Postgres implementation, tighter auth limits                                                       | No live threshold or multi-instance load test; Redis degradation recorded.            |
| Platform MFA          | Current Coolify compose defaults `REQUIRE_PLATFORM_2FA` to true                                                 | Effective live environment and administrator enrollment unverified.                   |

## 9. Local validation ledger

### Executed service/unit tests

```powershell
node apps/api/node_modules/vitest/vitest.mjs run --config audit-evidence/vitest.config.mts
```

**Result: 11 files passed, 89 tests passed.** This consists of 83 existing database-free API tests and six audit characterization tests.

The six audit tests assert that undesirable behavior is present. Their passing result confirms the reproduction, **not** a security pass or a fix:

1. New customer gets a session without email verification.
2. Two evaluations both accept a one-use discount before redemption.
3. Authenticated/zero-charge subscription updates the target plan and cancels the old mandate.
4. Two distinct successful payments repeat paid-order side effects; same-payment replay does not.
5. An already inserted event is acknowledged without checking whether processing completed.
6. Concurrent payment opening creates two payment records with a non-idempotent provider stub.

Existing API unit coverage in this run includes TOTP/crypto, configuration validation, pricing, health, Redis/fallback behavior, gateway adapters, Stripe payment/connect behavior, billing-state helpers and safe outbound HTTP. Stubs/local test servers are used; successful tests do not certify production configuration.

### Contract tests

- Source-only: **44/44 passed** across 10 files.
- Default command: **84 passed, 4 failed**, because it additionally collected stale generated tests; see QA-01.

### Environment and reproducibility

- Node `22.21.1`; pnpm `10.34.7`. Project-declared Node range is `>=24.11.0 <25`; repeat release checks under that range.
- SWC native-cache permissions prevented the initial sandbox test run. The approved retry outside the sandbox passed; no application fix was needed for that tooling issue.
- Initial dependency audit could not access the registry from the sandbox. The approved network retry produced the saved advisory inventory.
- No `.env` secrets were read into the report. The audit test configuration intentionally omits the application's normal database/global setup.
- No production database integration test, build, deployment or remote CI run is represented as completed.

## 10. Remediation sequence

### P1 — Before treating this release as security-verified

1. Fix SEC-01 and plan handling for existing unverified shopper accounts.
2. Fix SEC-03 with an explicit entitlement activation policy.
3. Fix SEC-04 and SEC-05 together: durable payment attempts, order-level idempotency and recoverable webhook receipts.
4. Implement discount reservation/accounting for SEC-02.
5. Upgrade and test affected dependencies; document any approved exception with actual reachability evidence.
6. Run the P1 reproductions in an isolated database and provider sandbox, then deploy a release with an identifiable build ID.

### P2 — Operational reliability and truthful user journeys

1. Restore/diagnose Redis and alert on degradation.
2. Correct the integrations claim or deliver and verify the feature.
3. Complete the grievance contact content.
4. Restrict test discovery to source, use the declared Node version, and make release identifiers reliable.

### P3 — Consistency and measured front-end quality

1. Correct active template counts.
2. Measure homepage/template rendering and Core Web Vitals on a representative mobile connection.
3. Review headers on middleware-exempt responses and remove unnecessary public policy origins.

## 11. Required staging and browser follow-up matrix

Use two disposable stores, owner/admin/restricted-staff users, two shopper identities, synthetic addresses, a test mailbox and payment-provider sandbox credentials. These tests are **not completed** by this report.

| Area                 | Required cases                                                                                                    | Pass condition                                                                             |
| -------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Tenant isolation     | Swap store/product/customer/order/media/support IDs between the two stores; try scoped tokens                     | No cross-store data or write effects; denied requests do not disclose sensitive existence. |
| Staff permissions    | Read-only tokens, revoked membership, downgraded inviter, export permissions, webhook topic permissions           | Current role caps every route and asynchronous effect.                                     |
| Shopper identity     | Pre-registration, guest-first registration, reset, activation replay, disabled customer, cross-store token        | Email ownership precedes account/order access; revocation is consistent.                   |
| Merchant identity    | Wrong/expired sessions, reset replay, lockout recovery, MFA replay and concurrent use                             | Correct denial, bounded lockout and no MFA/session bypass.                                 |
| Checkout             | Quantity boundaries, unavailable variant, changed price, currency, tax/shipping, idempotency and two-tab behavior | Server totals are authoritative and repeat submissions do not create unintended orders.    |
| Discounts            | Final-use contention, cancellation, expiry, zero-total, COD and duplicate callbacks                               | Reservations and paid uses reconcile without overuse.                                      |
| Payments             | Distinct attempts, duplicate/out-of-order events, incorrect amount/currency, worker crash, late payment           | Every charge reconciles; exactly one fulfillment/issuance per order.                       |
| Subscriptions        | Future-start mandate, authentication without charge, upgrade failure, cancellation, stale events                  | Entitlements follow the defined paid-period policy.                                        |
| Refunds / gift cards | Concurrent refund, late failure, partial refund, simultaneous redemption and paid gift-card purchase              | Balance and issuance invariants hold; no repeated units/refunds.                           |
| Uploads / content    | Unsupported format, misleading MIME, oversized dimensions, review ownership, unsafe links                         | Bounded resource use and no active content or unauthorized attachment access.              |
| Domains              | Concurrent claims, changed verification, ownership revocation, routing/cache propagation                          | Only verified current ownership routes traffic.                                            |
| Browser/mobile       | Menus, dialogs, filters, variants, add/remove cart, validation, back/refresh, consent toggles                     | Usable at small/large viewports with mouse, touch and keyboard.                            |
| Privacy/analytics    | Opt-out, opt-in, withdrawal, storefront separation; inspect actual network requests                               | Runtime behavior matches the published choice and policy.                                  |
| Resilience           | Redis unavailable, database timeout, gateway timeout, interrupted deployment                                      | Bounded failure, recovery and visible alerts without inconsistent orders.                  |
| Operations           | Deployment identity, restore rehearsal, TLS renewal, DNS email records, log redaction                             | Evidence exists for the actual deployed environment.                                       |

## 12. Dependency advisory inventory

All entries below came from the saved registry response. They are not all demonstrated application attack paths. Minimum patched versions are advisory-specific; select a release that clears the complete current inventory.

| Package                    | Severity | Advisory                                                                                                                | Minimum patch |
| -------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------- | ------------- |
| nodemailer 7.0.13          | Low      | [GHSA-c7w3-x93f-qmm8](https://github.com/advisories/GHSA-c7w3-x93f-qmm8) — envelope size command injection              | 8.0.4         |
| nodemailer 7.0.13          | Moderate | [GHSA-vvjj-xcjg-gr5g](https://github.com/advisories/GHSA-vvjj-xcjg-gr5g) — transport-name command injection             | 8.0.5         |
| nodemailer 7.0.13          | Moderate | [GHSA-268h-hp4c-crq3](https://github.com/advisories/GHSA-268h-hp4c-crq3) — List header comment injection                | 8.0.9         |
| nodemailer 7.0.13          | Moderate | [GHSA-wqvq-jvpq-h66f](https://github.com/advisories/GHSA-wqvq-jvpq-h66f) — JSON transport access restriction bypass     | 8.0.9         |
| nodemailer 7.0.13          | High     | [GHSA-p6gq-j5cr-w38f](https://github.com/advisories/GHSA-p6gq-j5cr-w38f) — raw-message access restriction bypass        | 9.0.1         |
| nodemailer 7.0.13          | Moderate | [GHSA-8m3c-c648-2xjj](https://github.com/advisories/GHSA-8m3c-c648-2xjj) — legacy content-resolution restriction bypass | 9.1.1         |
| nodemailer 7.0.13          | Moderate | [GHSA-wmmp-3585-3rmp](https://github.com/advisories/GHSA-wmmp-3585-3rmp) — IDN domain validation                        | 9.1.0         |
| nodemailer 7.0.13          | High     | [GHSA-2x7j-588g-ccc2](https://github.com/advisories/GHSA-2x7j-588g-ccc2) — quadratic address parsing                    | 9.1.0         |
| nodemailer 7.0.13          | Moderate | [GHSA-cc9r-2j5m-2m83](https://github.com/advisories/GHSA-cc9r-2j5m-2m83) — comment/domain validation                    | 9.1.0         |
| nodemailer 7.0.13          | Moderate | [GHSA-6vj9-mwq6-2f5v](https://github.com/advisories/GHSA-6vj9-mwq6-2f5v) — cross-transport DNS/TLS cache                | 10.0.2        |
| nodemailer 7.0.13          | Moderate | [GHSA-8vvx-rff5-p5rq](https://github.com/advisories/GHSA-8vvx-rff5-p5rq) — nested recipient stack exhaustion            | 10.0.2        |
| nodemailer 7.0.13          | High     | [GHSA-v53p-9fqp-m79j](https://github.com/advisories/GHSA-v53p-9fqp-m79j) — parser fallback backtracking                 | 10.0.6        |
| nodemailer 7.0.13          | High     | [GHSA-r7g4-qg5f-qqm2](https://github.com/advisories/GHSA-r7g4-qg5f-qqm2) — OAuth token TLS validation                   | 8.0.8         |
| nodemailer 7.0.13          | Moderate | [GHSA-39m8-27wv-hr27](https://github.com/advisories/GHSA-39m8-27wv-hr27) — DKIM header unfolding                        | 10.0.10       |
| nodemailer 7.0.13          | Moderate | [GHSA-8c8m-p3m8-cjg8](https://github.com/advisories/GHSA-8c8m-p3m8-cjg8) — nested comment parsing                       | 10.1.4        |
| nodemailer 7.0.13          | Moderate | [GHSA-m943-m63m-w62w](https://github.com/advisories/GHSA-m943-m63m-w62w) — address-group parsing                        | 10.1.4        |
| nodemailer 7.0.13          | Moderate | [GHSA-85x2-q946-cp5h](https://github.com/advisories/GHSA-85x2-q946-cp5h) — quoted address parsing                       | 10.1.4        |
| nodemailer 7.0.13          | Moderate | [GHSA-4ffr-jq9g-5ffx](https://github.com/advisories/GHSA-4ffr-jq9g-5ffx) — SMTP AUTH parser backtracking                | 10.0.13       |
| nodemailer 7.0.13          | Moderate | [GHSA-g73g-hqqh-jr95](https://github.com/advisories/GHSA-g73g-hqqh-jr95) — angle-address comment parsing                | 10.0.13       |
| nodemailer 7.0.13          | Moderate | [GHSA-4g23-2xm8-66gc](https://github.com/advisories/GHSA-4g23-2xm8-66gc) — SMTP reply parsing                           | 10.0.10       |
| minimatch 11.0.9, Nest CLI | Low      | [GHSA-3924-r96c-gp9w](https://github.com/advisories/GHSA-3924-r96c-gp9w) — shared matcher cache weighting               | 11.0.10       |

## 13. Release decision

Do not describe this release as fully penetration-tested or cleared for the identified account/payment scenarios. Fix and integration-test the P1 issues, identify the deployed artifact, and complete the authenticated/browser matrix before security sign-off. The public-page and negative-access checks in this report are useful evidence, but they are a bounded sample rather than proof that every route or user journey is safe.
