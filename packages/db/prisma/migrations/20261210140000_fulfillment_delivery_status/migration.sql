-- CreateEnum
CREATE TYPE "DeliveryStatus" AS ENUM ('IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'RETURNED');

-- AlterTable
ALTER TABLE "Fulfillment" ADD COLUMN     "deliveredAt" TIMESTAMP(3),
ADD COLUMN     "deliveryStatus" "DeliveryStatus" NOT NULL DEFAULT 'IN_TRANSIT',
ADD COLUMN     "deliveryUpdatedAt" TIMESTAMP(3);

