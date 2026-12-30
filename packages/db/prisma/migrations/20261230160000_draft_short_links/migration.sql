-- A short link can now stand for a draft order's invoice instead of an order.
ALTER TABLE "OrderShortLink" ALTER COLUMN "orderId" DROP NOT NULL;
ALTER TABLE "OrderShortLink" ADD COLUMN "draftOrderId" UUID;

-- CreateIndex
CREATE UNIQUE INDEX "OrderShortLink_draftOrderId_purpose_key" ON "OrderShortLink"("draftOrderId", "purpose");

-- AddForeignKey
ALTER TABLE "OrderShortLink" ADD CONSTRAINT "OrderShortLink_storeId_draftOrderId_fkey" FOREIGN KEY ("storeId", "draftOrderId") REFERENCES "DraftOrder"("storeId", "id") ON DELETE CASCADE ON UPDATE CASCADE;
