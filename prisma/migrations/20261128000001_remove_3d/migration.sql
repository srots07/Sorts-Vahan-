-- remove_3d — drop 3D/AR columns and the DEPTH media kind (ADR-002).
-- Drops data. On any database that still has 3D data, back it up first:
--   npx tsx --env-file=.env scripts/db/backup-3d.ts backup
-- Rollback: docs/ROLLBACK.md

BEGIN;

ALTER TABLE "Model" DROP COLUMN IF EXISTS "glbUrl";
ALTER TABLE "Model" DROP COLUMN IF EXISTS "usdzUrl";
ALTER TABLE "Model" DROP COLUMN IF EXISTS "hotspots";

-- Postgres cannot drop an enum value: rebuild MediaKind without DEPTH.
DELETE FROM "Media" WHERE kind::text = 'DEPTH';
ALTER TYPE "MediaKind" RENAME TO "MediaKind_old";
CREATE TYPE "MediaKind" AS ENUM (
  'OVERVIEW', 'EXTERIOR', 'INTERIOR', 'INFOTAINMENT', 'DASHBOARD', 'SEATS',
  'BOOT', 'ENGINE', 'WHEELS', 'SPY', 'VIDEO', 'SPIN_360'
);
ALTER TABLE "Media" ALTER COLUMN kind TYPE "MediaKind" USING kind::text::"MediaKind";
DROP TYPE "MediaKind_old";

COMMIT;
