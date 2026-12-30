# WhatsApp order updates

Merchants link their own WhatsApp number in **Settings → WhatsApp** and order messages go to
shoppers from that number: order confirmation, cash-on-delivery confirmation link, shipped (with
tracking), out for delivery, delivered and cancelled. Each message can go out automatically, or
by hand from the order page.

## Who can use it

It is a paid feature (`whatsapp_updates` in Platform → Plans, on the Pro plan by default), and
the subscription must be paid: `ACTIVE`, or `PAST_DUE` inside its grace period. Stores on a free
trial cannot link a number, even on Pro, so a trial is never a way to send messages. A store that
moves off the plan keeps its link but sends nothing, automatically or by hand, until it is back;
it can always remove the link.

## How it works

- The platform runs one [OpenWA](https://github.com/rmyndharis/OpenWA) gateway (MIT licence). It
  is not reachable from the internet; only the API and the worker talk to it.
- Each store gets one gateway session, named `store-<storeId>`. The gateway keeps the WhatsApp
  login; our database stores only the session id, the linked number and the settings
  (`StoreWhatsappLink`).
- Order code queues messages in its own transaction (`WhatsappNotifier`), next to the emails. A
  job sends them (`WhatsappService.deliverDue`, every 5 s, one message per store per run).
  Failed sends are retried after 1, 5, 15 and 60 minutes, then marked "Not sent". The order
  timeline shows every result. Message history is kept 30 days.
- Emails are not replaced. WhatsApp is an extra channel.

## Limits to know (be honest with merchants)

OpenWA is an **unofficial** client: it links the number like WhatsApp Web does. It is not the
WhatsApp Business API.

- WhatsApp can restrict or ban a number that sends automated messages. An order update to a new
  customer is a first message to a stranger, which is exactly what WhatsApp watches. Low volume
  from an established number is usually fine; a new SIM sending 100 messages on day one is not.
- There are no approved templates and no delivery guarantee. A message can stay undelivered
  without an error.
- On the `whatsapp-web.js` engine, a send to a number the account never chatted with can be
  refused ("could not resolve the recipient"). Such messages are marked "Not sent" right away.
- Never use it for offers or bulk messages. The code sends only order updates.
- A store that outgrows this should move to the official API (a provider such as Wati, Interakt
  or Meta Cloud API). The queue and the settings would stay; only the gateway class changes
  (`WhatsappGateway` in `apps/api/src/whatsapp/openwa-gateway.ts`).

## Setting up the gateway

1. Run OpenWA next to the API, on the same private network, with a volume for `/app/data` (the
   WhatsApp logins live there; losing it means every store scans again). Image:
   `ghcr.io/rmyndharis/openwa`. Do not publish its port.
2. Gateway environment:
   - `API_MASTER_KEY`: a random string of 32+ characters (the admin key).
   - `ENGINE_TYPE`: `baileys` uses about 30–80 MB of memory per store and is easier for WhatsApp
     to detect; `whatsapp-web.js` is harder to detect and uses 300–500 MB per store (a Chromium
     each). Pick by how many stores will link and how much memory the server has.
   - `AUTO_START_SESSIONS=true`, so linked numbers reconnect after a restart.
   - `SEND_PACING_ENABLED=true` for the gateway's own daily caps per number (messages over the
     cap are refused and our queue retries them).
3. API and worker environment:

   ```
   OPENWA_URL=http://openwa:2785
   OPENWA_API_KEY=<the API_MASTER_KEY value>
   ```

   Without these two the feature is off: the settings page says so and nothing is queued.

4. Deploy, open a store's **Settings → WhatsApp**, connect a number and send a test message.

## Testing locally

`apps/api/test/whatsapp.e2e.test.ts` covers the flow with an in-memory gateway. For a real run,
start OpenWA (`ALLOW_DEV_API_KEY=true` gives the key `dev-admin-key`), set the two variables in
`apps/api/.env` and restart the API.
