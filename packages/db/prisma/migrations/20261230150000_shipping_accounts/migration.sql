-- CreateTable
CREATE TABLE "ShippingAccount" (
    "id" UUID NOT NULL,
    "storeId" UUID NOT NULL,
    "provider" TEXT NOT NULL,
    "credentialsEnc" TEXT NOT NULL,
    "accountHint" TEXT NOT NULL,
    "tokenEnc" TEXT,
    "tokenExpiresAt" TIMESTAMP(3),
    "pickupLocation" TEXT,
    "autoPush" BOOLEAN NOT NULL DEFAULT true,
    "defaultWeightGrams" INTEGER NOT NULL DEFAULT 500,
    "lengthCm" INTEGER NOT NULL DEFAULT 15,
    "breadthCm" INTEGER NOT NULL DEFAULT 10,
    "heightCm" INTEGER NOT NULL DEFAULT 10,
    "problem" TEXT,
    "verifiedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ShippingAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ShippingPush" (
    "id" UUID NOT NULL,
    "storeId" UUID NOT NULL,
    "orderId" UUID NOT NULL,
    "provider" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "manual" BOOLEAN NOT NULL DEFAULT false,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastError" TEXT,
    "externalOrderId" TEXT,
    "externalShipmentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sentAt" TIMESTAMP(3),

    CONSTRAINT "ShippingPush_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ShippingAccount_storeId_provider_key" ON "ShippingAccount"("storeId", "provider");

-- CreateIndex
CREATE UNIQUE INDEX "ShippingPush_orderId_provider_key" ON "ShippingPush"("orderId", "provider");

-- CreateIndex
CREATE INDEX "ShippingPush_status_nextAttemptAt_idx" ON "ShippingPush"("status", "nextAttemptAt");

-- CreateIndex
CREATE INDEX "ShippingPush_storeId_createdAt_idx" ON "ShippingPush"("storeId", "createdAt");

-- AddForeignKey
ALTER TABLE "ShippingAccount" ADD CONSTRAINT "ShippingAccount_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShippingPush" ADD CONSTRAINT "ShippingPush_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShippingPush" ADD CONSTRAINT "ShippingPush_storeId_orderId_fkey" FOREIGN KEY ("storeId", "orderId") REFERENCES "Order"("storeId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

SELECT app_enable_tenant_rls('"ShippingAccount"');
SELECT app_enable_tenant_rls('"ShippingPush"');
