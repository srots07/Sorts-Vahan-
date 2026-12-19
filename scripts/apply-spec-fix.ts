/**
 * Apply a reviewed spec-fix file (data/fixes/*.json) to the database.
 *
 *   npx tsx --env-file=.env scripts/apply-spec-fix.ts data/fixes/<file>.json            dry run (default)
 *   npx tsx --env-file=.env scripts/apply-spec-fix.ts data/fixes/<file>.json --apply    write
 *
 * Safety:
 *   - refuses production (PROTECTED_DATABASE_ENDPOINTS) and anything but DEV_DATABASE_ENDPOINT;
 *   - models are matched by slug AND the brand's id; any model of another brand aborts the run;
 *   - BMW is always refused (its dataSource recovery is pending);
 *   - only model-level fields change: dimensions (merged, existing keys kept), seating, powertrains
 *     (only added when the model has none), dataSource, lastVerifiedAt. Variants, prices and colours are not touched;
 *   - before writing, every affected row is saved to data/fixes/backups/<file>-<timestamp>.json;
 *   - each model is written in its own transaction.
 */
import { PrismaClient } from "@prisma/client";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
// @ts-expect-error plain .mjs helper without types
import { describeTarget } from "./db/targets.mjs";

type Fix = {
  brand: string;
  type: "CAR" | "BIKE" | "TRUCK" | "AUTO";
  source: string;
  models: {
    slug: string;
    brochure?: string;
    seating?: number;
    dimensions?: Record<string, number>;
    powertrains?: Record<string, unknown>[];
  }[];
};

const BLOCKED_BRANDS = new Set(["bmw"]);

async function main() {
  const [file, flag] = process.argv.slice(2);
  if (!file) throw new Error("Usage: apply-spec-fix.ts <fix.json> [--apply]");
  const apply = flag === "--apply";

  for (const key of ["DATABASE_URL", "DIRECT_URL"]) {
    const t = describeTarget(process.env[key]);
    const protectedList = (process.env.PROTECTED_DATABASE_ENDPOINTS ?? "").toLowerCase().split(",").map((s) => s.trim());
    if (!t) throw new Error(`${key} is not set`);
    if (protectedList.includes(t.endpoint)) throw new Error(`${key} points at a protected (production) database. Refusing.`);
    if (!t.local && t.endpoint !== (process.env.DEV_DATABASE_ENDPOINT ?? "").toLowerCase())
      throw new Error(`${key} is not the dev database (${t.endpoint}). Refusing.`);
  }

  const fix: Fix = JSON.parse(readFileSync(file, "utf8"));
  if (BLOCKED_BRANDS.has(fix.brand.trim().toLowerCase())) throw new Error(`${fix.brand} is blocked. Refusing.`);

  const prisma = new PrismaClient();
  try {
    const brand = await prisma.brand.findFirst({ where: { name: { equals: fix.brand, mode: "insensitive" } }, select: { id: true, name: true } });
    if (!brand) throw new Error(`Brand "${fix.brand}" not found`);

    const models = await prisma.model.findMany({
      where: { slug: { in: fix.models.map((m) => m.slug) }, type: fix.type },
      select: { id: true, slug: true, name: true, brandId: true, seating: true, dimensions: true, dataSource: true, lastVerifiedAt: true, powertrains: true },
    });
    const wrongBrand = models.filter((m) => m.brandId !== brand.id);
    if (wrongBrand.length) throw new Error(`Not ${brand.name}: ${wrongBrand.map((m) => m.slug).join(", ")}. Refusing.`);
    const missing = fix.models.filter((f) => !models.some((m) => m.slug === f.slug)).map((f) => f.slug);
    if (missing.length) throw new Error(`Not found for ${brand.name}: ${missing.join(", ")}`);

    const now = new Date();
    const plans = fix.models.map((f) => {
      const m = models.find((x) => x.slug === f.slug)!;
      const dims = { ...(m.dimensions as Record<string, unknown> | null ?? {}) };
      const dimChanges: string[] = [];
      for (const [k, v] of Object.entries(f.dimensions ?? {}))
        if (dims[k] == null) { dims[k] = v; dimChanges.push(`${k}=${v}`); }
        else if (dims[k] !== v) dimChanges.push(`${k}: kept ${dims[k]} (file says ${v})`);
      const addPowertrains = m.powertrains.length ? [] : (f.powertrains ?? []);
      return {
        f, m, dims, dimChanges, addPowertrains,
        seating: m.seating ?? f.seating ?? null,
        // Keep the earlier source after the new one, so no provenance is lost.
        dataSource: `${fix.source}${f.brochure ? ` [${f.brochure}]` : ""}${m.dataSource ? ` | previously: ${m.dataSource}` : ""}`,
      };
    });

    for (const p of plans) {
      console.log(`\n${brand.name} ${p.m.name} (${p.m.slug})`);
      console.log(`  dimensions: ${p.dimChanges.join(", ") || "no change"}`);
      if (p.m.seating == null && p.f.seating) console.log(`  seating: ${p.f.seating}`);
      console.log(`  powertrains: ${p.m.powertrains.length ? `kept ${p.m.powertrains.length} existing` : `add ${p.addPowertrains.length}: ${p.addPowertrains.map((x) => x.engineName).join("; ")}`}`);
      console.log(`  dataSource: "${p.m.dataSource ?? ""}" -> "${p.dataSource}"`);
    }

    if (!apply) {
      console.log(`\nDry run: nothing written. Re-run with --apply to write ${plans.length} models.`);
      return;
    }

    const backupDir = path.join("data", "fixes", "backups");
    mkdirSync(backupDir, { recursive: true });
    const backup = path.join(backupDir, `${path.basename(file, ".json")}-${now.toISOString().replace(/[:.]/g, "-")}.json`);
    writeFileSync(backup, JSON.stringify(models, null, 2));
    console.log(`\nBackup of ${models.length} models written to ${backup}`);

    for (const p of plans) {
      await prisma.$transaction([
        prisma.model.update({
          where: { id: p.m.id },
          data: { dimensions: p.dims as object, seating: p.seating, dataSource: p.dataSource, lastVerifiedAt: now },
        }),
        ...p.addPowertrains.map((pt) =>
          prisma.powertrain.create({ data: { ...(pt as object), modelId: p.m.id } as never }),
        ),
      ]);
      console.log(`  wrote ${p.m.slug}`);
    }
    console.log(`\nDone: ${plans.length} ${brand.name} models updated.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
