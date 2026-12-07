---
name: production-audit-2026-12
description: State of the 2026-12-07 production audit (master prompt in test.md): what is fixed, what is pending, decisions owed
metadata:
  type: project
---

On 2026-12-07 the user pasted a "master prompt" for an enterprise SaaS audit (local copy: untracked
`test.md`). Work was paused at the user's request and pushed to origin/master the same day.

**Resume from `AUDIT_PROGRESS.md`** (repo root): phase table, pending test list, command log.
Findings: `docs/audit/13-initial-findings.md`. Fix details: `docs/audit/14-remediation-log.md`.
Audit skills/agents live in `.claude/skills/` (orchestrator `saas-production-audit`) and `.claude/agents/`.

**Fixed with tests:** SEC-01 (shopper register now sends an activation link, no session until the
email is proven; test helper `registerCustomer()` in `apps/api/test/utils.ts`; Playwright reads the
link via `packages/db/scripts/outbox-link-token.js`), SEC-02 (limited discount codes held by unpaid
orders, `DiscountRules.reserve`), SEC-04 (second payment on one order no longer repeats side
effects), SEC-05 (crashed webhook receipts reclaimed after a 2-min lease, shared
`apps/api/src/payments/webhook-receipts.ts`), nodemailer 10 + minimatch (pnpm audit clean),
format/lint gates green, blog markdown pipe escape, .dockerignore secrets, PG18 volume path in prod
compose, coolify-sync needs `COOLIFY_URL` (HTTP only with `COOLIFY_ALLOW_HTTP=1`).

**Pending (not run, do not claim passed):** full API suite; checkout + payments suites after the
webhook-receipts refactor; Playwright (incl. updated `e2e/account.spec.ts`); UI/a11y, load, backup
restore. Not deployed.

**Owner decisions owed:** SEC-03 (plan upgrade mid paid month: now or at renewal; may a
pending/halted mandate switch plan), AUTHZ-02 (should `orders:read` alone show buyer email and
address), whether pre-fix unverified customers must re-verify. Owner actions: confirm the Razorpay
test key leaked in git history (ce65fe4) is rotated; put the Coolify panel behind TLS and rotate its token.

Related: [[shopify-clone-progress]], [[shopify-dev-environment]], [[shopify-user-preferences]].
