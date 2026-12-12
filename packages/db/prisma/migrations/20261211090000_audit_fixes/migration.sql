-- Audit 2026-12-11 (docs/audit/19-audit-since-release.md).
-- Forced RLS also binds the table owner, so every backfill below lifts it for its statement
-- (the migration runs as the owner; without this the UPDATEs match no rows).

-- SECURITY-04: sign-up details wait on the activation link instead of landing on the customer.
ALTER TABLE "CustomerToken" ADD COLUMN "pending" JSONB;

-- FUNCTIONALITY-06: when an order left PENDING_PAYMENT, so the new-order badge counts an order
-- that is paid or confirmed after the merchant last looked. Existing orders: payment time, else
-- placement time.
ALTER TABLE "Order" ADD COLUMN "placedAt" TIMESTAMP(3);
ALTER TABLE "Order" NO FORCE ROW LEVEL SECURITY;
UPDATE "Order" SET "placedAt" = COALESCE("paidAt", "createdAt") WHERE "status" <> 'PENDING_PAYMENT';
ALTER TABLE "Order" FORCE ROW LEVEL SECURITY;

-- DATABASE-02 / REGRESSION-07: a shipment counts as tracked once it has deliveryUpdatedAt (set
-- from now on when it is created). Shipments created after delivery tracking reached this
-- database get it from their creation time; older ones stay NULL (untracked).
ALTER TABLE "Fulfillment" NO FORCE ROW LEVEL SECURITY;
UPDATE "Fulfillment" SET "deliveryUpdatedAt" = "createdAt"
WHERE "deliveryUpdatedAt" IS NULL
  AND "createdAt" >= COALESCE(
    (SELECT finished_at FROM "_prisma_migrations"
     WHERE migration_name = '20261210140000_fulfillment_delivery_status' AND finished_at IS NOT NULL
     LIMIT 1),
    now()
  );
ALTER TABLE "Fulfillment" FORCE ROW LEVEL SECURITY;

-- DATABASE-03: one default address per customer, enforced by the database. Older duplicates
-- keep only the most recently changed default (id breaks a tie).
ALTER TABLE "CustomerAddress" NO FORCE ROW LEVEL SECURITY;
UPDATE "CustomerAddress" a SET "isDefault" = false
WHERE a."isDefault" AND EXISTS (
  SELECT 1 FROM "CustomerAddress" b
  WHERE b."customerId" = a."customerId" AND b."isDefault"
    AND (b."updatedAt", b.id) > (a."updatedAt", a.id)
);
ALTER TABLE "CustomerAddress" FORCE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX "CustomerAddress_one_default_key" ON "CustomerAddress"("customerId") WHERE "isDefault";

-- PERFORMANCE-05/06: delivery filter and platform-wide new-customer count. (No GIN on tags:
-- under RLS the planner cannot use it for tenant queries, since @> is not leakproof.)
CREATE INDEX "Fulfillment_storeId_deliveryStatus_idx" ON "Fulfillment"("storeId", "deliveryStatus");
CREATE INDEX "Customer_createdAt_idx" ON "Customer"("createdAt");
