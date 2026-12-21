---
name: end-user-test-pass-2026-12
description: 2026-12-09 end-user test pass of the live "test" store; bugs fixed in commits 0d1a7f3..d4ba9bf, deployed 2026-12-09
metadata:
  type: project
---

On 2026-12-09 the user asked for a deep end-user test of their live test store and fixes. Fixed in local master (pushed and deployed 2026-12-09, d4ba9bf):

- Store password loop: `/password` page redirected to `/` unconditionally, so locked stores looped. Now it shows the form when locked.
- Applying a template left a stale theme-editor draft; the draft is now synced on apply.
- Hero was stuck: the editor's "Homepage layout" set `preset`, which the storefront ignores. Replaced with a `heroLayout` setting (paid layouts gated like templates).
- All emails redesigned (branded, table layout, product photos, totals, address); sender name is the store; Reply-To is the store contact email.
- Admin dates use the store time zone; INR stores default to Asia/Kolkata (migration backfilled UTC ones).
- Added: shipping quick setup, discount code generator, page starter outlines, policy starters.
- Second pass: checkout defaulted to United States (fixed list), which broke India-only zones; preview now returns `shipsTo` and rupee stores start on India. Email totals now subtract gift cards and count the discount once.

**Why:** the user checks the result later and decides on deploying.
**How to apply:** if asked "deployed?", check `git log origin/master..master`; pushing master deploys via Coolify. See [[shopify-clone-progress]].
