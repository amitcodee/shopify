-- Platform-wide new-order count (audit PERFORMANCE-06).
-- CONCURRENTLY keeps the Order table writable while the index builds, so this file must hold
-- this one statement only (it cannot run inside a transaction block).
CREATE INDEX CONCURRENTLY IF NOT EXISTS "Order_placedAt_idx" ON "Order"("placedAt");
