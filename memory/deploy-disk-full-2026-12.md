---
name: deploy-disk-full-2026-12
description: Why Coolify deploys failed on 24 Dec 2026 (server disk full), what else it broke, how to check, and the real state of the production demo store
metadata:
  type: project
---

2026-12-25: five MakeeShop deploys in a row failed on Coolify (54e0409, a91d72a, 9e0558a three times) while GitHub's `images` job passed. The deployment log ended with `ERR_PNPM_ENOSPC` during `pnpm install` and `tee: ... No space left on device`: the shared server's disk was full. Nothing was wrong in the repo. After the nightly Coolify cleanup (00:00 UTC) the disk was back to 85% (30 GB free) and a plain Redeploy of 9e0558a went through in 9 minutes.

**What else the full disk broke:** on 2026-12-23 20:40 UTC Postgres answered the worker's jobs with error 53100 (disk full) and the worker process died. Docker kept listing the container as "Up (unhealthy)" but `docker exec` said "container is not running", so it was never restarted: outbox emails, billing sweep, checkout reminders and marketing sends were off for about 33 hours, until the redeploy replaced the container.

**How to apply:**

- A failed deploy with a green `images` job in CI = look at the server first: `df -h /` and `docker system df` in the Coolify server terminal. A deploy needs roughly 10 GB free (each one leaves about 7 GB of images; this deploy took the disk from 85% to 89%).
- After any disk-full episode check `docker ps` for the MakeeShop containers: an "unhealthy" worker means background jobs are dead; redeploy (or restart the worker).
- Most of the disk belongs to other projects on the server (about 78 GB images, 34 GB build cache, around 40 apps). MakeeShop keeps only its current images, so there is nothing of ours to delete. Do not prune other projects' images or volumes.
- The sites can stall for 20 to 30 seconds while other projects build (4 CPUs shared); retry before calling it an outage.
- GitHub CI was red from 2026-12-10 to 2026-12-25 at "End-to-end tests": `e2e/account.spec.ts` looked for the heading "Your account", but a named customer sees "Welcome back, <first name>" (the first check only passed because it matched "Activate your account"). Fixed in f5becce; CI green again. CI does not gate Coolify. Job logs need a GitHub login: Chrome on this PC is signed in, `gh` is not.

**Disk is still the open risk:** two hours after the redeploy the disk was at 100% again (0.6 to 4 GB free, moving with other projects' builds): images 95 GB with 22 GB unused, build cache 36 GB, and the Railpack builder volume `buildx_buildkit_coolify-railpack0_state` at 11 GB. Coolify's "Run cleanup" (Servers → localhost → Docker Cleanup) frees the unused images; Claude's click on it was blocked by auto mode, so the owner has to click it. Cleanup runs only once a day (00:00 UTC), which is too rare for this many builds.

**Production demo store (demo.makeeshop.in):** it was 404 because its subscription was a plain trial that ended 2026-12-11 (`EXPIRED`, provider `none`), never an admin-assigned plan, so the 2026-12-24 fix in [[trial-badge-seo-tools]] could not reopen it. On 2026-12-25, with the owner's go-ahead, the row was set to what Platform → Stores → set plan writes (`ACTIVE`, provider `manual`, period end 100 years out) straight in the database, with no platform audit-log entry; the worker's billing sweep unlocked the store within 10 minutes. Chrome on this PC is a merchant login with no platform console access.

Related: [[production-audit-2026-12]], [[shopify-dev-environment]].
