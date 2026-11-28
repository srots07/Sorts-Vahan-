-- hero_slides — admin-managed home hero slides + per-colour gallery photos (additive).
-- Rollback: docs/ROLLBACK.md

BEGIN;

CREATE TABLE IF NOT EXISTS "HeroSlide" (
  "id"           TEXT         NOT NULL,
  "imageDesktop" TEXT         NOT NULL,
  "imageMobile"  TEXT,
  "videoUrl"     TEXT,
  "alt"          TEXT         NOT NULL,
  "headline"     TEXT,
  "subheadline"  TEXT,
  "ctaLabel"     TEXT,
  "link"         TEXT,
  "order"        INTEGER      NOT NULL DEFAULT 0,
  "active"       BOOLEAN      NOT NULL DEFAULT true,
  "startsAt"     TIMESTAMP(3),
  "endsAt"       TIMESTAMP(3),
  "createdAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"    TIMESTAMP(3) NOT NULL,
  CONSTRAINT "HeroSlide_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "HeroSlide_active_order_idx" ON "HeroSlide"("active", "order");

ALTER TABLE "Media" ADD COLUMN IF NOT EXISTS "colourId" TEXT;
CREATE INDEX IF NOT EXISTS "Media_colourId_idx" ON "Media"("colourId");
ALTER TABLE "Media" DROP CONSTRAINT IF EXISTS "Media_colourId_fkey";
ALTER TABLE "Media" ADD CONSTRAINT "Media_colourId_fkey"
  FOREIGN KEY ("colourId") REFERENCES "Colour"("id") ON DELETE SET NULL ON UPDATE CASCADE;

COMMIT;
