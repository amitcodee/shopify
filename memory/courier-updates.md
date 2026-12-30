---
name: courier-updates
description: Automatic delivery status from courier webhooks (Shiprocket + generic) and sending orders to Shiprocket; what it does and does not do
metadata:
  type: project
---

**2026-12-30:** the owner asked how shipped / out for delivery / delivered could update on their own and said to build the best future-proof way. Built "Courier updates" (Settings → Courier updates, every plan): each store gets a webhook URL + token per provider; the courier posts parcel updates and the order is marked shipped, out for delivery, delivered or returned, with the same email and WhatsApp as a manual update. Providers: `shiprocket` (their tracking webhook, status ids from apidocs.shiprocket.in) and `custom` (our small JSON format for any other courier or tool). Details in `docs/courier-updates.md`. Pushed and deployed to production the same day (747fc1b); containers healthy, migration applied, the webhook route answers.

- Future-proofing is the shape: one parser per courier in `apps/api/src/courier/courier-providers.ts`, everything else shared.
- **Honest limits (keep them in any copy):** tracking updates only. No Shiprocket order creation, courier booking, labels or rates. Not tested against a real Shiprocket account yet (only against their documented payload). No polling fallback: a webhook lost while the API is down is not retried by Shiprocket.
- This replaces the old rule "no courier integrations, never claim them" only this far: we may say orders can follow Shiprocket tracking updates, or any courier through a webhook. Still never claim booking, labels or rates.
- Order matching: by AWB on an existing shipment, else by the store's order number in Shiprocket's `order_id` (the merchant must use our order number as the Shiprocket Order ID for automatic "shipped").

**2026-12-30 (later):** the owner's Shiprocket account is new (KYC not going through, wallet empty), and they asked for it to work once KYC is done and to be tested another way meanwhile. Built "Send orders to Shiprocket" (same settings page): the merchant connects a Shiprocket API user, confirmed orders are created in Shiprocket by a job with our order number as the Order ID, and the order page has a send / retry button. Also added an "Order progress" tracker with next-step buttons on the order page and a COD Confirmed / Not confirmed badge in the orders list. Tested with the e2e suite and a local stand-in for Shiprocket (order → pushed → webhook → shipped → out for delivery → delivered, plus the manual buttons); **not** against real Shiprocket. Committed, pushed and deployed the same evening (a02a2de); live checks passed.

- This updates the limits above: we now create the order in Shiprocket. Still never claim courier booking, labels or rates.
- Shiprocket has a Sandbox (Settings → Additional Settings → Sandbox, off on the owner's account; turning it on is the owner's call). `SHIPROCKET_API_URL` exists to point the API at it.
- Per Shiprocket's API docs, creating an order needs no wallet balance; assigning an AWB does. Whether KYC blocks order creation is not documented.
- Glowra checkout was blocked on 2026-12-30 by a shipping zone "test" (India) with no rates, made by the owner; not changed by Claude.

**2026-12-30 (night):** on the owner's yes, added a ₹0 "Free shipping" rate to Glowra's "test" India zone (checkout was blocked without one) and placed COD test order #1006 to the owner's own number; the WhatsApp "confirm your order" message was recorded as sent. Then, asked in the same session: (1) draft "Send invoice" also goes on WhatsApp with a short pay link, and the draft form has a mobile field; (2) the owner paid a draft invoice (order #1005, own Stripe test keys) and it stayed "awaiting payment" because only the gateway's webhook marked orders paid. Built a payment check for all nine own-gateway adapters (`PaymentSyncService`, job every 30 s). The owner said it must cover every gateway, not only Stripe. Both committed, pushed and deployed that night (a42e120). Live check: the invoice of draft #D1 went out on WhatsApp to the owner's number ("Invoice to pay", Sent). The payment check is NOT yet proven live: order #1005 had already been cancelled by the 30-minute payment time-out before the deploy, and paying a new invoice needs the owner to enter the test card.

- The Easebuzz and CCAvenue payment lookups are written from their documented APIs and not verified against a live account. Say so if asked.
- The owner wants the Shiprocket flow tested locally against Shiprocket's Sandbox before relying on it live. Needs the owner to switch Sandbox on and type the sandbox login themselves.

**2026-12-30 (late night):** the payment check was proven live: the owner paid draft invoice order #1007 on their own Stripe test keys and it turned Paid within a minute, with the WhatsApp confirmation. The owner then asked that the shopper see "paid" straight after paying, so the order page now asks the gateway at once and refreshes itself while pending (a5649e4, deployed). That instant check is not yet confirmed with a real payment.

Related: [[whatsapp-order-updates]], [[production-audit-2026-12]].
