-- CreateTable
CREATE TABLE "StoreWhatsappLink" (
    "id" UUID NOT NULL,
    "storeId" UUID NOT NULL,
    "sessionId" TEXT NOT NULL,
    "state" TEXT NOT NULL DEFAULT 'connecting',
    "phone" TEXT,
    "problem" TEXT,
    "autoOrderConfirm" BOOLEAN NOT NULL DEFAULT true,
    "autoCodConfirm" BOOLEAN NOT NULL DEFAULT true,
    "autoShipped" BOOLEAN NOT NULL DEFAULT true,
    "autoDelivery" BOOLEAN NOT NULL DEFAULT true,
    "autoCancelled" BOOLEAN NOT NULL DEFAULT true,
    "connectedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StoreWhatsappLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WhatsappMessage" (
    "id" UUID NOT NULL,
    "storeId" UUID NOT NULL,
    "orderId" UUID,
    "kind" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "manual" BOOLEAN NOT NULL DEFAULT false,
    "actorUserId" UUID,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastError" TEXT,
    "gatewayId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sentAt" TIMESTAMP(3),

    CONSTRAINT "WhatsappMessage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StoreWhatsappLink_storeId_key" ON "StoreWhatsappLink"("storeId");

-- CreateIndex
CREATE INDEX "WhatsappMessage_status_nextAttemptAt_idx" ON "WhatsappMessage"("status", "nextAttemptAt");

-- CreateIndex
CREATE INDEX "WhatsappMessage_storeId_createdAt_idx" ON "WhatsappMessage"("storeId", "createdAt");

-- CreateIndex
CREATE INDEX "WhatsappMessage_orderId_kind_idx" ON "WhatsappMessage"("orderId", "kind");

-- AddForeignKey
ALTER TABLE "StoreWhatsappLink" ADD CONSTRAINT "StoreWhatsappLink_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WhatsappMessage" ADD CONSTRAINT "WhatsappMessage_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WhatsappMessage" ADD CONSTRAINT "WhatsappMessage_storeId_orderId_fkey" FOREIGN KEY ("storeId", "orderId") REFERENCES "Order"("storeId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

SELECT app_enable_tenant_rls('"StoreWhatsappLink"');
SELECT app_enable_tenant_rls('"WhatsappMessage"');
