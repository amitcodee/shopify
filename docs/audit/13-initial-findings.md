# Initial findings — production audit, 7 December 2026

Branch `audit/2026-12-07` from master `008b422`. Local Windows machine only: no staging or
production was tested in this round. Evidence labels follow `securityaudit.md`: **LOCAL** (a
test ran current code against the local test database), **SOURCE** (code traced, scenario not
executed), **DEPENDENCY** (registry advisory), **NOT VERIFIED**.

## Summary

| Severity | Found | Fixed on this branch | Open | Blocked on a decision |
| -------- | ----: | -------------------: | ---: | --------------------: |
| High     |     7 |                    4 |    2 |                     1 |
| Medium   |    12 |                    5 |    6 |                     1 |
| Low      |     9 |                    3 |    6 |                     0 |

"Partly fixed" items count as open. Not counted above: INFRA-004 (informational) and the five
items carried over from the 6 December audit (bottom table).

No cross-tenant data leak was found (store A reading or changing store B's data). See
[07-multi-tenant-audit.md](07-multi-tenant-audit.md) for the controls checked.

## Findings

### Security and payments

| ID        | Sev    | Title                                                                                                                                           | Evidence                            | Status                                                               |
| --------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | -------------------------------------------------------------------- |
| SEC-01    | High   | New shopper accounts got a session without proving the email; later guest orders attach to them                                                 | LOCAL                               | Fixed                                                                |
| SEC-02    | Medium | A limited discount could be taken by many unpaid orders before the first was paid                                                               | LOCAL                               | Fixed                                                                |
| SEC-03    | High   | Authorising a replacement plan mandate switches the plan (and cancels the old mandate) before any charge                                        | SOURCE                              | Fixed: change applies at renewal once paid (billing-plan-change.e2e) |
| SEC-04    | High   | A second successful payment for one order repeated invoice, gift cards, webhook, emails, discount use                                           | LOCAL (reproduced: 2 `paid` events) | Fixed                                                                |
| SEC-05    | Medium | A webhook receipt left by a crashed process swallowed every retry of that event                                                                 | LOCAL                               | Fixed (payments + Connect)                                           |
| SEC-06    | Medium | Billing webhook receipts never set `processedAt` and are never released on error                                                                | SOURCE                              | Open (mitigated by the 10-minute billing sweep)                      |
| AUTHZ-01  | Medium | Webhook subscriptions keep sending order data after their creator is removed or the token revoked                                               | SOURCE                              | Open (needs a schema column; schema is under edit on master)         |
| AUTHZ-02  | Medium | `orders:read` alone exposes buyer email and address (list, detail, CSV export); webhook topics demand `customers:read` for the same data        | SOURCE                              | Accepted: order staff see buyer contact (fulfilment, Shopify model)  |
| AUTHZ-03  | Low    | Support ticket routes need no permission at all (any member or token)                                                                           | SOURCE                              | Open                                                                 |
| AUTHZ-04  | Low    | A non-owner with `staff:manage` can strip a peer who holds more permissions                                                                     | SOURCE                              | Open                                                                 |
| TENANT-01 | Low    | The BYPASSRLS platform client is used in ~14 non-platform services; every use checked filters by store, but the doc says "platform module only" | SOURCE                              | Open (doc or refactor)                                               |
| UX-04     | Low    | Register response said "We found your previous orders", revealing that an email had bought before                                               | SOURCE                              | Fixed with SEC-01                                                    |

### Dependencies and code quality

| ID      | Sev    | Title                                                                                                               | Evidence                          | Status                                         |
| ------- | ------ | ------------------------------------------------------------------------------------------------------------------- | --------------------------------- | ---------------------------------------------- |
| DEP-01  | High   | 21 advisories (4 high): nodemailer 7.0.13, minimatch 11.0.9                                                         | DEPENDENCY                        | Fixed: `pnpm audit` → no known vulnerabilities |
| QA-01   | Low    | Contracts tests would also run stale compiled tests from `dist/`                                                    | SOURCE                            | Fixed (vitest include)                         |
| QA-02   | Medium | CI's first gate `pnpm format:check` fails on master (74 files; a UTF-16 JSON in `audit-evidence/` cannot be parsed) | LOCAL exit 2                      | Fixed                                          |
| QA-03   | Medium | `pnpm lint` fails on master in `packages/contracts` (3 errors), so turbo never lints the other packages             | LOCAL exit 1                      | Fixed                                          |
| BUG-001 | Low    | Blog Markdown export did not escape `                                                                               | ` in table cells (`'\|'`is just`' | '` in JS)                                      | LOCAL test | Fixed |

### Infrastructure

| ID        | Sev    | Title                                                                                                             | Status                                                                                                                 |
| --------- | ------ | ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| INFRA-001 | High   | A Razorpay test key id and secret remain in public git history (`prbl.md`, ce65fe4)                               | Open: owner says rotated (pendingtask.md), NOT VERIFIED here                                                           |
| INFRA-002 | High   | Coolify API token sent over plain HTTP to a hard-coded public IP                                                  | Partly fixed: no default URL, HTTP needs explicit `COOLIFY_ALLOW_HTTP=1`; panel TLS + token rotation are owner actions |
| INFRA-003 | High   | `deploy/env/*.env` and `.coolify-token` were not in `.dockerignore`; `COPY . .` puts them in build/migrate layers | Fixed                                                                                                                  |
| INFRA-004 | Info   | OpenAPI reference public in production (`API_DOCS` defaults on)                                                   | Kept: it documents the merchant developer API; decision recorded                                                       |
| INFRA-005 | Medium | Live stack defaults to `APP_STAGE=staging`; seed printed passwords to logs                                        | Partly fixed: seed no longer prints env passwords. Switching the live stage is an owner action                         |
| INFRA-006 | Medium | Backups unencrypted, same host, restore untested, media not backed up                                             | Open: needs storage target and owner approval                                                                          |
| INFRA-007 | Medium | CI does not gate deploys; actions pinned by tag; no secret/image scan                                             | Open                                                                                                                   |
| INFRA-008 | Medium | No memory/CPU limits; admin and storefront have no health checks                                                  | Open                                                                                                                   |
| INFRA-009 | Medium | Prod compose mounted Postgres 18 data at the old path                                                             | Fixed (matches the Coolify file)                                                                                       |
| INFRA-010 | Low    | Base images pinned by tag, not digest; migrate image runs as root                                                 | Open                                                                                                                   |
| INFRA-011 | Low    | Redis password passed on the command line                                                                         | Open                                                                                                                   |
| INFRA-012 | Low    | Live-site captures and internal notes (with the server IP) are committed                                          | Partly fixed: IP removed from docs/deployment.md and the script; `pendingtask.md` is owner-maintained                  |

### Carried over from the 6 December audit, not code-fixed here

| ID     | Status                                                                                  |
| ------ | --------------------------------------------------------------------------------------- |
| OPS-01 | Redis "down" on live readiness: NOT VERIFIED (no live calls this round)                 |
| OPS-02 | `APP_VERSION` still defaults to `0.0.0-dev`; no build step sets it                      |
| UX-01  | Pricing still advertises "Integrations (Google Sheets and more)"; no Sheets code exists |
| UX-02  | Grievance page text promises a named officer unconditionally                            |
| UX-03  | Homepage now compares a template count with a style count                               |

## Fix details

See [14-remediation-log.md](14-remediation-log.md).

## Not covered in this round

Browser/UI, accessibility, Lighthouse, load tests, Playwright suite, backup restore drill, staging
and production verification. Reasons: the local admin dev server crashes (Jest worker), the machine
reaps background servers under memory pressure, and no staging access was given for this round.
