-- Reverts 20261128_01_remove_3d (structure only).
-- Then restore data: npx tsx --env-file=.env scripts/db/backup-3d.ts restore
BEGIN;

ALTER TYPE "MediaKind" ADD VALUE IF NOT EXISTS 'DEPTH';

ALTER TABLE "Model" ADD COLUMN IF NOT EXISTS "glbUrl" TEXT;
ALTER TABLE "Model" ADD COLUMN IF NOT EXISTS "usdzUrl" TEXT;
ALTER TABLE "Model" ADD COLUMN IF NOT EXISTS "hotspots" JSONB;

COMMIT;
