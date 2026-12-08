-- Foreign keys without a supporting index (audit DB-05): deleting or looking up the parent row
-- scanned the child table. These tables are small; plain CREATE INDEX holds a short write lock.
-- The large Order table gets its index CONCURRENTLY in the next migration.
CREATE INDEX IF NOT EXISTS "Refund_paymentId_idx" ON "Refund"("paymentId");
CREATE INDEX IF NOT EXISTS "Subscription_planId_idx" ON "Subscription"("planId");
CREATE INDEX IF NOT EXISTS "PlatformInvoice_subscriptionId_idx" ON "PlatformInvoice"("subscriptionId");
CREATE INDEX IF NOT EXISTS "Dispute_paymentId_idx" ON "Dispute"("paymentId");
CREATE INDEX IF NOT EXISTS "DraftOrder_customerId_idx" ON "DraftOrder"("customerId");
CREATE INDEX IF NOT EXISTS "GiftCard_customerId_idx" ON "GiftCard"("customerId");
CREATE INDEX IF NOT EXISTS "ApiToken_createdById_idx" ON "ApiToken"("createdById");
CREATE INDEX IF NOT EXISTS "PurchaseOrder_locationId_idx" ON "PurchaseOrder"("locationId");
CREATE INDEX IF NOT EXISTS "SupportTicket_openedById_idx" ON "SupportTicket"("openedById");
CREATE INDEX IF NOT EXISTS "SupportTicketMessage_authorId_idx" ON "SupportTicketMessage"("authorId");
