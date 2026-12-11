-- Audit 2026-12-11 (docs/audit/19-audit-since-release.md).

-- SECURITY-04: sign-up details wait on the activation link instead of landing on the customer.
ALTER TABLE "CustomerToken" ADD COLUMN "pending" JSONB;

-- FUNCTIONALITY-06: when an order left PENDING_PAYMENT, so the new-order badge counts an order
-- that is paid or confirmed after the merchant last looked. Existing orders: payment time, else
-- placement time.
ALTER TABLE "Order" ADD COLUMN "placedAt" TIMESTAMP(3);
UPDATE "Order" SET "placedAt" = COALESCE("paidAt", "createdAt") WHERE "status" <> 'PENDING_PAYMENT';

-- DATABASE-03: one default address per customer, enforced by the database. Older duplicates
-- keep only the most recently changed default.
UPDATE "CustomerAddress" a SET "isDefault" = false
WHERE a."isDefault" AND EXISTS (
  SELECT 1 FROM "CustomerAddress" b
  WHERE b."customerId" = a."customerId" AND b."isDefault"
    AND (b."updatedAt", b.id) > (a."updatedAt", a.id)
);
CREATE UNIQUE INDEX "CustomerAddress_one_default_key" ON "CustomerAddress"("customerId") WHERE "isDefault";

-- PERFORMANCE-05/06: delivery filter, customer tag filter, platform-wide new-customer count.
CREATE INDEX "Fulfillment_storeId_deliveryStatus_idx" ON "Fulfillment"("storeId", "deliveryStatus");
CREATE INDEX "Customer_createdAt_idx" ON "Customer"("createdAt");
CREATE INDEX "Customer_tags_idx" ON "Customer" USING GIN ("tags");
