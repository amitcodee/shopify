-- Plan features: which paid capabilities (developer API, webhooks, integrations) a plan unlocks.
ALTER TABLE "Plan" ADD COLUMN "features" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

-- A Pro plan with every feature, next to Standard (which keeps none). Operators can change both
-- in the platform console; existing installs without plans get it from the API's defaults.
INSERT INTO "Plan" (
  "id", "code", "name", "priceMonthly", "currency", "trialDays", "introPrice", "introCycles",
  "providerPlans", "maxProducts", "maxStaff", "maxOrdersPerMonth", "transactionFeeBps",
  "features", "active", "isDefault", "sortOrder", "createdAt", "updatedAt"
)
SELECT gen_random_uuid(), 'pro', 'Pro', 99900, 'INR', 7, NULL, 0,
       '{}'::jsonb, NULL, 15, NULL, 0,
       ARRAY['developer_api', 'webhooks', 'integrations']::TEXT[], true, false, 2, now(), now()
WHERE EXISTS (SELECT 1 FROM "Plan")
  AND NOT EXISTS (SELECT 1 FROM "Plan" WHERE "code" = 'pro');

-- Installs seeded before the single-plan switch still hold a hidden legacy USD 'pro' row, which
-- blocks the insert above. Turn it into the new Pro when nobody subscribes to it.
UPDATE "Plan"
SET "name" = 'Pro', "priceMonthly" = 99900, "currency" = 'INR', "trialDays" = 7,
    "introPrice" = NULL, "introCycles" = 0, "razorpayOfferId" = NULL, "providerPlans" = '{}'::jsonb, "maxProducts" = NULL,
    "maxStaff" = 15, "maxOrdersPerMonth" = NULL, "transactionFeeBps" = 0,
    "features" = ARRAY['developer_api', 'webhooks', 'integrations']::TEXT[], "active" = true,
    "isDefault" = false, "sortOrder" = 2, "updatedAt" = now()
WHERE "code" = 'pro' AND NOT "active"
  AND NOT EXISTS (SELECT 1 FROM "Subscription" s WHERE s."planId" = "Plan"."id");
