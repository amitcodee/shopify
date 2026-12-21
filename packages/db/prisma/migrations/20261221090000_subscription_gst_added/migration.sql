-- Prices used to include GST; new mandates charge it on top. Existing mandates keep false.
ALTER TABLE "Subscription" ADD COLUMN "gstAdded" BOOLEAN NOT NULL DEFAULT false;
