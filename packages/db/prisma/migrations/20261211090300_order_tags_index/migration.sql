-- Order tag filter (audit PERFORMANCE-05).
-- CONCURRENTLY keeps the Order table writable while the index builds, so this file must hold
-- this one statement only (it cannot run inside a transaction block).
CREATE INDEX CONCURRENTLY IF NOT EXISTS "Order_tags_idx" ON "Order" USING GIN ("tags");
