-- Order.giftCardId foreign key index (audit DB-05). CONCURRENTLY keeps Order writable; this file
-- must hold this one statement (it cannot run inside a transaction block).
CREATE INDEX CONCURRENTLY IF NOT EXISTS "Order_giftCardId_idx" ON "Order"("giftCardId");
