# Audit progress (resume point)

All work is in `D:\shopify` (one folder, no separate worktree), uncommitted on `master` until the
owner says to commit. Started 2026-12-07 from master `008b422`. Previous audit: `securityaudit.md`
(6 Dec 2026, 12 findings); this round re-verified those first.

Paused on 2026-12-07 at the owner's request: remaining testing is **pending** until they say
what to do next.

## Environment and limits

- Local only. No staging or production testing; no load tests; no real payments.
- Machine is under memory pressure (background servers get reaped); heavy suites one at a time.
- Production deploy only after the owner approves and the gates in the checklist pass.

## Status

| Phase                                                  | State   | Notes                                                                                    |
| ------------------------------------------------------ | ------- | ---------------------------------------------------------------------------------------- |
| 0 Skills / agents                                      | done    | `.claude/skills/` (28 incl. `saas-production-audit`), `.claude/agents/` (9)              |
| 1 Discovery                                            | partial | existing docs reused; diagrams/inventories pending                                       |
| 2 Static checks                                        | done    | format 0, typecheck api/admin/storefront 0, lint all packages clean after fixes          |
| 3 Functional (API e2e)                                 | partial | checkout, gift-cards, settings, product-reviews, returns suites pass; full suite pending |
| 3 Playwright                                           | pending | `e2e/account.spec.ts` updated for SEC-01, not run                                        |
| 4-6 Security / tenant isolation                        | done    | no cross-tenant leak found; see `docs/audit/13-initial-findings.md`                      |
| 7 API, 8 DB, 10 performance, load                      | pending |                                                                                          |
| 9 Frontend / a11y / Lighthouse                         | pending | admin dev server crashes (Jest worker); needs a restart by the owner                     |
| 11 Payments (sandbox)                                  | partial | SEC-02/04/05 fixed with tests; SEC-03 blocked on a pricing decision                      |
| 12 AI                                                  | partial | reviewed by the tenant agent only                                                        |
| 13 Infra                                               | done    | INFRA-001..012 recorded; repo-side fixes applied                                         |
| 14-15 Reliability, observability, backup restore drill | pending |                                                                                          |
| 17 Initial report                                      | done    | `docs/audit/13-initial-findings.md`                                                      |
| 18 Remediation                                         | partial | `docs/audit/14-remediation-log.md`                                                       |
| 19-23 Regression, readiness, deploy                    | pending |                                                                                          |

## Pending tests (run these first when resuming)

1. Full API suite: `cd apps/api && pnpm exec vitest run` (47 files; needs the shop_test DB).
2. Re-run `test/checkout.e2e.test.ts` and `test/payments.e2e.test.ts` after the shared
   `webhook-receipts.ts` refactor (written after their last passing run).
3. Playwright `e2e/account.spec.ts` (activation flow) and the rest of `e2e/`.
4. Lint for `packages/contracts/vitest.config.ts` (added after the last lint run).

## Decisions needed from the owner

- SEC-03: should a plan upgrade during a paid month take effect now (free until renewal) or at
  renewal? And may a pending/halted replacement mandate switch the plan?
- AUTHZ-02: should staff with only `orders:read` see buyer email/address (fulfilment needs the
  address), or should those fields need `customers:read`?
- SEC-01 residual: customers who registered before the fix are unverified; force re-verification?

## Command log (this round)

| Command                                     | Exit | Result                                                  |
| ------------------------------------------- | ---- | ------------------------------------------------------- |
| `pnpm audit` (before)                       | 1    | 21 advisories: 2 low, 15 moderate, 4 high               |
| `pnpm audit` (after DEP-01)                 | 0    | No known vulnerabilities found                          |
| `pnpm format:check` (before)                | 2    | 74 files, one unparseable UTF-16 JSON                   |
| `pnpm format:check` (after)                 | 0    |                                                         |
| `turbo run lint` (before)                   | 1    | 3 errors in packages/contracts; others never ran        |
| eslint per package (after)                  | 0    | 1 api error then fixed with --fix; 1 storefront warning |
| `tsc --noEmit` api / admin / storefront     | 0    |                                                         |
| vitest SEC-04 test before fix               | fail | 2 `paid` events for one order                           |
| vitest checkout + gift-cards + settings     | 0    | 28/28                                                   |
| vitest checkout + product-reviews + returns | 0    | 21/21                                                   |
| vitest packages/contracts                   | 0    | all pass (incl. new blog.test.ts)                       |
