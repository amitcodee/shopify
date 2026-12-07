-- AlterTable
ALTER TABLE "User" ADD COLUMN     "mfaEmailCodeExpires" TIMESTAMP(3),
ADD COLUMN     "mfaEmailCodeHash" TEXT,
ADD COLUMN     "mfaEmailCodeTries" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "mfaEmailEnabledAt" TIMESTAMP(3);
