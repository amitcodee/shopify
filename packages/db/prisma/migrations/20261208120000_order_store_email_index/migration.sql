-- Checkout caps unpaid orders per email and counts them on every order; without an index that
-- count reads every order of the store (audit DB-02: 58.8 ms vs 0.11 ms at 100k orders).
-- CONCURRENTLY keeps the Order table writable while the index builds, so this file must hold
-- this one statement only (it cannot run inside a transaction block).
CREATE INDEX CONCURRENTLY IF NOT EXISTS "Order_storeId_email_idx" ON "Order"("storeId", "email");
