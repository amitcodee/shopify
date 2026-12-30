-- CreateTable
CREATE TABLE "CourierLink" (
    "id" UUID NOT NULL,
    "storeId" UUID NOT NULL,
    "provider" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "tokenHint" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "notifyCustomer" BOOLEAN NOT NULL DEFAULT true,
    "autoFulfill" BOOLEAN NOT NULL DEFAULT true,
    "lastEventAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CourierLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CourierEvent" (
    "id" UUID NOT NULL,
    "storeId" UUID NOT NULL,
    "provider" TEXT NOT NULL,
    "orderId" UUID,
    "orderNumber" INTEGER,
    "trackingNumber" TEXT,
    "courier" TEXT,
    "rawStatus" TEXT,
    "status" TEXT,
    "result" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CourierEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CourierLink_storeId_provider_key" ON "CourierLink"("storeId", "provider");

-- CreateIndex
CREATE INDEX "CourierEvent_storeId_createdAt_idx" ON "CourierEvent"("storeId", "createdAt");

-- CreateIndex
CREATE INDEX "Fulfillment_storeId_trackingNumber_idx" ON "Fulfillment"("storeId", "trackingNumber");

-- AddForeignKey
ALTER TABLE "CourierLink" ADD CONSTRAINT "CourierLink_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CourierEvent" ADD CONSTRAINT "CourierEvent_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;

SELECT app_enable_tenant_rls('"CourierLink"');
SELECT app_enable_tenant_rls('"CourierEvent"');
