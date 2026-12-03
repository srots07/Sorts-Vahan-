-- AlterEnum
ALTER TYPE "VehicleType" ADD VALUE IF NOT EXISTS 'AUTO';
ALTER TYPE "BrandType" ADD VALUE IF NOT EXISTS 'AUTO';

-- CreateTable
CREATE TABLE IF NOT EXISTS "UsedVehicleListing" (
    "id" TEXT NOT NULL,
    "type" "VehicleType" NOT NULL,
    "brandName" TEXT NOT NULL,
    "modelName" TEXT NOT NULL,
    "bodyType" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "price" INTEGER NOT NULL,
    "kmDriven" INTEGER NOT NULL,
    "owners" INTEGER NOT NULL DEFAULT 1,
    "fuel" TEXT NOT NULL,
    "transmission" TEXT NOT NULL DEFAULT 'Manual',
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "sellerName" TEXT NOT NULL,
    "sellerPhone" TEXT NOT NULL,
    "description" TEXT,
    "images" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "status" "PublishStatus" NOT NULL DEFAULT 'DRAFT',
    "userId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UsedVehicleListing_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "UsedVehicleListing_type_status_idx" ON "UsedVehicleListing"("type", "status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "UsedVehicleListing_city_idx" ON "UsedVehicleListing"("city");
