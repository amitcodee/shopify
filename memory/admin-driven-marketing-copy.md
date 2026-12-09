---
name: admin-driven-marketing-copy
description: Marketing-site plan numbers (trial days, prices, intro months, fee) come live from Platform → Plans via {{tokens}}; never type them into copy
metadata:
  type: project
---

Since 2026-12-09 the user wants one change in the admin (admin.makeeshop.in/platform/plans) to show everywhere. Blog, guide, legal and FAQ data use tokens: `{{trial}}`, `{{std.price}}`, `{{std.yearly}}`, `{{std.intro}}`, `{{std.introPeriod}}`, `{{std.fee}}`, `{{pro.price}}`, `{{pro.yearly}}`, filled by `apps/storefront/src/components/landing/plan-facts.ts` (`livePlanText(...)` at the bottom of each data module; refreshes every 30 s). `public-api.ts` fetches `/public/*` with `cache: 'no-store'` + a 30 s memo, because Next's `revalidate: 300` data cache kept serving the old plans (7-day trial) long after the admin set 5 days.

**Why:** the user changed the trial and intro in the admin and the marketing site did not follow.
**How to apply:** new content that quotes plan numbers must use the tokens; new data modules with tokens must call `livePlanText`. The admin onboarding wizard reads trialDays from `/public/plans` too. The grace period (7 days) is the env var BILLING_GRACE_DAYS, not an admin setting.
