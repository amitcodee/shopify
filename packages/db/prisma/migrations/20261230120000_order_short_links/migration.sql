-- AlterTable
ALTER TABLE "WhatsappMessage" ADD COLUMN "previewUrl" TEXT,
ADD COLUMN "previewTitle" TEXT;

-- CreateTable
CREATE TABLE "OrderShortLink" (
    "id" UUID NOT NULL,
    "storeId" UUID NOT NULL,
    "orderId" UUID NOT NULL,
    "purpose" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrderShortLink_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "OrderShortLink_code_key" ON "OrderShortLink"("code");

-- CreateIndex
CREATE INDEX "OrderShortLink_storeId_idx" ON "OrderShortLink"("storeId");

-- CreateIndex
CREATE UNIQUE INDEX "OrderShortLink_orderId_purpose_key" ON "OrderShortLink"("orderId", "purpose");

-- AddForeignKey
ALTER TABLE "OrderShortLink" ADD CONSTRAINT "OrderShortLink_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderShortLink" ADD CONSTRAINT "OrderShortLink_storeId_orderId_fkey" FOREIGN KEY ("storeId", "orderId") REFERENCES "Order"("storeId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

SELECT app_enable_tenant_rls('"OrderShortLink"');
