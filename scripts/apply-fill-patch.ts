/**
 * Fill gaps only: never overwrites a value that is already set. Dev only, BMW refused.
 *
 *   npx tsx --env-file=.env scripts/apply-fill-patch.ts <patch.json>            dry run
 *   npx tsx --env-file=.env scripts/apply-fill-patch.ts <patch.json> --apply    write (backup first)
 *
 * patch.json:
 *   { source, variants: [{ id, brand, set: { specKey: value } }],
 *     colours: [{ brand, slug, names: string[] }] }
 * - variant spec keys are added only when absent;
 * - colours are added only to models that have none; hex is approximated from the name.
 */
import { PrismaClient } from "@prisma/client";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
// @ts-expect-error plain .mjs helper without types
import { describeTarget } from "./db/targets.mjs";

type Patch = {
  source: string;
  variants: { id: string; brand: string; set: Record<string, unknown> }[];
  colours: { brand: string; slug: string; names: string[] }[];
};

const HEX: [RegExp, string][] = [
  [/white|ivory|pearl|snow|polar|arctic|glacier|moonbeam/i, "#F2F2F0"],
  [/black|onyx|obsidian|midnight|night|carbon/i, "#151515"],
  [/silver|platinum|metal|steel|titan/i, "#BFC1C2"],
  [/grey|gray|graphite|slate|ash|lava/i, "#6E7073"],
  [/red|crimson|rosso|ruby|scarlet|flame|maroon|burgundy|wine/i, "#A31F24"],
  [/blue|blu|azure|navy|ocean|sapphire|cobalt|teal/i, "#1F4E8C"],
  [/green|verde|olive|emerald|jungle|forest|lime/i, "#2F5E3A"],
  [/yellow|giallo|sun/i, "#E2B714"],
  [/orange|copper|amber/i, "#D9661F"],
  [/gold|champagne|bronze|brown|beige|sand|desert|camel|khaki|tan/i, "#9B7A4C"],
  [/purple|violet|magenta|plum/i, "#5B2C6F"],
];
const hexOf = (n: string) => HEX.find(([r]) => r.test(n))?.[1] ?? "#808080";

async function main() {
  const [file, flag] = process.argv.slice(2);
  if (!file) throw new Error("Usage: apply-fill-patch.ts <patch.json> [--apply]");
  const apply = flag === "--apply";
  const protectedList = (process.env.PROTECTED_DATABASE_ENDPOINTS ?? "").toLowerCase().split(",").map((s) => s.trim());
  for (const key of ["DATABASE_URL", "DIRECT_URL"]) {
    const t = describeTarget(process.env[key]);
    if (!t || protectedList.includes(t.endpoint) || (!t.local && t.endpoint !== (process.env.DEV_DATABASE_ENDPOINT ?? "").toLowerCase()))
      throw new Error(`${key} is not the dev database. Refusing.`);
  }
  const patch: Patch = JSON.parse(readFileSync(file, "utf8"));
  const prisma = new PrismaClient();
  const now = new Date();
  const backup: unknown[] = [];
  const backupFile = path.join("data", "fixes", "backups", `${path.basename(file, ".json")}-${now.toISOString().replace(/[:.]/g, "-")}.json`);
  try {
    const bmw = await prisma.brand.findFirst({ where: { name: "BMW" }, select: { id: true } });
    let filled = 0;
    for (const p of patch.variants) {
      const v = await prisma.variant.findUnique({ where: { id: p.id }, include: { model: { include: { brand: true } } } });
      if (!v) { console.log(`skip ${p.id}: not found`); continue; }
      if (v.model.brandId === bmw?.id || v.model.brand.name !== p.brand) throw new Error(`${p.id} is ${v.model.brand.name}, expected ${p.brand}. Refusing.`);
      const specs = (v.specs ?? {}) as Record<string, unknown>;
      const add = Object.fromEntries(Object.entries(p.set).filter(([k, val]) => val != null && specs[k] == null));
      if (!Object.keys(add).length) continue;
      console.log(`${v.model.brand.name} ${v.model.name} / ${v.name}: +${JSON.stringify(add)}`);
      filled++;
      if (!apply) continue;
      backup.push({ variantId: v.id, specs: v.specs });
      mkdirSync(path.join("data", "fixes", "backups"), { recursive: true });
      writeFileSync(backupFile, JSON.stringify(backup, null, 1));
      await prisma.variant.update({ where: { id: v.id }, data: { specs: { ...specs, ...add } } });
      await prisma.$executeRaw`UPDATE "Variant" SET "lastVerifiedAt" = ${now} WHERE id = ${v.id}`;
    }
    let colourModels = 0;
    for (const c of patch.colours) {
      if (c.brand === "BMW") throw new Error("BMW is blocked.");
      const m = await prisma.model.findFirst({ where: { slug: c.slug, type: "CAR", brand: { name: c.brand } }, include: { _count: { select: { colours: true } } } });
      if (m && m.brandId === bmw?.id) throw new Error("BMW is blocked.");
      if (!m) { console.log(`skip colours ${c.brand} ${c.slug}: model not found`); continue; }
      if (m._count.colours > 0 || !c.names.length) continue;
      console.log(`${c.brand} ${m.name}: + ${c.names.length} colours (${c.names.join(", ")})`);
      colourModels++;
      if (!apply) continue;
      await prisma.colour.createMany({
        data: c.names.map((name) => ({
          modelId: m.id,
          name: name.replace(/\s*\(dual tone\)/i, "").trim(),
          hex: hexOf(name),
          hex2: /dual tone/i.test(name) ? "#151515" : null,
        })),
      });
    }
    console.log(`\n${filled} variants get new specs, ${colourModels} models get colours.`);
    if (!apply) console.log("Dry run: nothing written. Re-run with --apply.");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
