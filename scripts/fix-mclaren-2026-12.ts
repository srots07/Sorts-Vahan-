/**
 * One-off McLaren data fix (dev only), values from Autocar India variant pages fetched 2026-12-19.
 *
 *   npx tsx --env-file=.env scripts/fix-mclaren-2026-12.ts            dry run
 *   npx tsx --env-file=.env scripts/fix-mclaren-2026-12.ts --apply    write (backup first)
 *
 * Changes only McLaren rows (matched by brand id): variant name/fuel/specs/lastVerifiedAt, model seating/
 * dimensions/dataSource/lastVerifiedAt, one powertrain per model when it has none, and Artura colour names.
 * Prices are not changed. Spider/other variants are not added (no reliable ex-showroom price).
 */
import { PrismaClient } from "@prisma/client";
import { mkdirSync, writeFileSync } from "node:fs";
// @ts-expect-error plain .mjs helper without types
import { describeTarget } from "./db/targets.mjs";

const SRC = "Autocar India variant pages (autocarindia.com/cars/mclaren/...), secondary source, fetched 2026-12-19; seating = 2 (two-seat body)";

const FIX: Record<string, {
  url: string;
  variantName: string;
  fuel?: string;
  specs: Record<string, number>;
  dims: Record<string, number>;
  powertrain: Record<string, unknown>;
}> = {
  "750s": {
    url: "https://www.autocarindia.com/cars/mclaren/750s/40-petrol-coupe",
    variantName: "Coupe 4.0 V8",
    specs: { seating: 2, engineCc: 3994, powerBhp: 740, torqueNm: 800, mileageArai: 10.8, lengthMm: 4569, widthMm: 2161, heightMm: 1196, wheelbaseMm: 2670, kerbWeightKg: 1227, groundClearanceMm: 107, fuelTankL: 72 },
    dims: { lengthMm: 4569, widthMm: 2161, heightMm: 1196, wheelbaseMm: 2670, kerbWeightKg: 1227, groundClearanceMm: 107, fuelTankL: 72 },
    powertrain: { fuel: "Petrol", engineName: "4.0 l twin-turbo V8", engineCc: 3994, cylinders: 8, powerBhp: 740, torqueNm: 800, turbo: true },
  },
  artura: {
    url: "https://www.autocarindia.com/cars/mclaren/artura/30-phev-coupe",
    variantName: "PHEV Coupe 3.0 V6",
    fuel: "Hybrid",
    specs: { seating: 2, engineCc: 2993, powerBhp: 577, mileageArai: 21.74, batteryKwh: 7.4, lengthMm: 4539, widthMm: 2080, heightMm: 1193, wheelbaseMm: 2640, kerbWeightKg: 1498, fuelTankL: 66, gstRatePct: 40 },
    dims: { lengthMm: 4539, widthMm: 2080, heightMm: 1193, wheelbaseMm: 2640, kerbWeightKg: 1498, fuelTankL: 66 },
    powertrain: { fuel: "Hybrid", engineName: "3.0 l twin-turbo V6 plug-in hybrid (585 hp engine + 95 hp motor)", engineCc: 2993, cylinders: 6, powerBhp: 577, torqueNm: 720, batteryKwh: 7.4, turbo: true },
  },
  gts: {
    url: "https://www.autocarindia.com/cars/mclaren/gts/v8",
    variantName: "V8",
    specs: { seating: 2, engineCc: 3994, powerBhp: 626, torqueNm: 630, lengthMm: 4683, widthMm: 2095, heightMm: 1213, wheelbaseMm: 2675, kerbWeightKg: 1520, fuelTankL: 72 },
    dims: { lengthMm: 4683, widthMm: 2095, heightMm: 1213, wheelbaseMm: 2675, kerbWeightKg: 1520, fuelTankL: 72 },
    powertrain: { fuel: "Petrol", engineName: "4.0 l twin-turbo V8", engineCc: 3994, cylinders: 8, powerBhp: 626, torqueNm: 630, turbo: true },
  },
};

async function main() {
  const apply = process.argv.includes("--apply");
  const protectedList = (process.env.PROTECTED_DATABASE_ENDPOINTS ?? "").toLowerCase().split(",").map((s) => s.trim());
  for (const key of ["DATABASE_URL", "DIRECT_URL"]) {
    const t = describeTarget(process.env[key]);
    if (!t || protectedList.includes(t.endpoint) || (!t.local && t.endpoint !== (process.env.DEV_DATABASE_ENDPOINT ?? "").toLowerCase()))
      throw new Error(`${key} is not the dev database. Refusing.`);
  }

  const prisma = new PrismaClient();
  try {
    const brand = await prisma.brand.findFirstOrThrow({ where: { name: "McLaren" }, select: { id: true } });
    const models = await prisma.model.findMany({
      where: { brandId: brand.id, type: "CAR", slug: { in: Object.keys(FIX) } },
      include: { variants: true, colours: true, powertrains: true },
    });
    if (models.length !== Object.keys(FIX).length) throw new Error(`Expected ${Object.keys(FIX).length} McLaren models, found ${models.length}`);

    const now = new Date();
    for (const m of models) {
      const f = FIX[m.slug];
      const published = m.variants.filter((v) => v.status === "PUBLISHED");
      if (published.length !== 1) throw new Error(`${m.slug}: expected 1 published variant, found ${published.length}`);
      const v = published[0];
      const renames = m.colours.map((c) => ({ c, name: c.name.replace(/^(Standard|Elite|Launch-Specific):\s*/i, "") })).filter((x) => x.name !== x.c.name);
      console.log(`\n${m.name}: variant "${v.name}" -> "${f.variantName}"${f.fuel && f.fuel !== v.fuel ? `, fuel ${v.fuel} -> ${f.fuel}` : ""}`);
      for (const [k, val] of Object.entries(f.specs)) {
        const old = (v.specs as Record<string, unknown>)[k];
        if (old !== val) console.log(`  spec ${k}: ${old ?? "-"} -> ${val}`);
      }
      console.log(`  seating ${m.seating ?? "-"} -> 2; powertrains: ${m.powertrains.length ? "kept" : "add 1"}; colour renames: ${renames.length}`);
      if (!apply) continue;

      mkdirSync("data/fixes/backups", { recursive: true });
      writeFileSync(`data/fixes/backups/mclaren-${m.slug}-${now.toISOString().replace(/[:.]/g, "-")}.json`, JSON.stringify(m, null, 2));
      await prisma.$transaction([
        prisma.variant.update({
          where: { id: v.id },
          data: { name: f.variantName, ...(f.fuel ? { fuel: f.fuel } : {}), specs: { ...(v.specs as object), ...f.specs } },
        }),
        // Raw SQL so this works before `prisma generate` has picked up the new column.
        prisma.$executeRaw`UPDATE "Variant" SET "lastVerifiedAt" = ${now} WHERE id = ${v.id}`,
        prisma.model.update({
          where: { id: m.id },
          data: {
            seating: 2,
            dimensions: { ...((m.dimensions as object) ?? {}), ...f.dims },
            dataSource: `${SRC} [${f.url}]${m.dataSource ? ` | previously: ${m.dataSource}` : ""}`,
            lastVerifiedAt: now,
          },
        }),
        ...(m.powertrains.length ? [] : [prisma.powertrain.create({ data: { ...(f.powertrain as object), modelId: m.id } as never })]),
        ...renames.map((x) => prisma.colour.update({ where: { id: x.c.id }, data: { name: x.name } })),
      ]);
      console.log("  written");
    }
    if (!apply) console.log("\nDry run: nothing written. Re-run with --apply.");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
