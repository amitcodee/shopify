---
name: production-audit-2026-12
description: State of the 2026-12-07/08 production audit (master prompt was test.md, removed 2026-12-09): what is fixed, what is pending, decisions owed
metadata:
  type: project
---

On 2026-12-07 the user pasted a "master prompt" for an enterprise SaaS audit (local copy: untracked
`test.md`, removed 2026-12-09). Work was paused at the user's request and pushed to origin/master the same day.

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

**Round 2 (2026-12-08, uncommitted):** full API suite run (333/334, stale test fixed). Phases 7, 8,
12, 14, 15 reviewed read-only: `docs/audit/15..17-*.md`. Fixed with failing-test-first: API-01
(split card/gift-card refund sent full amount to provider), API-02 (shopper activate/reset hashed
before token check; throttled), API-03 (shopper lockout 10/15 min per store+email), API-05
(413/415 not 500), DB-01 (cleanup first run 5 min after boot). AI-04 timeout set. Full API suite
337/337. Playwright suite was stale (password toggle locator, marketing tests); repaired, re-run
not completed (memory). Open mediums: AI-01/API-04 (no AI quota), API-06 (segments N+1),
DB-02 (Order email index), REL-01 (restore leaves wrong table owner), OBS-01/03 (no access logs,
no alerting). Playwright still not run.
Later 2026-12-08: AI-01 fixed (THEME_AI_DAILY_LIMIT, default 30/store/day), REL-01 restore docs
rewritten + local drill passed. Playwright suite is badly out of date with the week's admin
redesigns (onboarding wizard, dashboard, 2FA, audit log, templates): helper and 8 specs updated,
more remain. Found FE-01: early click on "Add product" (before hydration) is lost permanently.
End of 2026-12-08: all gates green (API 338/338, Playwright main 35/35, marketing 10/10, lint,
typecheck, format). Playwright re-baselined to the new admin (QA-03). FE-01 withdrawn: it was a
test locator hitting the "How it works" help link, not a bug. FE-03 fixed: `(store)/loading.tsx`
caused soft 404s (200 + noindex) for missing products/collections/pages/posts; skeleton now only
on search and cart. Committed on branch `audit/2026-12-08` and pushed; not merged, not deployed.
Part 2 same day: API-06 fixed (segment counts in one FILTER query, rule collections in one
LATERAL query), DB-02 fixed (Order storeId+email index, CONCURRENTLY, own migration), FE-02
withdrawn (admin has no GA; not reproducible). API-08 fixed (refund idempotencyKey, unique per
order+payment+key, admin form sends one per render). DB-07 fixed (id tiebreak on 12 paged lists),
DB-05 fixed (11 FK indexes; Order one CONCURRENTLY). Open: OBS-01/03, API-07, DB-03/04/06, phases
9/10; owner decisions SEC-03, AUTHZ-02, SEC-01
re-verification, AI daily limit per plan.
Scans 2026-12-08 (tools installed: gitleaks, osv-scanner, trivy, k6 via winget; semgrep via pip;
@axe-core/playwright dev dep): no real secrets (fixtures in .gitleaksignore), 0 dependency vulns,
Trivy only reviewed postgres Dockerfile flags (.trivyignore). Semgrep found GCM tag length not
pinned (fixed, SAST-01). axe: e2e/accessibility.spec.ts + marketing scan, 0 violations after
fixing search aria-controls, 404 title, contrast. Report: docs/audit/18-scans-and-accessibility.md.
Phase 10 + ZAP 2026-12-08: playwright.perf.config.ts runs Lighthouse (pnpm dlx) + k6 + ZAP
(needs ZAP_JAR, JAVA_HOME; OpenJDK 21 + ZAP installed via winget). k6 must hit 127.0.0.1 with a
Host header (it does not resolve *.localhost). Results: perf 76-96, k6 0 errors p95<90ms, ZAP no
High; fixed nosniff on static files. Open Low: PERF-01 (GTM vs LCP, owner), ZAP-02 (email in URL).
2026-12-08 late: fixed API-07 (export omits internal keys; storefront collections take 250), DB-10
(lockVariants in id order; test must lock via ctx.platform, owner sees 0 rows under forced RLS, and
use FOR NO KEY UPDATE or the FK check blocks first), ZAP-02 (email in URL fragment), DB-06 part
(_prisma_migrations revoked). Left: DB-03/04, platform-table grants, OBS, PERF-01.
OBS repo side done 2026-12-08: access-log middleware (ACCESS_LOG, route pattern only), Sentry
startup warning, hourly failed-outbox-alert job, maskEmail. PR #1 open (audit/2026-12-08 → master).
DB-03 measured fine (10k products: price sort 11 ms), DB-04 fixed (60 s cache for ranges > 30 days),
DB-06 platform grants accepted risk. Measure scripts seed into the test DB via the migrate URL and
must set app.store_id first (forced RLS); Order needs shippingAddress/paymentProvider.
RELEASED 2026-12-08: PR #1 merged to master (edd14d6), Coolify deploy Success, 25/25 read-only live
checks. All branches are merged into master; work directly on master from now on (push to master
deploys via Coolify). Owner still to do: SENTRY_DSN, uptime monitor, APP_VERSION, 4 decisions.
Owner delegated the 4 decisions to Claude (2026-12-08): SEC-03 fixed (plan change at renewal once
paid), AUTHZ-02 accepted, SEC-01 no forced re-verify, AI 30/day all plans. See AUDIT_PROGRESS.md.
2026-12-08: SENTRY_DSN set in Coolify (Sentry org techcadd, API only; frontends have no SDK);
3997f9c+638afce deployed, 25/25 live checks. APP_VERSION still 0.0.0-dev: Coolify did not pass
SOURCE_COMMIT into compose interpolation; set APP_VERSION by hand in Coolify if wanted.
UptimeRobot (free, 5 min, email alerts) watches api health, landing and admin login (2026-12-08).
2026-12-08: live Razorpay mandate works (store "test" on a Rs 10 "Test" plan, first charge at
trial end 2026-12-12). Fixed e4f4687: stale providerRef from the old key broke checkout. The Test
plan is visible to merchants: switch off "Available to merchants" after the charge is confirmed.
2026-12-08 18:20 UTC: first LIVE Razorpay charge succeeded (Rs 10, store "test", Test plan, invoice
paid, plan Active). Platform store page can now end a trial ("End trial: merchant pays now",
faee8a9). Test plan hidden from merchants (2026-12-08). Test store auto-pay cancelled (ends 2027-01-07, no further charge).
2026-12-09: removed one-off files (test.md, pendingtask.md, PROJECT_PROGRESS.md, template-preview.html,
audit-evidence/); they remain in git history. Findings and fixes live in docs/audit/.

**2026-12-09 launch check:** GST invoice PDFs live (46e3aa4 deployed: invoice numbers MES/<FY>/NNNNNN, Download PDF on billing page, PDF attached to the receipt email; TAX INVOICE only once platform settings have legal name, address and GSTIN). Local launch load test (962bdaa, `K6_BIN="C:/Program Files/k6/k6.exe" pnpm exec playwright test -c playwright.perf.config.ts launch-load`, SHOPPERS/BUYERS env): 100 shoppers + 20 buyers + 2 signups/s gave 0 failures, page p95 ~450 ms; 300 + 60 gave 0 failures, page p95 ~1.5 s, about 195 req/s on one dev PC. Sentry issue JAVASCRIPT-NEXTJS-1 resolved; UptimeRobot 3/3 up. No platform refund flow for plan payments (refund from the Razorpay dashboard).
**2026-12-09 server cleanup:** shared Coolify host (4 CPU, 15 GB RAM, 193 GB disk, ~113 containers incl. other projects) was 93% full. Removed build cache, dangling images and old unused MakeeShop deploy images (each deploy leaves ~7 GB of images; migrate image alone 3.7 GB). Disk now 74% (52 GB free); all containers kept running. Coolify daily docker cleanup is on. Email via SMTP confirmed working in production (outbox SENT, 0 failed). No GSTIN yet: invoices render as receipts.

**2026-12-09 night SEO (a562af9, deployed):** guides got real admin screenshots (demo store "Chai Co"; recapture with `pnpm exec playwright test -c playwright.screenshots.config.ts` then `node e2e/screenshots/convert.mjs`), SVG FlowDiagram per guide, HowTo+FAQPage JSON-LD, SEO titles (`guides-seo.ts`), Markdown copies at /guides/<slug>/index.md. 15 new journal articles (115 total), diagrams in 13 articles (`blog-diagrams.ts`). IndexNow key file in storefront public; after each content deploy run `node e2e/screenshots/indexnow.mjs https://makeeshop.in` (first call may 403 until the key is fetched; retry). Plan numbers in marketing copy are now live tokens (see [[admin-driven-marketing-copy]]). GST article (sell-online-without-gst-india) should get a CA review.

**2026-12-09 glossary + GSC (dae20bd, deployed):** /glossary with 40 answer-first terms (`glossary-data.ts`; DefinedTerm + FAQPage schema, Markdown at /glossary/<slug>/index.md), /llms-full.txt (guides + glossary full text; built by `markdown-copies.ts`). Search Console (domain property sc-domain:makeeshop.in) already had the sitemap since 2026-12-05; resubmitted 2026-12-09 and requested indexing for the glossary, payments guide and 3 new articles. GSC page-indexing report lagged (showed 0 indexed while URL inspection showed key pages indexed). Domain property needs the full sitemap URL, not a relative path.

**2026-12-09 Coolify TLS check:** the panel already has its own HTTPS domain (Let's Encrypt, HTTP to HTTPS redirect on), so the "put Coolify behind TLS" owner action is done; use that https address as COOLIFY_URL. Same day: Hostinger VPS firewall "web-ssh-only" activated (accept TCP 22/80/443 + UDP 443, drop everything else; Hostinger default is drop). Before that every routed domain on the shared server (68 hosts, ~113 containers) was checked: only coolify-proxy and coolify publish host ports, so nothing else needed opening; all sites answered the same before and after. Ports 8000/6001/6002 now closed from outside; Coolify works only via its HTTPS domain (log in there; backup route is an SSH tunnel to localhost:8000). If a new project ever needs a raw port, add an accept rule in hPanel > VPS > Security > Firewall. Coolify has no API tokens and API access is off (nothing to rotate). Techcadd domains are in GoDaddy; added missing www.cms / www.interview A records for 3 domains (techcaddjalandhar.com www.cms-api added later by the owner after SMS OTP; all 4 resolve). Their HTTPS certs will only be issued when Traefik reloads config (next deploy on the server); a proxy reload was refused by the permission classifier, so it needs the user's go-ahead. makeeshop.in has a wildcard DNS record, so any subdomain already points at the server.

**2026-12-09 backup check:** only offsite copy is Hostinger's weekly full-VPS backup (2 kept, last 2026-12-05; whole-server restore ~4.5 h, rolls back every project). MakeeShop `backup` service writes a pg_dump daily (and on each deploy) to a volume on the same server only; media volume has no own backup. Coolify has 0 storage destinations and no instance backup; ~12 database containers on the server, only 3 have Coolify scheduled backups, none to S3. Fixed for MakeeShop the same day (c56b47c): `offsite` rclone service uploads dumps + mirrors media every 6 h to Backblaze B2 bucket makeeshop-server-backups (private, SSE, lifecycle: db 30 days, old media versions 30 days); OFFSITE_S3_* set in Coolify (key limited to that bucket, entered by the owner). First run uploaded 114 objects / 11 MB; newest dump downloaded back and passed pg_restore --list (75 table-data entries). Other projects' DBs still have no offsite backup.

**2026-12-09 AEO pass (e5ee02d):** Google AI Overview for "build online shop platform India" named Shopify, Zoho Commerce, Instamojo, Wix, WooCommerce, not Make E Shop (new domain, no third-party mentions). Added /blog/zoho-commerce-vs-makeeshop, Zoho in best-ecommerce-platform-india-2027, homepage FAQ "How can I build an online shop in India without coding?". Removed false claims from comparison articles: Make E Shop has NO courier aggregator (Shiprocket/Delhivery) integration and no pincode-level COD; keep copy to shipping zones + manual tracking numbers. Bing Webmaster Tools already had makeeshop.in verified (same account as techcaddmohali.com); sitemap first submitted 2026-12-09. Bing AI Performance baseline: 0 Copilot citations. GSC: best-ecommerce-platform-india-2027 was "Discovered - currently not indexed" and the Zoho page unknown; indexing requested for both plus home and shopify-vs (2026-12-09). Biggest remaining lever is off-site: directory listings, reviews, Reddit/Quora, YouTube (owner).

**2026-12-09 evening disk:** after two deploys disk was 85% (hPanel 162/200 GB). Removed 18 old MakeeShop image tags (kept running e5ee02d + previous c56b47c for rollback): 78%, 43 GB free, all containers still Up. The 20 GB build cache is not reclaimable (shared with image layers); logs/journal are small. Each MakeeShop deploy adds ~7.6 GB of images, the migrate image alone 3.79 GB. Fixed in 5935ed4 (deployed, Success): migrate stage now only Prisma CLI + config + migrations, 716 MB, ran with exit 0. Keep current + previous MakeeShop image tags for rollback, remove older ones after each deploy; disk 79% (42 GB free) after that.

**2026-12-10 SEO: template hubs (8319861) + policy generators (5c911e3) + AEO md copies (50268b0); deployed 2026-12-10, IndexNow sent incl. the 530 noindexed design URLs.** Single template pages (`/templates/<industry>-<style>`, ~530) were ~80% identical, so they are now `noindex, follow` and out of the sitemap; the 15 industry hubs `/templates/<industry>` (copy in `components/landing/template-industries.ts`) are what gets indexed. Do not put single designs back in the sitemap. `/tools` now also has return, shipping and privacy policy generators (`policy-generators.tsx`, client-only). After deploying: run IndexNow and resubmit the sitemap in Search Console/Bing so the dropped URLs are recrawled.

**2026-12-10 SEO for new features (421574e, local, not deployed):** PIN code delivery/COD control now EXISTS (bd334d8), so copy may say "COD off by PIN code" and "PIN code check on product pages"; still NO courier integration or automatic courier tracking (delivery status is set by staff). Removed two remaining "Indian courier integrations" claims in blog-comparisons.ts. New glossary term `pin-code-serviceability`. Guide screenshots for shipping/fulfil predate the new UI (recapture when convenient). After deploy: IndexNow + resubmit sitemap.

**2026-12-10 RTO cost calculator (21fefc6, local, not deployed):** `/tools/rto-cost-calculator` (10th tool: monthly RTO loss, cost per delivered COD order, break-even prepaid discount; example numbers are labelled as illustration). `article-tools.ts` now sends rto/cod/cash articles to it first. cod-orders-rto-checklist updated for PIN code lists and staff-set delivery status (updatedAt 2026-12-10). Verified in local dev: values match the example, FAQPage schema, in sitemap. After deploy: IndexNow + resubmit sitemap.

**2026-12-11 GSC-driven tuning:** first 28 days of GSC data: 6 clicks, 148 impressions, avg pos 27. Brand-like queries ("make shop", "make shoppe", "make my shop") rank 2-5; "make/create online store" 37-77; "shopify alternatives india" 92; glossary "X meaning" queries 50-80; api.makeeshop.in/api/docs also shows for brand (left indexed). Changes: homepage title "Make E Shop: Create Your Online Store in India, No Coding"; /shopify-alternative-india retitled plural + new "Shopify alternatives in India at a glance" section linking our 7 comparison articles; glossary titles now "<Term> Meaning: What It Is and How It Works for Sellers" (H1 stays "What is X?"); GSTR-3B aka GST 3B/form 3B. Re-check GSC around 2027-01-08 before further title changes (give Google ~4 weeks).
Same day, batch 2: food template FAQ fixed (it said zones are country-only; PIN code "deliver only to listed PINs" exists), food hub title adds Grocery, jewellery hub/article titles carry both spellings (Indian searches use "jewellery"), handicrafts article retitled to "Where and How to Sell Handmade Items..." with a new where-to-sell section + FAQ, HSN glossary term covers marketplace listings (GSC: "what is hsn code in amazon seller" pos 8).

**2026-12-11 workflow audit of edd14d6..a1fbba8** (report `docs/audit/19-audit-since-release.md`): 23 findings, 22 confirmed, none critical, no cross-tenant leak. Fixed with tests: shopper-cancel race (order row lock), malformed Indian PIN skipping PIN/COD rules (now 400), shopper cancel of a pending online payment (only COD/manual now), RTO-cancelled invoiced order now gets a credit note, platform invoice series gaps on re-sync, wishlist heart re-rendering the page. Round 2 same day: every remaining finding fixed, full API suite 398/398 (see report). New: Order.placedAt (badges), CustomerToken.pending (sign-up name/phone applied on activation; existing guests get nothing from the form), GET orders/details?ids= (bulk slips), /customers/me?orders=0 (light read), partial unique default address. @repo/db and @repo/contracts are consumed from dist: rebuild them (pnpm --filter @repo/db build) after schema/contract changes or tests see stale code.

**2026-12-12 audit round 3 (pushed, not deployed):** return close idempotent (one refund on double click), refunds reclaim purchased gift cards, credit notes never exceed the invoice, cancel locks Payment then Order (no deadlock with capture), Razorpay/Stripe sessions expire with the order, re-sign-up keeps name/phone, /collections-overview (one call). Migration 20261211090000 edited before any prod deploy: backfills lift FORCE RLS (migrate role is not superuser, so they matched no rows), GIN tag indexes dropped (unusable under RLS), 20261211090300 deleted. 399/399 API tests.
