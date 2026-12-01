# Rollback

Prisma Migrate only rolls forward. To undo a migration: run its down SQL, then tell Prisma the migration is no longer applied, then delete or fix the migration folder.

```
npx prisma db execute --schema prisma/schema.prisma --file down.sql   # down.sql = the SQL block below
npx prisma migrate resolve --rolled-back <migration_name>
```

Roll back newest first. Take a Neon branch or snapshot of the database before any rollback.

## 20261201195000_city_exshowroom_and_ev_od

Drops city-level ex-showroom links and EV kW bands on insurance OD estimate rules.

```sql
BEGIN;

DROP INDEX IF EXISTS "ex_showroom_prices_variant_id_state_code_city_id_effective__idx";
ALTER TABLE "ex_showroom_prices" DROP COLUMN IF EXISTS "city_id";
ALTER TABLE "insurance_od_estimate_rules" DROP COLUMN IF EXISTS "kw_to";
ALTER TABLE "insurance_od_estimate_rules" DROP COLUMN IF EXISTS "kw_from";

COMMIT;
```

## 20261130150100_launch_alert_notified

Drops the "launch email sent" timestamps (subscribers may be emailed again).

```sql
ALTER TABLE "LaunchAlert" DROP COLUMN IF EXISTS "notified_at";
```

## 20261130150000_contact_messages

Deletes every Contact / Advertise form message. Export them first if they matter.

```sql
DROP TABLE IF EXISTS "contact_messages";
```

## 20261128000002_hero_slides

Deletes all hero slides and the colour links on gallery photos.

```sql
BEGIN;

ALTER TABLE "Media" DROP CONSTRAINT IF EXISTS "Media_colourId_fkey";
DROP INDEX IF EXISTS "Media_colourId_idx";
ALTER TABLE "Media" DROP COLUMN IF EXISTS "colourId";

DROP TABLE IF EXISTS "HeroSlide";

COMMIT;
```

## 20261128000001_remove_3d

Restores the structure only. Then restore the data from the backup taken before the migration:
`npx tsx --env-file=.env scripts/db/backup-3d.ts restore` (reads `backups/20261128_01_remove_3d.json`).
Roll back `20261128000002_hero_slides` first.

```sql
BEGIN;

ALTER TYPE "MediaKind" ADD VALUE IF NOT EXISTS 'DEPTH';

ALTER TABLE "Model" ADD COLUMN IF NOT EXISTS "glbUrl" TEXT;
ALTER TABLE "Model" ADD COLUMN IF NOT EXISTS "usdzUrl" TEXT;
ALTER TABLE "Model" ADD COLUMN IF NOT EXISTS "hotspots" JSONB;

COMMIT;
```

## 0000_baseline

Not reversible. It is the schema as it was before Prisma Migrate was adopted (2026-11-28).
