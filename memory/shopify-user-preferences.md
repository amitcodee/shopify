---
name: shopify-user-preferences
description: How the D:\shopify user likes to work — short Hinglish requests, autonomy, honest content, real photos approved
metadata:
  type: user
---

The user writes short Hinglish requests ("test local", "run tests", "make ui best", "save in memory") and wants Claude to act autonomously and report when work is complete. "test local" means: make sure API/admin/storefront are running and give them the links + logins.

They want premium, Shopify-level quality ("top class", "senior UI expert", shopify.com structure). They approved free Unsplash stock photos (no brand logos) for the demo store, templates and marketing site.

Content must stay honest: no fake customers, testimonials, logos, ratings or stats; no invented legal pages; own brand ("Commerce Platform"), never copy Shopify text/branding.

They may interrupt a long build/test run — when interrupted, stop and ask how to proceed rather than retrying.

Work only in `D:\shopify`: no extra git worktrees or copy folders (2026-12-07: "ek hi folder mai kam kro"). They also switch machines (desktop and laptop), so anything worth keeping goes into committed `memory/` and gets pushed.

Related: [[production-audit-2026-12]], [[shopify-clone-progress]], [[shopify-dev-environment]].
