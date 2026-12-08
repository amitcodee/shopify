-- Admin refunds carry an idempotency key so a double submit refunds once (audit API-08).
-- Adding a nullable column is instant; the unique index starts empty (all keys NULL).
ALTER TABLE "Refund" ADD COLUMN "idempotencyKey" UUID;

CREATE UNIQUE INDEX "Refund_orderId_paymentId_idempotencyKey_key"
  ON "Refund"("orderId", "paymentId", "idempotencyKey");
