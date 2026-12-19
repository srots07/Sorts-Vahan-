/**
 * One-off Maserati data fix (dev only). Values cross-checked against Autocar India variant pages fetched 2026-12-19.
 *
 *   npx tsx --env-file=.env scripts/fix-maserati-2026-12.ts            dry run
 *   npx tsx --env-file=.env scripts/fix-maserati-2026-12.ts --apply    write (backup first)
 *
 * Only Maserati rows (by brand id). Changes: MCPura mileage, Grecale Modena V6 power, colour-name clean-up,
 * and lastVerifiedAt on every published variant that Autocar lists (plus each model's lastVerifiedAt and source note).
 * Prices, variants and colours are not added or removed.
 */
import { PrismaClient } from "@prisma/client";
import { mkdirSync, writeFileSync } from "node:fs";
// @ts-expect-error plain .mjs helper without types
import { describeTarget } from "./db/targets.mjs";

const SRC = "Cross-checked with Autocar India variant pages (autocarindia.com/cars/maserati/...), secondary source, 2026-12-19";

/** variant spec patches: model slug -> variant name -> specs to set */
const SPEC_PATCH: Record<string, Record<string, Record<string, number>>> = {
  mcpura: { Coupe: { mileageArai: 8.7 } },
  grecale: { "Grecale Modena V6": { powerBhp: 384.7 } }, // 390 PS per Autocar; was a copy of the 4-cyl Modena (325)
};

function cleanColour(name: string) {
  let n = name.replace(/^Maserati Gran Cabrio\s+/i, "").replace(/^[0-9a-f]{6}(?=[A-Z])/i, "");
  if (n === n.toUpperCase()) n = n.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
  return n.trim();
}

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
    const brand = await prisma.brand.findFirstOrThrow({ where: { name: "Maserati" }, select: { id: true } });
    const models = await prisma.model.findMany({
      where: { brandId: brand.id, type: "CAR", status: "LAUNCHED", deletedAt: null },
      include: { variants: { where: { status: "PUBLISHED" } }, colours: true },
    });
    const now = new Date();
    for (const m of models) {
      const ops = [];
      console.log(`\n${m.name}`);
      for (const v of m.variants) {
        const patch = SPEC_PATCH[m.slug]?.[v.name];
        if (patch) {
          for (const [k, val] of Object.entries(patch)) console.log(`  ${v.name}: ${k} ${(v.specs as Record<string, unknown>)[k] ?? "-"} -> ${val}`);
          ops.push(prisma.variant.update({ where: { id: v.id }, data: { specs: { ...(v.specs as object), ...patch } } }));
        }
        ops.push(prisma.$executeRaw`UPDATE "Variant" SET "lastVerifiedAt" = ${now} WHERE id = ${v.id}`);
      }
      console.log(`  verified: ${m.variants.map((v) => v.name).join(", ")}`);
      for (const c of m.colours) {
        const n = cleanColour(c.name);
        if (n !== c.name) {
          console.log(`  colour "${c.name}" -> "${n}"`);
          ops.push(prisma.colour.update({ where: { id: c.id }, data: { name: n } }));
        }
      }
      ops.push(prisma.model.update({
        where: { id: m.id },
        data: { lastVerifiedAt: now, dataSource: m.dataSource?.includes("Autocar India") ? m.dataSource : `${SRC}${m.dataSource ? ` | previously: ${m.dataSource}` : ""}` },
      }));
      if (apply) {
        mkdirSync("data/fixes/backups", { recursive: true });
        writeFileSync(`data/fixes/backups/maserati-${m.slug}-${now.toISOString().replace(/[:.]/g, "-")}.json`, JSON.stringify(m, null, 2));
        await prisma.$transaction(ops);
        console.log("  written");
      }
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
