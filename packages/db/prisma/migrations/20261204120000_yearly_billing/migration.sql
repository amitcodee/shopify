-- Yearly billing: an optional yearly price per plan and the interval each subscription uses.
-- AlterTable
ALTER TABLE "Plan" ADD COLUMN     "priceYearly" INTEGER;

-- AlterTable
ALTER TABLE "Subscription" ADD COLUMN     "billingInterval" TEXT NOT NULL DEFAULT 'month';


-- Two months free on a yearly plan: Standard ₹7,990/year, Pro ₹9,990/year.
UPDATE "Plan" SET "priceYearly" = 799000, "updatedAt" = now() WHERE "code" = 'standard' AND "priceYearly" IS NULL;
UPDATE "Plan" SET "priceYearly" = 999000, "updatedAt" = now() WHERE "code" = 'pro' AND "priceYearly" IS NULL;
