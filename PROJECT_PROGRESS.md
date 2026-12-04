# Project progress

Tracks the build against the "Shopify-style multi-store SaaS" master brief. Updated each
session. Architecture, data model, API, deployment and tenant isolation are documented in
[`docs/`](docs/) (`architecture.md`, `data-model.md`, `api/`, `deployment.md`,
`tenant-isolation.md`, `threat-model.md`, `adr/`); this file does not repeat them.

## 1. Existing project (audit, 2026-12-04)

| Area             | What is there                                                                                                                                                                                                                                                                                                               |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Monorepo         | pnpm + Turborepo. `apps/api` (NestJS), `apps/admin` (Next.js 16: store admin + platform console), `apps/storefront` (Next.js: marketing site + every store by host), `packages/contracts` (Zod schemas shared by all), `packages/db` (Prisma, PostgreSQL), `packages/template-preview`, `packages/invoice-view`             |
| Database         | PostgreSQL, 50+ Prisma migrations, **row-level security** on every store-owned table (`app.store_id` per transaction); platform role bypasses only in the platform module                                                                                                                                                   |
| Tenancy          | Store resolved from host (subdomain or verified custom domain) on the storefront; admin routes take `storeId` but `StoreAccessGuard` checks membership + permission on every request; never trusts a client-sent store id for data access (RLS enforces it again)                                                           |
| Auth             | Session cookies (hashed tokens), argon2 passwords, TOTP 2FA + recovery codes, lockout + unlock email, email verification, staff invites, API tokens (Pro plan)                                                                                                                                                              |
| Billing          | Plans in the DB (editable by operators, features + limits), trial, intro price, Razorpay Subscriptions, webhooks (idempotent), billing lock, comped plans, premium template purchases                                                                                                                                       |
| Commerce         | Products/variants/media/fields, collections, inventory + locations, purchase orders + suppliers, bundles, orders, drafts, returns, refunds, abandoned checkouts, customers + segments, discounts, gift cards, reviews, GST invoices/credit notes/GSTR-1/3B, shipping, taxes, multi-currency, 6 store payment gateways + COD |
| Online store     | 24 styles × 12 industries templates + 5 paid styles, theme editor, pages, blog, navigation, policies, password page, domains with DNS check                                                                                                                                                                                 |
| Platform console | Overview (trends, funnel, attention), stores (+ detail), users (+ detail), plans, payments, system health, settings, audit log                                                                                                                                                                                              |
| Ops              | Redis (optional) rate limits + cache, outbox + jobs worker, S3 storage, Sentry, nightly backups, Coolify compose                                                                                                                                                                                                            |
| Tests            | 288 API e2e tests (incl. tenant isolation), Playwright specs                                                                                                                                                                                                                                                                |

## 2. Architecture assessment

The stack the brief proposes (Next.js + TypeScript, Tailwind, PostgreSQL + Prisma, Redis,
queues, Razorpay/Stripe adapters, Zod) is what the project already uses, so the work is to
continue it, not migrate. Tenant isolation is enforced twice (guard + RLS), which is stronger
than the brief requires.

## 3. Gaps against the brief

Built already: almost all of sections 3, 5, 6, 10, 12, 15, 16, 17 (store side), 18, 19.
Missing or partial, in priority order:

1. ~~**Platform-wide products, orders, customers** (brief §7–9)~~ — done 2026-12-04 (read-only
   monitoring; product moderation and global categories not built).
2. **Store impersonation** with explicit reason + audit log (§3).
3. **Support tickets** (§13): tickets, priority, assignment, internal notes, attachments.
4. **Yearly billing** (§5): plans are monthly only.
5. **Login history** for users (§4, §15).
6. **Platform settings breadth** (§14): today general/legal/signups/notice; missing SMTP/SMS
   provider settings in the console (env-configured now), maintenance mode, IP restrictions,
   password policy, SEO defaults.
7. **Notifications** (§13): in-app notification centre, SMS.
8. **Storefront wishlist** (§17).
9. Store statuses "Pending verification" and trial extension from the console (§3).
10. App marketplace for third-party developers (§11): built-in store apps exist; external apps
    are future work.

## 4. Roadmap

Work goes in the order of section 3, one module per step, each with API + contracts + admin UI

- tests, then a browser check.

## 5. Session log

### 2026-12-04

- Checked and committed plan features (Pro ₹999: developer API, webhooks, integrations); fixed
  the migration skipping Pro where a legacy hidden `pro` plan existed (c11c640).
- **Admin redesign** after the user's reference screenshot: one shared shell
  (`apps/admin/src/components/app-shell.tsx`, `shell-nav.tsx`) for the store admin and the
  platform console: light sidebar with sections, icons and collapsible sub-pages, breadcrumbs,
  hideable sidebar (cookie), store switcher pill, "Jump to" search, profile menu, inset content
  panel. Accent changed from indigo to green (AA contrast kept) in `globals.css`.
- Platform **Store management** page: KPI cards from live data, card rows with icon actions
  (open storefront, view, change plan, suspend/reactivate), CSV **Export** (`/platform/stores/export`).
- Verified: lint, typecheck, build; browser-checked desktop, dark mode and phone width.

- **Platform-wide Products, Orders, Customers** (gap 1): API `GET /platform/products`,
  `/platform/orders`, `/platform/orders/:id`, `/platform/customers`
  (`apps/api/src/platform/platform-commerce.ts`, contracts `platform-commerce.ts`), platform staff
  only (SUPPORT read-only, merchants 403). Search, store/status/category/payment/fulfillment
  filters, pagination; unpaid checkouts hidden by default; customer spend is net of refunds.
  Admin pages under `/platform/{products,orders,customers}` + order detail (items, payments,
  refunds, shipping, timeline); store detail links to them. Test
  `platform-commerce.e2e.test.ts`; 292/292 API tests, browser-checked.

Next: gap 2 (store impersonation with reason + audit log).
