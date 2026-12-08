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

| ID     | Sev    | Status              | Finding                                                                                                                                                                    | Fix                                                                                     |
| ------ | ------ | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| AI-01  | Medium | Confirmed           | No per-store AI quota; throttles key on IP (`app.module.ts:50-58`); platform-key Ask AI uses `max_tokens 16000` on Opus by default. Latent while `ANTHROPIC_API_KEY` unset | Per-store daily budget, throttle by store+user, plan gating                             |
| AI-02  | Low    | Confirmed           | AI usage not audited (only connect/update/disconnect)                                                                                                                      | Usage row per call: action, model, tokens, no prompt text                               |
| AI-03  | Low    | Plausible           | Insights chat (`analytics:read`) sends cost, stock, discount codes, buyer cities to the model                                                                              | Build snapshot from caller's permissions                                                |
| AI-04  | Low    | Confirmed           | `new Anthropic({ apiKey })` in `theme-ai.ts:104`: SDK default 10 min timeout, 2 retries                                                                                    | `{ timeout: 120_000, maxRetries: 1 }`                                                   |
| REL-01 | Medium | Fixed (local drill) | Documented restore (`deployment.md:210`, `--clean --no-owner` as postgres) leaves tables owned by `postgres`; later `migrate deploy` as `shop_owner` likely fails          | Restore into fresh DB with `--role=shop_owner`; stop api/worker first; document RTO/RPO |
| REL-02 | Low    | Confirmed           | Prod backup never verified (`pg_restore --list` missing); backup excluded from health                                                                                      | Verify before `mv`; alert on failure                                                    |
| REL-03 | Low    | Plausible           | Worker shutdown does not await running jobs; leases recover them, duplicates possible                                                                                      | Await in-flight jobs with a cap; `stop_grace_period`                                    |
| REL-04 | Info   | Confirmed           | Single api, worker, Postgres on one host; deploys cause 503s                                                                                                               | Document with RTO/RPO                                                                   |
| OBS-01 | Medium | Confirmed           | No access logs, latency or metrics; request id only on 5xx; no ALS context                                                                                                 | Request-log interceptor, ALS request context, `/metrics` or OTel                        |
| OBS-02 | Medium | Plausible           | `SENTRY_DSN` defaults empty in prod compose                                                                                                                                | Warn or fail when unset with `APP_STAGE=production`                                     |
| OBS-03 | Medium | Confirmed           | No alerting: backups, FAILED outbox, certs, uptime                                                                                                                         | External uptime on `/health/ready`, backup-failure alert, scheduled FAILED-count check  |
| OBS-04 | Low    | Plausible           | Recipient emails in logs (`email.ts:40`, outbox `lastError`); prod compose defaults `EMAIL_TRANSPORT=mailbox`                                                              | Mask emails; fail startup on `mailbox` in production                                    |

## Not verified

Live env values (`SENTRY_DSN`, `EMAIL_TRANSPORT`, `ANTHROPIC_API_KEY`); restore drill (needs an
isolated scratch DB); failure simulations; whether analytics endpoints already expose AI-03 fields.
