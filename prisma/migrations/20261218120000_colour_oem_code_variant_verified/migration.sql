-- Additive only: two nullable columns, no data changed.
ALTER TABLE "Colour" ADD COLUMN IF NOT EXISTS "oemCode" TEXT;
ALTER TABLE "Variant" ADD COLUMN IF NOT EXISTS "lastVerifiedAt" TIMESTAMP(3);
