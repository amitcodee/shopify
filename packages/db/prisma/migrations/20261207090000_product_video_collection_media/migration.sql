-- Product gallery videos (uploaded files and YouTube/Vimeo embeds) and collection cover images + SEO.
-- "isDefault" and "imageStorageKey" were added to the schema earlier without a migration.
ALTER TABLE "ProductImage" ADD COLUMN IF NOT EXISTS "mediaType" TEXT NOT NULL DEFAULT 'image',
ADD COLUMN IF NOT EXISTS "videoKey" TEXT,
ADD COLUMN IF NOT EXISTS "videoUrl" TEXT;

ALTER TABLE "Collection" ADD COLUMN IF NOT EXISTS "isDefault" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS "imageStorageKey" TEXT,
ADD COLUMN IF NOT EXISTS "imageAlt" TEXT NOT NULL DEFAULT '',
ADD COLUMN IF NOT EXISTS "imageWidth" INTEGER,
ADD COLUMN IF NOT EXISTS "imageHeight" INTEGER,
ADD COLUMN IF NOT EXISTS "imageWidths" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
ADD COLUMN IF NOT EXISTS "seoTitle" TEXT,
ADD COLUMN IF NOT EXISTS "seoDescription" TEXT;
