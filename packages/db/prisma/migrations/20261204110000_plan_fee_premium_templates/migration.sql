-- Standard keeps the free templates and charges a 2.5% platform fee on sales; Pro includes every
-- premium template (no per-template purchase) and stays at 0%.
UPDATE "Plan" SET "transactionFeeBps" = 250, "updatedAt" = now() WHERE "code" = 'standard';

UPDATE "Plan"
SET "features" = array_append("features", 'premium_templates'), "updatedAt" = now()
WHERE "code" = 'pro' AND NOT ('premium_templates' = ANY ("features"));
