-- 6-digit email confirmation code (hashed), sent alongside the confirmation link.
ALTER TABLE "User" ADD COLUMN     "emailCodeExpires" TIMESTAMP(3),
ADD COLUMN     "emailCodeHash" TEXT,
ADD COLUMN     "emailCodeTries" INTEGER NOT NULL DEFAULT 0;
