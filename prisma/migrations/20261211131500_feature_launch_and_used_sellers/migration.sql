CREATE TYPE "UsedListingSellerType" AS ENUM ('INDIVIDUAL', 'DEALER');

ALTER TABLE "UsedVehicleListing"
  ADD COLUMN "sellerType" "UsedListingSellerType" NOT NULL DEFAULT 'INDIVIDUAL',
  ADD COLUMN "sellerVerified" BOOLEAN NOT NULL DEFAULT false;
