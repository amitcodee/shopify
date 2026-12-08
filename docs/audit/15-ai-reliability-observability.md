# Phases 12, 14, 15: AI, reliability, observability (2026-12-08)

Read-only source review. No live systems were touched. Findings below do not repeat
`13-initial-findings.md`. Spot-checked by the lead: `theme-ai.ts:104`, `env.ts:110`,
`docker-compose.coolify.yml:153,171`, `docs/deployment.md:210`.

## Already solid

- AI keys per store, encrypted, only a hint returned; provider hosts fixed; redirects refused.
- Linked pages fetched via the SSRF-safe client and labelled untrusted; no tool calling; theme
  changes validated per key and saved only to the draft; no model output rendered as HTML.
- Outbound timeouts on Razorpay, gateways, Postmark, SMTP; DB pool and statement timeouts
  configurable; outbox retries with dead letter; jobs use SKIP LOCKED; liveness/readiness probes.

## Findings

| ID     | Sev    | Status              | Finding                                                                                                                                                                                                             | Fix                                                                                     |
| ------ | ------ | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| AI-01  | Medium | Confirmed           | No per-store AI quota; throttles key on IP (`app.module.ts:50-58`); platform-key Ask AI uses `max_tokens 16000` on Opus by default. Latent while `ANTHROPIC_API_KEY` unset                                          | Per-store daily budget, throttle by store+user, plan gating                             |
| AI-02  | Low    | Confirmed           | AI usage not audited (only connect/update/disconnect)                                                                                                                                                               | Usage row per call: action, model, tokens, no prompt text                               |
| AI-03  | Low    | Plausible           | Insights chat (`analytics:read`) sends cost, stock, discount codes, buyer cities to the model                                                                                                                       | Build snapshot from caller's permissions                                                |
| AI-04  | Low    | Confirmed           | `new Anthropic({ apiKey })` in `theme-ai.ts:104`: SDK default 10 min timeout, 2 retries                                                                                                                             | `{ timeout: 120_000, maxRetries: 1 }`                                                   |
| REL-01 | Medium | Fixed (local drill) | Documented restore (`deployment.md:210`, `--clean --no-owner` as postgres) leaves tables owned by `postgres`; later `migrate deploy` as `shop_owner` likely fails                                                   | Restore into fresh DB with `--role=shop_owner`; stop api/worker first; document RTO/RPO |
| REL-02 | Low    | Confirmed           | Prod backup never verified (`pg_restore --list` missing); backup excluded from health                                                                                                                               | Verify before `mv`; alert on failure                                                    |
| REL-03 | Low    | Plausible           | Worker shutdown does not await running jobs; leases recover them, duplicates possible                                                                                                                               | Await in-flight jobs with a cap; `stop_grace_period`                                    |
| REL-04 | Info   | Confirmed           | Single api, worker, Postgres on one host; deploys cause 503s                                                                                                                                                        | Document with RTO/RPO                                                                   |
| OBS-01 | Medium | Fixed (part)        | Access log: one JSON line per request (request id, method, route pattern, status, latency; never raw paths or query strings), warn on 5xx or > 1 s. `ACCESS_LOG` (default on outside tests). Metrics/OTel not added | `/metrics` or OTel when an infra choice exists                                          |
| OBS-02 | Medium | Fixed               | API warns at startup when production runs without `SENTRY_DSN`                                                                                                                                                      | —                                                                                       |
| OBS-03 | Medium | Fixed (part)        | Hourly `failed-outbox-alert` job: an error + Sentry report when messages fail after all retries. Uptime, backup and certificate alerts need the owner's monitoring service                                          | External uptime on `/health/ready`, backup-failure alert                                |
| OBS-04 | Low    | Fixed               | Mailbox log masks recipients (`p***@example.com`); `mailbox` transport already refused in production                                                                                                                | —                                                                                       |

## Not verified

Live env values (`SENTRY_DSN`, `EMAIL_TRANSPORT`, `ANTHROPIC_API_KEY`); restore drill (needs an
isolated scratch DB); failure simulations; whether analytics endpoints already expose AI-03 fields.
