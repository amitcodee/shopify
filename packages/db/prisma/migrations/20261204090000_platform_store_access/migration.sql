-- Support access: a super admin's time-limited access to one store's admin. Platform table: no RLS.
-- CreateTable
CREATE TABLE "PlatformStoreAccess" (
    "id" UUID NOT NULL,
    "storeId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "reason" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "endedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlatformStoreAccess_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PlatformStoreAccess_storeId_userId_expiresAt_idx" ON "PlatformStoreAccess"("storeId", "userId", "expiresAt");

-- CreateIndex
CREATE INDEX "PlatformStoreAccess_userId_expiresAt_idx" ON "PlatformStoreAccess"("userId", "expiresAt");

-- AddForeignKey
ALTER TABLE "PlatformStoreAccess" ADD CONSTRAINT "PlatformStoreAccess_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlatformStoreAccess" ADD CONSTRAINT "PlatformStoreAccess_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

