-- Reverts 20261128_02_hero_slides. Drops all hero slides and colour links on media.
BEGIN;

ALTER TABLE "Media" DROP CONSTRAINT IF EXISTS "Media_colourId_fkey";
DROP INDEX IF EXISTS "Media_colourId_idx";
ALTER TABLE "Media" DROP COLUMN IF EXISTS "colourId";

DROP TABLE IF EXISTS "HeroSlide";

COMMIT;
