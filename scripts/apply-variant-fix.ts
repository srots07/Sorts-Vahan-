/**
 * Replace placeholder variants with a reviewed variant list (data/fixes/*-variants-*.json). Dev only.
 *
 *   npx tsx --env-file=.env scripts/apply-variant-fix.ts <file.json>            dry run
 *   npx tsx --env-file=.env scripts/apply-variant-fix.ts <file.json> --apply    write (backup first)
 *
 * Per model (matched by slug AND brand id; BMW refused):
 *   - every currently PUBLISHED variant is set to DRAFT (kept, not deleted: leads and price history may point at it);
 *   - the file's variants are created as PUBLISHED, ordered by price (trimRank, isBase, isTop), with
 *     lastVerifiedAt = now; gstRatePct is copied from the old variant of the same fuel (else the first old one);
 *   - the model gets lastVerifiedAt and a source note (the earlier note is kept after it).
 * Each model is one transaction.
 */
import { PrismaClient } from "@prisma/client";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
// @ts-expect-error plain .mjs helper without types
import { describeTarget } from "./db/targets.mjs";

type V = { name: string; fuel: string; transmission: string; exShowroomPrice: number; specs: Record<string, unknown>; source?: string };
type Fix = { brand: string; source: string; models: Record<string, V[]> };

async function main() {
  const [file, flag] = process.argv.slice(2);
  if (!file) throw new Error("Usage: apply-variant-fix.ts <file.json> [--apply]");
  const apply = flag === "--apply";
  const protectedList = (process.env.PROTECTED_DATABASE_ENDPOINTS ?? "").toLowerCase().split(",").map((s) => s.trim());
  for (const key of ["DATABASE_URL", "DIRECT_URL"]) {
    const t = describeTarget(process.env[key]);
    if (!t || protectedList.includes(t.endpoint) || (!t.local && t.endpoint !== (process.env.DEV_DATABASE_ENDPOINT ?? "").toLowerCase()))
      throw new Error(`${key} is not the dev database. Refusing.`);
  }
  const fix: Fix = JSON.parse(readFileSync(file, "utf8"));
  if (fix.brand.trim().toLowerCase() === "bmw") throw new Error("BMW is blocked. Refusing.");

  const prisma = new PrismaClient();
  try {
    const brand = await prisma.brand.findFirstOrThrow({ where: { name: fix.brand }, select: { id: true } });
    const slugs = Object.keys(fix.models);
    const models = await prisma.model.findMany({
      where: { slug: { in: slugs }, type: "CAR" },
      include: { variants: { where: { status: "PUBLISHED" } } },
    });
    const wrong = models.filter((m) => m.brandId !== brand.id);
    if (wrong.length) throw new Error(`Not ${fix.brand}: ${wrong.map((m) => m.slug).join(", ")}. Refusing.`);
    const missing = slugs.filter((s) => !models.some((m) => m.slug === s));
    if (missing.length) throw new Error(`Models not found: ${missing.join(", ")}`);

    const now = new Date();
    if (apply) mkdirSync(path.join("data", "fixes", "backups"), { recursive: true });
    for (const m of models) {
      const list = [...fix.models[m.slug]].sort((a, b) => a.exShowroomPrice - b.exShowroomPrice);
      const gstFor = (fuel: string) => {
        const old = m.variants.find((v) => v.fuel === fuel) ?? m.variants[0];
        return (old?.specs as Record<string, unknown> | undefined)?.gstRatePct;
      };
      console.log(`\n${m.name}: hide ${m.variants.length} (${m.variants.map((v) => v.name).join(", ")}) -> add ${list.length}`);
      for (const v of list) console.log(`  + ${v.name} | ${v.fuel} ${v.transmission} | ₹${v.exShowroomPrice.toLocaleString("en-IN")}`);
      if (!apply) continue;

      writeFileSync(path.join("data", "fixes", "backups", `${path.basename(file, ".json")}-${m.slug}-${now.toISOString().replace(/[:.]/g, "-")}.json`), JSON.stringify(m, null, 2));
      await prisma.$transaction(async (tx) => {
        await tx.variant.updateMany({ where: { id: { in: m.variants.map((v) => v.id) } }, data: { status: "DRAFT" } });
        for (const [i, v] of list.entries()) {
          const gst = v.specs.gstRatePct ?? gstFor(v.fuel);
          const created = await tx.variant.create({
            data: {
              modelId: m.id,
              name: v.name,
              fuel: v.fuel,
              transmission: v.transmission,
              exShowroomPrice: v.exShowroomPrice,
              trimRank: i + 1,
              isBase: i === 0,
              isTop: i === list.length - 1,
              status: "PUBLISHED",
              specs: { ...v.specs, ...(gst != null ? { gstRatePct: gst } : {}), ...(v.source ? { sourceUrl: v.source } : {}) },
              features: {},
            },
          });
          await tx.$executeRaw`UPDATE "Variant" SET "lastVerifiedAt" = ${now} WHERE id = ${created.id}`;
        }
        await tx.model.update({
          where: { id: m.id },
          data: { lastVerifiedAt: now, dataSource: `${fix.source}${m.dataSource ? ` | previously: ${m.dataSource}` : ""}` },
        });
      }, { timeout: 60_000 });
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
