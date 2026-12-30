---
name: courier-updates
description: Automatic delivery status from courier webhooks (Shiprocket + generic), what it does and does not do
metadata:
  type: project
---

**2026-12-30:** the owner asked how shipped / out for delivery / delivered could update on their own and said to build the best future-proof way. Built "Courier updates" (Settings → Courier updates, every plan): each store gets a webhook URL + token per provider; the courier posts parcel updates and the order is marked shipped, out for delivery, delivered or returned, with the same email and WhatsApp as a manual update. Providers: `shiprocket` (their tracking webhook, status ids from apidocs.shiprocket.in) and `custom` (our small JSON format for any other courier or tool). Details in `docs/courier-updates.md`. Pushed and deployed to production the same day (747fc1b); containers healthy, migration applied, the webhook route answers.

- Future-proofing is the shape: one parser per courier in `apps/api/src/courier/courier-providers.ts`, everything else shared.
- **Honest limits (keep them in any copy):** tracking updates only. No Shiprocket order creation, courier booking, labels or rates. Not tested against a real Shiprocket account yet (only against their documented payload). No polling fallback: a webhook lost while the API is down is not retried by Shiprocket.
- This replaces the old rule "no courier integrations, never claim them" only this far: we may say orders can follow Shiprocket tracking updates, or any courier through a webhook. Still never claim booking, labels or rates.
- Order matching: by AWB on an existing shipment, else by the store's order number in Shiprocket's `order_id` (the merchant must use our order number as the Shiprocket Order ID for automatic "shipped").

Related: [[whatsapp-order-updates]], [[production-audit-2026-12]].
