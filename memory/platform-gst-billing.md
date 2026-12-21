---
name: platform-gst-billing
description: MakeeShop's own charges (plans, premium templates) add 18% GST on top of the listed price since 2026-12-21; how older mandates, Razorpay plans and invoices behave
metadata:
  type: project
---

On 2026-12-21 the user asked for 18% GST on top at every MakeeShop checkout (₹99 → ₹116.82). Plan and premium template prices are stored and shown before GST; `withPlatformGst()` in `packages/contracts/src/platform.ts` gives the charged amount (INR only).

- Mandates authorised earlier keep their GST-inclusive amount (`Subscription.gstAdded = false`) until the merchant subscribes again, changes plan, or moves from the intro months to the regular mandate.
- Razorpay plans are immutable, so GST amounts live under `providerPlans["<keyId>:gst18"]`.
- A Razorpay Dashboard offer applies to the GST-inclusive amount: its discount must include GST.
- The platform GSTIN (Platform → Settings) was empty on 2026-12-21. The user chose invoices without it: they show one "GST @ 18%" row; with a GSTIN they become tax invoices (CGST+SGST / IGST). Only a registered business may collect GST.
- Platform → Plans takes prices before GST and shows the total while typing (`plan-prices.tsx`). Store Settings → Taxes saves "prices include tax" and the India GST rate together; the product editor shows the split. New stores still start with tax not included.

**Why:** prices used to include GST, so the operator paid the tax out of ₹99.
**How to apply:** new copy says "plus 18% GST", never "including taxes". See [[admin-driven-marketing-copy]].
