# Phase 7: API review (2026-12-08)

Static review of ~320 routes in 43 controllers (decorator check by script). No servers run.
Baseline held: global AuthGuard with `@Public()` opt-out, token pinned to store, Zod on every
body/query, page size capped at 100, 5xx internals hidden, bearer auth (no CSRF), CORS allow-list,
throttle on real client IP, URI versioning `v1` everywhere.

| ID     | Sev    | Status    | Finding                                                                                                                                                   | Fix / state                                                        |
| ------ | ------ | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| API-01 | Medium | Fixed     | Split card + gift-card refund sent the full amount to the provider (`orders.service.ts:299`)                                                              | Fixed 2026-12-08, see remediation log                              |
| API-02 | Medium | Fixed     | Shopper reset/activate hash the password (Argon2id, 19 MiB) before checking the token; only the global 300/min throttle applies                           | Validate token first; `@Throttle` 5/min on both routes             |
| API-03 | Medium | Fixed     | Shopper login has no per-account lockout (merchant login has one)                                                                                         | Reuse `failedLoginCount`/`lockedUntil`, or throttle on store+email |
| API-04 | Medium | Fixed     | Platform-funded theme AI has no per-store quota (same as AI-01)                                                                                           | Per-store daily counter, per-plan allowance                        |
| API-05 | Low    | Fixed     | Oversized/badly encoded body returns 500 (and reports to Sentry) instead of 413/415                                                                       | Map 4xx `status` errors in `problem-details.filter.ts`             |
| API-06 | Medium | Confirmed | N+1: segments run one customer aggregate each (`segments.ts:123`); rule collections one tag query each                                                    | Lazy/cached counts or one CTE; grouped tag query                   |
| API-07 | Low    | Confirmed | Unpaginated lists (discounts, blog with body, suppliers, segments, storefront collections); privacy export includes order `accessTokenHash`/`checkoutKey` | `take`/paginate; drop `body` from list; `select` in export         |
| API-08 | Low    | Plausible | Admin refunds have no idempotency key; double submit refunds twice                                                                                        | `Idempotency-Key` unique on (orderId, key)                         |

Suspected, not verified: deep offsets (page 10,000 × 100); product CSV export built in memory;
orders export (50k rows) as one JSON string. Not covered: latency measurements, compression,
OpenAPI vs implementation, per-route logic of the 27 public storefront routes.
