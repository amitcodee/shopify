-- Theme library: a merchant's own saved theme designs (Pro plan feature `custom_themes`).

-- AlterTable
ALTER TABLE "Store" ADD COLUMN     "liveThemeId" UUID;

-- CreateTable
CREATE TABLE "StoreTheme" (
    "id" UUID NOT NULL,
    "storeId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "preset" TEXT NOT NULL,
    "settings" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StoreTheme_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StoreTheme_storeId_updatedAt_idx" ON "StoreTheme"("storeId", "updatedAt");

-- AddForeignKey
ALTER TABLE "StoreTheme" ADD CONSTRAINT "StoreTheme_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;

SELECT app_enable_tenant_rls('"StoreTheme"');

-- Designing your own themes is part of Pro.
UPDATE "Plan"
SET "features" = array_append("features", 'custom_themes'), "updatedAt" = now()
WHERE "code" = 'pro' AND NOT ('custom_themes' = ANY ("features"));
