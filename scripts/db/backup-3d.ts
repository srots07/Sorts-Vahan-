/**
 * Backup / restore for migration 20261128000001_remove_3d (prisma/migrations).
 *
 *   npx tsx --env-file=.env scripts/db/backup-3d.ts backup  [file]   # run BEFORE migrate deploy on a DB that still has 3D data
 *   npx tsx --env-file=.env scripts/db/backup-3d.ts restore [file]   # run AFTER the rollback SQL in docs/ROLLBACK.md
 *
 * Uses raw SQL because the generated Prisma client no longer knows these columns.
 * Default file: backups/20261128_01_remove_3d.json (git-ignored).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { PrismaClient } from "@prisma/client";

type ModelRow = { id: string; glbUrl: string | null; usdzUrl: string | null; hotspots: unknown };
type MediaRow = { id: string; modelId: string | null; articleId: string | null; url: string; alt: string; order: number; createdAt: Date };
type Backup = { migration: string; takenAt: string; models: ModelRow[]; depthMedia: MediaRow[] };

const MIGRATION = "20261128_01_remove_3d";
const [mode, file = `backups/${MIGRATION}.json`] = process.argv.slice(2);
const prisma = new PrismaClient();

async function backup() {
  const models = await prisma.$queryRawUnsafe<ModelRow[]>(
    `SELECT id, "glbUrl", "usdzUrl", hotspots FROM "Model"
     WHERE "glbUrl" IS NOT NULL OR "usdzUrl" IS NOT NULL OR hotspots IS NOT NULL`,
  );
  const depthMedia = await prisma.$queryRawUnsafe<MediaRow[]>(
    `SELECT id, "modelId", "articleId", url, alt, "order", "createdAt" FROM "Media" WHERE kind::text = 'DEPTH'`,
  );
  const data: Backup = { migration: MIGRATION, takenAt: new Date().toISOString(), models, depthMedia };
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(data, null, 2));
  console.log(`Backed up ${models.length} model rows and ${depthMedia.length} DEPTH media rows → ${file}`);
}

async function restore() {
  const data = JSON.parse(readFileSync(file, "utf8")) as Backup;
  if (data.migration !== MIGRATION) throw new Error(`Backup is for ${data.migration}, expected ${MIGRATION}`);
  // Set-based statements (one round trip each), run as one batch transaction.
  await prisma.$transaction([
    prisma.$executeRawUnsafe(
      `UPDATE "Model" m SET "glbUrl" = b."glbUrl", "usdzUrl" = b."usdzUrl", hotspots = b.hotspots
       FROM jsonb_to_recordset($1::jsonb) AS b(id text, "glbUrl" text, "usdzUrl" text, hotspots jsonb)
       WHERE m.id = b.id`,
      JSON.stringify(data.models),
    ),
    prisma.$executeRawUnsafe(
      `INSERT INTO "Media" (id, "modelId", "articleId", kind, url, alt, "order", "createdAt")
       SELECT id, "modelId", "articleId", 'DEPTH', url, alt, "order", "createdAt"
       FROM jsonb_to_recordset($1::jsonb)
         AS r(id text, "modelId" text, "articleId" text, url text, alt text, "order" int, "createdAt" timestamp(3))
       ON CONFLICT (id) DO NOTHING`,
      JSON.stringify(data.depthMedia),
    ),
  ]);
  console.log(`Restored ${data.models.length} model rows and ${data.depthMedia.length} DEPTH media rows from ${file}`);
}

(mode === "backup" ? backup() : mode === "restore" ? restore() : Promise.reject(new Error("usage: backup-3d.ts backup|restore [file]")))
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
