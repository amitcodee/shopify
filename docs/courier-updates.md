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

Limits to be honest about: we send the order to Shiprocket (see below) and follow its tracking.
We do not book couriers, print labels or fetch rates; the merchant does that in Shiprocket. Shiprocket does not retry a failed webhook, so an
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

## Sending orders to Shiprocket

Settings → Courier updates → "Send orders to Shiprocket". The merchant enters a Shiprocket **API
user** (Shiprocket → Settings → API → API Users; its email must differ from their own login). We
sign in once to prove it, store the login encrypted (`ShippingAccount.credentialsEnc`, covered by
`rotate-encryption-key.ts`) and never show it again.

- Every confirmed order (paid, or cash on delivery confirmed) is queued in `ShippingPush` and sent
  by a job every 15 s to `POST /orders/create/adhoc`, with our order number as `order_id`. That is
  the id Shiprocket's tracking webhook reports, so the order is later marked shipped by itself.
- With "Send every confirmed order automatically" off, the order page has a "Send to Shiprocket"
  button; the same button retries a failed order.
- Shiprocket returns the existing order when the same `order_id` comes twice, so a retry never
  makes a duplicate.
- Down or busy: retried after 1, 5, 30 and 120 minutes. Refused (bad address, unknown pickup
  address): "Not sent" with Shiprocket's reason, on the order page and its timeline. Login no
  longer accepted: the settings page says so and asks to connect again.
- Only Indian addresses with a 6-digit PIN and a 10-digit mobile are sent. COD orders go as `COD`
  with the amount to collect; parcel weight is the products' weight, else the default set here.
- `SHIPROCKET_API_URL` (optional env) points the client at Shiprocket's sandbox or a local
  stand-in while testing. Unset in production.

Code: `apps/api/src/shipping/`. Tests: `apps/api/test/shipping-account.e2e.test.ts` (fake
Shiprocket). Not yet run against a real Shiprocket account: the owner's account is new and its
KYC is pending, so it was checked against the documented API and a local stand-in only.

## Payments that never reported back

Not courier work, but found in the same pass: a merchant's own gateway (Razorpay, Stripe, PayU,
Cashfree, PayPal, PhonePe, Paytm, Easebuzz, CCAvenue) only marked an order paid from its webhook
or the shopper's return. With no webhook set at the gateway the money was taken and the order
stayed "awaiting payment". `PaymentSyncService` now asks the gateway about each pending payment
(job every 30 s, payments 45 s to 24 h old) through `adapter.paymentStatus`, and a "paid" answer
goes through the same path as the webhook. Only a clear "paid" with the right amount is acted on.
The Easebuzz and CCAvenue lookups follow their documented APIs and are not verified against a
live account; CCAvenue's answers only whitelisted server IPs.

## Order page

The order page shows an "Order progress" tracker (placed → confirmed/paid → shipped → out for
delivery → delivered) with buttons for the next step, and the orders list shows COD orders as
"Confirmed" or "Not confirmed".

## Not built yet

- Polling a courier's tracking API as a safety net for lost webhooks.
- Direct connectors for Delhivery, Bluedart and others (each is one parser, if they offer a
  webhook).
