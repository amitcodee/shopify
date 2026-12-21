---
name: trial-badge-seo-tools
description: Trial stores' forced Powered-by badge, tool-page trial CTA, two new free tools, and which parts of the user's pasted SEO plan already existed or were wrong
metadata:
  type: project
---

2026-12-22 (uncommitted when written):
- Storefront `Shop.onTrial` (subscription status TRIALING, read per request in `StorefrontCatalogService.shop`, not in the cached route) makes the footer show a "Powered by" badge that the theme toggle cannot hide.
- Every `/tools/<slug>` page has a CTA box under the tool: `Tool.cta` text + live `termsSentence()`; no trial days typed in copy.
- New tools: `marketplace-fee-calculator` (rates are inputs, labelled examples; includes ad spend so the comparison is honest) and `shipping-label-generator` (4x6 label + packing slip, no courier barcode).
- The user's pasted SEO plan: comparison posts (Shopify, Dukaan, WooCommerce, Wix, Zoho...), `/shopify-alternative-india`, 15 industry pages, Razorpay and "without GST" posts, FAQ schema on tools already existed. "0% platform fee" is false for Standard (2.5% live; only Pro is 0%): never claim it. A "best COD couriers" post was skipped (no courier integrations, see [[production-audit-2026-12]]).

Related: [[admin-driven-marketing-copy]], [[platform-marketing]].
