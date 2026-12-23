---
name: shopify-dev-environment
description: "Non-obvious gotchas of the D:\\shopify dev machine and repo (DB, migrations, flaky E2E, shell quoting)"
metadata:
  node_type: memory
  type: reference
  originSessionId: 42fb384d-2875-4fc9-bf3c-a14c33b1939c
  modified: 2026-11-23T10:35:22.813Z
---

- Start Postgres with `& D:\shopify\scripts\dev-db.ps1 start` (PowerShell, absolute path). It stops when the machine sleeps; the script may report failure while the server still comes up.
- `prisma migrate dev` hangs on the shadow DB here. Generate SQL with `pnpm exec prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script` (in packages/db), write the migration folder by hand, then `pnpm migrate:deploy` and `pnpm migrate:test`. Run `prisma format` _before_ text-editing schema.prisma (it re-aligns columns). A failed deploy is recorded in `_prisma_migrations` — delete that row in both dev and test DBs before retrying.
- Forced RLS also binds the table owner: data backfills in migrations must `ALTER TABLE … NO FORCE ROW LEVEL SECURITY` around the statement, then restore `FORCE`.
- Other projects on this machine (techcadd-panel, institue-saas dev servers/DBs) load CPU/RAM; that causes random API test timeouts and slow `next start` (Playwright webServer timeout raised to 180s). A failing test that passes alone is usually this.
- Bash heredocs containing `<handle>`-style text sometimes fail to parse in this tool; write such files with the Write tool or Python.

- Port 3100 is taken by another project (techcadd); run this admin on 3101 for manual checks. Local run: API `node dist/main.js` in apps/api with `ADMIN_PUBLIC_URL=http://localhost:3101`, admin `next start --port 3101`, storefront `next start --port 3200` (demo store http://demo.localhost:3200, marketing site http://localhost:3200).
- Python on Windows writes CRLF by default — always `open(..., newline='')`; files must stay LF.
- `pnpm turbo run typecheck` triggers `next build` (task dependency); for quick checks use `pnpm exec tsc --noEmit -p .` inside the app.
- Only one `next dev` per Next app can run at a time (Next refuses a second); parallel agents must share one storefront dev server.
- Stopping a background `pnpm exec next start/dev` task leaves the node child running (port stays held, old build keeps serving). Find it with `Get-NetTCPConnection -LocalPort <port>` / Win32_Process command line and `Stop-Process` it before restarting.
- `@repo/contracts` is consumed from its `dist`: after changing it run `pnpm build` in packages/contracts, then rebuild and restart api/admin/storefront.
- Background shells may be killed under memory pressure; long Playwright runs go in the background with output to a file.

- Pushing to origin (`amitcodee/shopify`) can fail with 403: Git Credential Manager may be signed in as `amit-techcadd-dev`, which has no write access. `gh` is not installed. The push has to use the `amitcodee` login (`git push https://amitcodee@github.com/amitcodee/shopify.git master`).

- Under RLS, PostgreSQL will not use GIN indexes for tenant queries (`@@`, `@>` are not leakproof), and `enum_eq` is not leakproof either. Judge query plans with `EXPLAIN` as `shop_app`, never as a BYPASSRLS role. Background shell tasks that pipe to `tail` report exit 0 even when the command failed: echo the real status and read it.

- Demo store 404 on the storefront = billing lock (trial ran out, API billing job set `Store.billingLocked`). On 2026-11-23 it was comped in dev DB (Subscription ACTIVE, provider manual, ends 2126) — same as platform-admin "set plan". Query DB with `D:\devtools\pgsql-18\bin\psql.exe` + `DATABASE_URL_PLATFORM` from packages/db/.env; restart the API after (store resolver caches).
- apps/storefront/.env.local now sets `ADMIN_PUBLIC_URL=http://localhost:3101` (2026-11-23) so marketing Log in / Sign up links hit this admin, not techcadd on 3100.
- Crawling the marketing site fast trips the API throttle (300/min per IP, all local requests share one IP) and pages render 500; crawl with ~0.8 s between pages. Prod is per-visitor (TRUST_PROXY uniquelocal).
- Start the API before the storefront; otherwise the storefront's first requests fail with ECONNREFUSED.

Related: [[shopify-clone-progress]].

- Memory folder is the repo's `memory/` (committed, public repo: no secrets/IPs). On this PC `~/.claude/projects/d--shopify/memory` is a junction to it (old copy in `memory.bak`); `CLAUDE.md` imports `memory/MEMORY.md` for other machines.

- A storefront page rendering with NO styles (bare HTML) under `next start` = the app was rebuilt after the server started (another session builds too); the HTML points at new CSS chunks the running server 404s. Restart `next start`.

- Admin forms using `<form action>` (ActionForm) are reset by React 19 after every submit: controlled `<select>`s jump back to their first option in the DOM while state stays right. Client builders inside such a form (e.g. navigation `menu-builder.tsx`) cancel the form's `reset` event.
- Browser test drags: the Chrome tool's mouse drag does not fire HTML5 drag events; drag UI here uses pointer events (also needed for touch).
- GitHub CI runs, in order: format:check, check (types + API tests), `pnpm audit --audit-level high`, then Playwright e2e. The audit fails whenever a new high advisory is published: fix it with a same-major entry under `overrides:` in `pnpm-workspace.yaml`, then `pnpm install --lockfile-only`. After a UI rename, update the matching e2e spec (labels and link names are matched exactly).
