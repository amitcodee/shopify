---
name: whatsapp-order-updates
description: WhatsApp order updates through a platform OpenWA gateway — built on branch feat/whatsapp-openwa (2026-12-30), committed locally, not pushed or deployed
metadata:
  type: project
---

**2026-12-30:** the user asked for per-merchant WhatsApp (link own number, order confirmation and shipping messages, automatic or manual) using https://github.com/rmyndharis/OpenWA. Built on branch `feat/whatsapp-openwa` (pushed to origin 2026-12-30, not merged to master, not deployed). `deploy/docker-compose.coolify.yml` now runs the gateway as service `openwa` with a Coolify-generated key (`SERVICE_PASSWORD_64_OPENWA`), so no key is typed by hand. Coolify has only the live makeeshop.in resource (branch master); switching it to the feature branch was blocked for Claude and is left to the user.

- Design: one platform-run OpenWA gateway (`OPENWA_URL` + `OPENWA_API_KEY` on API and worker; unset = feature off), one gateway session per store (`store-<storeId>`). Tables `StoreWhatsappLink`, `WhatsappMessage` (own queue, job every 5 s, one message per store per run, retries 1/5/15/60 min). Code in `apps/api/src/whatsapp/`, admin at Settings → WhatsApp and a card on the order page. Details: `docs/whatsapp-order-updates.md`.
- OpenWA is an **unofficial** WhatsApp client (whatsapp-web.js / Baileys). Numbers can be restricted or banned, and every order message to a new customer is a "cold" first message. Never describe it as the official WhatsApp Business API in product or marketing copy; the settings page says this plainly. Emails stay on as the reliable channel.
- Plan gate (user's decision, 2026-12-30: "paid and in Pro"): plan feature `whatsapp_updates` (Pro by default, migration adds it) **and** a paid subscription (ACTIVE or PAST_DUE); trial stores are refused. I read "paid" as "not during the free trial"; relax `whatsappAccess` in `whatsapp-notifier.ts` if the user meant only "Pro plan". The user wants it tested on the branch before it goes to master. Each linked store costs gateway memory: about 30–80 MB on Baileys, 300–500 MB on whatsapp-web.js. The production host is already short on disk, see [[deploy-disk-full-2026-12]].
- Verified with API e2e tests (in-memory gateway) and in the browser against a stand-in HTTP gateway. **Not** verified against a real OpenWA or a real phone: this PC has no Docker and OpenWA's better-sqlite3 does not build on Node 24. First real test needs the gateway deployed (or Docker) and a QR scan by the user.

Related: [[shopify-clone-progress]], [[shopify-dev-environment]].
