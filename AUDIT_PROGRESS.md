# Audit progress (resume point)

All work is in `D:\shopify` (one folder, no separate worktree), round 2 committed on branch
`audit/2026-12-08` (not merged to master, not deployed). Started 2026-12-07 from master `008b422`. Previous audit: `securityaudit.md`
(6 Dec 2026, 12 findings); this round re-verified those first.

Paused on 2026-12-07; resumed 2026-12-08 at the owner's request (pending tests, then Phases 7, 8,
12, 14, 15 as read-only reviews).

## Environment and limits

- Local only. No staging or production testing; no load tests; no real payments.
- Machine is under memory pressure (background servers get reaped); heavy suites one at a time.
- Production deploy only after the owner approves and the gates in the checklist pass.

## Status

| Phase                                                  | State            | Notes                                                                                                     |
| ------------------------------------------------------ | ---------------- | --------------------------------------------------------------------------------------------------------- |
| 0 Skills / agents                                      | done             | `.claude/skills/` (28 incl. `saas-production-audit`), `.claude/agents/` (9)                               |
| 1 Discovery                                            | partial          | existing docs reused; diagrams/inventories pending                                                        |
| 2 Static checks                                        | done             | format 0, typecheck api/admin/storefront 0, lint all packages clean after fixes                           |
| 3 Functional (API e2e)                                 | done             | 2026-12-08 full suite 337/337 with all round-2 fixes                                                      |
| 3 Playwright                                           | done             | re-baselined (QA-03): main 35/35, marketing 10/10; FE-01/FE-02 withdrawn, FE-03 fixed                     |
| 4-6 Security / tenant isolation                        | done             | no cross-tenant leak found; see `docs/audit/13-initial-findings.md`                                       |
| 7 API, 8 DB, 10 performance, load                      | done             | 7/8 reviewed and fixed; Lighthouse + bounded k6 (20 VUs, 0 errors, p95 < 90 ms)                           |
| 9 Frontend / a11y / Lighthouse                         | done             | axe: 27 pages, 0 violations (A11Y-01..03 fixed); Lighthouse 7 pages (`18-scans-and-accessibility.md`)     |
| 11 Payments (sandbox)                                  | partial          | SEC-02/04/05 fixed with tests; SEC-03 blocked on a pricing decision                                       |
| 12 AI                                                  | done             | `15-ai-reliability-observability.md` (AI-01..04)                                                          |
| 13 Infra                                               | done             | INFRA-001..012 recorded; repo-side fixes applied                                                          |
| 14-15 Reliability, observability, backup restore drill | done (repo side) | REL-01..04 reviewed; access log, Sentry warning, failed-outbox alert, email masking; restore drill passed |
| 17 Initial report                                      | done             | `docs/audit/13-initial-findings.md`                                                                       |
| 18 Remediation                                         | partial          | round 2: API-01/02/03/05, AI-01/04, DB-01, REL-01 (local drill), QA-02/03, FE-03, API-06/08, DB-02/05/07  |
| 19-23 Regression, readiness, deploy                    | pending          |                                                                                                           |

## Pending tests (run these first when resuming)

All done 2026-12-08: API 338/338, Playwright main 35/35, marketing 10/10, contracts tests,
lint, typecheck and format all exit 0. Before any Playwright run, rebuild what changed
(`pnpm --filter @repo/api build`, `next build` in apps/admin or apps/storefront): it serves the
built output. Never run the API suite and Playwright at the same time (shared test DB).

Released 2026-12-08 (PR #1 merged, deployed, 25/25 live checks). Still open for the owner: SENTRY_DSN in Coolify, uptime monitor on /api/v1/health/ready, APP_VERSION in Coolify, PERF-01 (GTM vs landing LCP), DB-06 platform-table grants (accepted risk). Decisions: made (see below).

## Decisions (owner delegated them to Claude, 2026-12-08)

- SEC-03 → plan changes in a paid period take effect at renewal, once the new mandate's first
  charge succeeds; the old mandate is cancelled at cycle end; a failed first charge changes
  nothing. During a trial the change applies at once. Billing page shows the pending change.
  Fixed with `test/billing-plan-change.e2e.test.ts` (failed before).
- AUTHZ-02 → accepted: `orders:read` keeps buyer name, email and address (fulfilment needs them;
  Shopify's model). Webhook topics keep the stricter `customers:read`. Redacting would touch list,
  detail, export, timeline text and invoices for little gain.
- SEC-01 residual → no forced re-verification: new sign-ups are protected; pre-fix accounts can't
  be told apart without data we don't have, and a blanket password reset hurts real shoppers.
- AI-01 → 30 Ask-AI requests per store per day on every plan; revisit per plan with usage data.

## Command log (this round)

| Command                                              | Exit | Result                                                         |
| ---------------------------------------------------- | ---- | -------------------------------------------------------------- |
| `pnpm audit` (before)                                | 1    | 21 advisories: 2 low, 15 moderate, 4 high                      |
| `pnpm audit` (after DEP-01)                          | 0    | No known vulnerabilities found                                 |
| `pnpm format:check` (before)                         | 2    | 74 files, one unparseable UTF-16 JSON                          |
| `pnpm format:check` (after)                          | 0    |                                                                |
| `turbo run lint` (before)                            | 1    | 3 errors in packages/contracts; others never ran               |
| eslint per package (after)                           | 0    | 1 api error then fixed with --fix; 1 storefront warning        |
| `tsc --noEmit` api / admin / storefront              | 0    |                                                                |
| vitest SEC-04 test before fix                        | fail | 2 `paid` events for one order                                  |
| vitest checkout + gift-cards + settings              | 0    | 28/28                                                          |
| vitest checkout + product-reviews + returns          | 0    | 21/21                                                          |
| vitest packages/contracts                            | 0    | all pass (incl. new blog.test.ts)                              |
| 2026-12-08 vitest checkout + payments                | 0    | 23/23 after webhook-receipts refactor                          |
| 2026-12-08 eslint contracts vitest.config            | 0    | file is in the eslint ignore list; 0 errors                    |
| 2026-12-08 vitest full API suite                     | 1    | 333/334; safe-http stale expectation (QA-02), fixed 7/7        |
| 2026-12-08 API-01 test before fix                    | fail | provider asked for 1500 on a 1000 card payment                 |
| 2026-12-08 gift-cards+payments+razorpay+co           | 0    | 32/32 after API-01 fix                                         |
| 2026-12-08 API-02 test before fix                    | fail | `hash` called 2 times for fake tokens                          |
| 2026-12-08 checkout suite                            | 0    | 16/16 after API-02 fix                                         |
| 2026-12-08 playwright (main config)                  | 1    | 9/45; password locator + stale marketing tests (QA-03)         |
| 2026-12-08 API-03 test, limit disabled               | fail | 11th sign-in got 200 instead of 429                            |
| 2026-12-08 vitest full API suite (round 2)           | 0    | 337/337                                                        |
| 2026-12-08 playwright re-run                         | —    | stopped by the system (low memory); not completed              |
| 2026-12-08 AI-01 test, cap disabled                  | fail | call 31 got 200 instead of 429                                 |
| 2026-12-08 theme-editor + ai suites                  | 0    | 12/12 after AI-01 fix                                          |
| 2026-12-08 restore drill (local scratch DB)          | 0    | owners shop_owner, RLS/policies/grants kept, migrate ok        |
| 2026-12-08 playwright subset (4 specs)               | 1    | 5/7 after test updates; FE-01 later withdrawn (locator)        |
| 2026-12-08 storefront 404 probe (before)             | —    | 200 for missing product/collection/page/post (FE-03)           |
| 2026-12-08 storefront 404 probe (after)              | —    | 404 for those, 200 for valid pages                             |
| 2026-12-08 playwright (main config, full)            | 0    | 35/35 after QA-03 re-baseline and FE-03 fix                    |
| 2026-12-08 playwright (marketing config)             | 0    | 10/10                                                          |
| 2026-12-08 vitest full API suite (final)             | 0    | 338/338 (55 files)                                             |
| 2026-12-08 turbo lint + typecheck                    | 0    | 15/15 tasks; 1 old storefront warning (unused disable)         |
| 2026-12-08 prettier --check .                        | 0    |                                                                |
| 2026-12-08 turbo test (non-API packages)             | 0    | contracts 11 files pass                                        |
| 2026-12-08 API-06 segments test before fix           | fail | per-segment count called 4 times                               |
| 2026-12-08 API-06 collections test (before)          | fail | per-collection productIds called 3 times                       |
| 2026-12-08 DB-02 migrate deploy + diff               | 0    | index applied; schema vs DB: empty migration (no drift)        |
| 2026-12-08 FE-02 probes (admin, marketing)           | —    | admin: no GA, no CSP errors; marketing: GA 204, no CSP         |
| 2026-12-08 vitest full API suite (part 2)            | 0    | 338/338                                                        |
| 2026-12-08 playwright 5 related specs                | 0    | 7/7                                                            |
| 2026-12-08 API-08 test before fix                    | fail | idempotency key rejected (400): no retry protection            |
| 2026-12-08 vitest full API suite (API-08)            | 0    | 339/339                                                        |
| 2026-12-08 playwright full (after API-08)            | 0    | 35/35                                                          |
| 2026-12-08 DB-07 paging test before fix              | fail | 201 of 300 customers seen (99 repeated/missing)                |
| 2026-12-08 DB-05 unindexed FK query                  | —    | 11 before; 0 after the two migrations; no drift                |
| 2026-12-08 gitleaks git (182 commits)                | 1    | 10 test fixtures; after .gitleaksignore: exit 0                |
| 2026-12-08 osv-scanner pnpm-lock (949 pkgs)          | 0    | 0 vulnerabilities                                              |
| 2026-12-08 trivy fs vuln+misconfig                   | 0    | 0 vulns; 2 reviewed postgres Dockerfile flags                  |
| 2026-12-08 semgrep (4 rulesets, 788 files)           | 0    | 2 findings: GCM tag length (fixed), 1 false positive           |
| 2026-12-08 crypto test before SAST-01 fix            | fail | 4-byte GCM tag accepted                                        |
| 2026-12-08 axe main (19 pages) before fixes          | 1    | search aria-controls (critical), theme/404 contrast            |
| 2026-12-08 axe main + marketing after fixes          | 0    | 0 violations; marketing suite 11/11                            |
| 2026-12-08 lighthouse 7 pages + k6                   | 0    | perf 76–96; k6 1,168 req, 0 failed, p95 < 90 ms                |
| 2026-12-08 ZAP quick scan admin/landing/api          | 0    | no High; nosniff on static files fixed (ZAP-01)                |
| 2026-12-08 FINAL vitest full API suite               | 0    | 343/343 (57 files)                                             |
| 2026-12-08 FINAL playwright main                     | 0    | 37/37 (incl. accessibility scan)                               |
| 2026-12-08 FINAL playwright marketing                | 0    | 11/11 (incl. accessibility scan)                               |
| 2026-12-08 FINAL turbo lint + typecheck              | 0    | 15/15; prettier --check 0                                      |
| 2026-12-08 API-07/DB-10 tests before fixes           | fail | export had accessTokenHash; 251 collections; lock taken early  |
| 2026-12-08 FINAL-2 vitest full API suite             | 0    | 346/346 (58 files)                                             |
| 2026-12-08 FINAL-2 playwright main                   | 0    | 38/38                                                          |
| 2026-12-08 FINAL-2 playwright marketing              | 0    | 11/11                                                          |
| 2026-12-08 FINAL-2 lint + typecheck + format         | 0    | 15/15; prettier clean                                          |
| 2026-12-08 FINAL-3 vitest / playwright / marketing   | 0    | 352/352 (60 files) / 38/38 / 11/11                             |
| 2026-12-08 FINAL-3 lint + typecheck + format         | 0    | 15/15; prettier clean                                          |
| 2026-12-08 FINAL-4 vitest                            | 0    | 355/355 (61 files)                                             |
| 2026-12-08 FINAL-4 playwright main                   | 1    | 37/38; account.spec timed out once, passed 2/2 re-runs         |
| 2026-12-08 FINAL-4 marketing / lint+types / format   | 0    | 11/11; 15/15 after one lint fix; prettier clean                |
| 2026-12-08 GitHub CI on PR #1 (after merging master) | 0    | check + images green (fixed format, REDIS_PASSWORD, store 404) |
| 2026-12-08 PR #1 merged → Coolify deploy edd14d6     | 0    | Success; migrate ran before api                                |
| 2026-12-08 live read-only checks (25)                | 0    | 25/25: health, ready, headers, nosniff, 404s, admin, store     |
