# Courier updates (automatic delivery status)

A courier or shipping tool tells the store where a parcel is, and the order moves to shipped, out
for delivery, delivered or returned without the merchant touching it. Each change sends the same
email and WhatsApp message a manual update sends.

Merchants set it up in **Settings → Courier updates**. It is on every plan.

## How it works

- Per store and provider there is one `CourierLink`: a webhook address
  (`<API>/api/v1/webhooks/courier/<link id>`) and a token. Only the token's hash is stored; the
  token is shown once, when it is made, and can be replaced.
- The sender puts the token in `x-api-key` (or `Authorization`, with or without `Bearer`).
- `courier-providers.ts` turns each provider's body into one `CourierUpdate` (tracking number,
  order number, courier, status). **A new courier is one more parser there** plus an entry in
  `COURIER_PROVIDERS`; the rest (matching, rules, settings page, log) is shared.
- `CourierUpdatesService` finds the shipment by tracking number, else the order by its number:
  - an open, unshipped order named by its number is marked shipped with the courier's tracking
    (switch "Mark orders as shipped automatically");
  - a parcel only moves forward (in transit → out for delivery → delivered or returned), so
    repeated and out-of-order updates are harmless;
  - cancelled or unpaid orders are never shipped by an update.
- Every update is logged in `CourierEvent` (kept 30 days) with what was done, and shown under
  "Recent updates".
- The webhook always answers 200 for a valid token, also for updates it cannot use: couriers do
  not retry, and Shiprocket saves the address only if its test call gets a 200.

## Providers

### Shiprocket

Their tracking webhook (Settings → API → Webhooks in the Shiprocket panel; docs at
apidocs.shiprocket.in). We read `awb`, `courier_name`, `order_id`, `shipment_status_id` and
`is_return`. Status ids, not labels, decide: 6 and 42 shipped; 18, 22, 38, 39, 90 in transit;
17 out for delivery; 7 delivered; 10 and 14 returned to origin. Everything else (label, pickup,
NDR, RTO initiated) changes nothing. Reverse pickups (`is_return: 1`) are ignored.

`order_id` is the seller's own id. When the seller uses the store's order number there, the
order is marked shipped automatically; otherwise the merchant marks it shipped with the AWB and
later updates match by AWB.

Shiprocket rejects webhook addresses containing "shiprocket", "kartrocket" or "localhost" and
advises against "sr" and "kr"; ours has none of them (a test checks it).

Limits to be honest about: this is tracking updates only. We do not create Shiprocket orders,
book couriers, print labels or fetch rates. Shiprocket does not retry a failed webhook, so an
update lost while our API is down is caught only by the next update for that parcel.

### Other courier or tool (`custom`)

Our own small format, for any courier panel, script or automation tool:

```
POST <webhook URL>
x-api-key: <token>
Content-Type: application/json

{ "orderNumber": 1004, "status": "shipped", "courier": "India Post",
  "trackingNumber": "EE123456789IN", "trackingUrl": "https://..." }
```

`status`: `shipped`, `in_transit`, `out_for_delivery`, `delivered` or `returned`. Give
`trackingNumber` (a shipped order) or `orderNumber` (it is then marked shipped). A body that does
not fit gets a 400 with the reason.

## Not built yet

- Polling a courier's tracking API as a safety net for lost webhooks.
- Direct connectors for Delhivery, Bluedart and others (each is one parser, if they offer a
  webhook).
