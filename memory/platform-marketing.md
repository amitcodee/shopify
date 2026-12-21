---
name: platform-marketing
description: MakeeShop's own email marketing, sales leads and the invoices page in the platform console (2026-12-21)
metadata:
  type: project
---

Platform console (built 2026-12-21, live). Pushing `master` does not reliably deploy: `f52182f` (email banners) was still not live more than 20 minutes after its push on 2026-12-22. Check the live site before saying a push is or is not live.

- **Email marketing** (`/platform/marketing`, `marketing.service.ts`): a ready-made email per group (left plan checkout, not on a paid plan, paying, no store, all users, sales leads), test send, stop, and an automatic checkout reminder (switched on in production 2026-12-22 at the user's request).
- Emails carry a banner per group and a footer image from `apps/storefront/public/brand/email/` (JPEG, 1120px wide; mapped in `marketingBanners`).
- Sent by its own job (20 a minute, `MARKETING_DAILY_LIMIT`, default 300 a day), never through the outbox, so campaigns cannot delay order emails or sign-in codes. Every email has an unsubscribe link and one-click header.
- **Sales leads** (`/platform/leads`): uploaded CSV contacts, kept apart from users; a lead shows as Joined once a user has the same email.
- **Invoices** (`/platform/invoices`): toggle between MakeeShop revenue and merchant revenue.
- Shoppers of merchants' stores are viewable but never a marketing audience.

**Why:** the user wants platform data and store data clearly separate, with a toggle. Shoppers gave their address to the store, not to MakeeShop.

**How to apply:** new audiences go in `marketingAudienceSchema` + `MarketingService.people` + `marketing-drafts.ts`; keep plan prices out of the drafts ([[admin-driven-marketing-copy]]). Related: [[platform-gst-billing]].
