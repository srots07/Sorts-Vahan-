/**
 * Apply bike prices and variant line-ups from a reviewed data file. Dry run by default; `--apply` writes.
 * Refuses a protected (production) database. Re-running is safe.
 *
 *   npx tsx --env-file=.env --tsconfig tsconfig.json scripts/apply-bike-prices-2026-12.ts <data file> [--apply]
 *
 * Line: slug|page date|path|Name=rupees;NewName<OldName=rupees;...|replace
 *   - path is an Autocar brand/model, or a full https:// URL when the price came from another page;
 *   - a variant that does not exist is added (engine basics copied from the model, nothing else invented);
 *   - "replace" hides (status DRAFT, not deleted) the model's variants that the line does not list.
 */
import { PrismaClient, type Prisma } from "@prisma/client";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { setAllIndiaExShowroom } from "../src/modules/pricing/server/ex-showroom";
import { refreshPriceText } from "../src/lib/price-text";
// @ts-expect-error plain .mjs helper without types
import { findProtectedTarget } from "./db/targets.mjs";

const AC = "https://www.autocarindia.com/bikes/";
const BY = "bike-price-fix-2026-12";

type Entry = { name: string; old?: string; price: number };
type Line = { slug: string; url: string; entries: Entry[]; replace: boolean };

function readLines(file: string): Line[] {
  return readFileSync(file, "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => {
      const [slug, , path, list, flag] = l.split("|");
      const entries = list.split(";").map((part) => {
        const eq = part.lastIndexOf("=");
        const [name, old] = part.slice(0, eq).split("<");
        const price = Number(part.slice(eq + 1));
        if (!name || !Number.isInteger(price) || price <= 0) throw new Error(`Bad entry in ${slug}: ${part}`);
        return { name, old, price };
      });
      const url = path.startsWith("https://") ? path : `${AC}${path}/price-in-delhi`;
      return { slug, url, entries, replace: flag === "replace" };
    });
}

/** Only what is safe to carry to a sibling trim. Mileage, weight, range and features differ, so they stay empty. */
function baseSpecs(specs: Prisma.JsonValue, name: string, electric: boolean): Prisma.InputJsonObject {
  const s = (specs ?? {}) as Record<string, string | number | boolean>;
  const keys = electric ? ["motorKw", "seating", "gstRatePct"] : ["engineCc", "powerBhp", "torqueNm", "seating", "gstRatePct"];
  const out: Record<string, string | number | boolean> = {};
  for (const k of keys) if (s[k] !== undefined) out[k] = s[k];
  const kwh = name.match(/([\d.]+)\s*kWh/i);
  if (electric && kwh) out.batteryKwh = Number(kwh[1]);
  return out;
}

async function main() {
  const apply = process.argv.includes("--apply");
  const file = process.argv.slice(2).find((a) => !a.startsWith("--"));
  if (!file) throw new Error("Usage: apply-bike-prices-2026-12.ts <data file> [--apply]");
  const blocked = findProtectedTarget(["DIRECT_URL", "DATABASE_URL"]);
  if (blocked) throw new Error(`Refusing: ${blocked}`);

  const prisma = new PrismaClient();
  try {
    const plans = [];
    const totals = { priced: 0, added: 0, renamed: 0, hidden: 0, confirmed: 0 };
    for (const line of readLines(file)) {
      const model = await prisma.model.findFirst({
        where: { slug: line.slug, type: "BIKE", deletedAt: null },
        include: { variants: { orderBy: { exShowroomPrice: "asc" } } },
      });
      if (!model || !model.variants.length) throw new Error(`Model or variants not found: ${line.slug}`);
      const used = new Set<string>();
      const actions = line.entries.map((e) => {
        const v =
          model.variants.find((x) => x.name === e.name && !used.has(x.id)) ??
          model.variants.find((x) => x.name === e.old && !used.has(x.id));
        if (v) used.add(v.id);
        return { e, v };
      });
      const hide = line.replace ? model.variants.filter((v) => !used.has(v.id) && v.status === "PUBLISHED") : [];
      for (const { e, v } of actions) {
        if (!v) totals.added++;
        else {
          if (v.exShowroomPrice !== e.price) totals.priced++;
          else totals.confirmed++;
          if (v.name !== e.name) totals.renamed++;
        }
      }
      totals.hidden += hide.length;
      plans.push({ line, model, actions, hide });
    }
    console.log(totals);
    if (!apply) return console.log("Dry run. Add --apply to write.");

    mkdirSync("backups", { recursive: true });
    const ids = plans.flatMap((p) => p.model.variants.map((v) => v.id));
    writeFileSync(
      `backups/bike-lineups-${Date.now()}.json`,
      JSON.stringify(
        {
          models: plans.map((p) => p.model),
          faqs: await prisma.fAQ.findMany({ where: { modelId: { in: plans.map((p) => p.model.id) } } }),
          exShowroomRows: await prisma.exShowroomPrice.findMany({ where: { variantId: { in: ids } } }),
        },
        (_k, x) => (typeof x === "bigint" ? x.toString() : x),
      ),
    );

    const now = new Date();
    // Each model is its own transaction, so several can run at once (the database is ~90 ms away).
    const queue = [...plans];
    const writeOne = async ({ line, model, actions, hide }: (typeof plans)[number]) => {
      await prisma.$transaction(
        async (tx) => {
          const label = line.url.startsWith(AC) ? "Autocar India (Delhi)" : line.url.includes("autocarindia.com") ? "Autocar India" : "Manufacturer site, city not stated";
          const source = `${label}: ${line.url}`;
          const template = model.variants[0];
          for (const { e, v } of actions) {
            if (v) {
              if (v.exShowroomPrice === e.price && v.name === e.name && v.status === "PUBLISHED") {
                await tx.variant.update({ where: { id: v.id }, data: { lastVerifiedAt: now } });
                continue;
              }
              await tx.variant.update({
                where: { id: v.id },
                data: { name: e.name, exShowroomPrice: e.price, status: "PUBLISHED", lastVerifiedAt: now },
              });
              if (v.exShowroomPrice !== e.price) {
                await tx.priceHistory.create({ data: { variantId: v.id, oldPrice: v.exShowroomPrice, newPrice: e.price, changedBy: BY } });
                await setAllIndiaExShowroom(tx, { variantId: v.id, rupees: e.price, source, updatedBy: BY });
              }
            } else {
              const created = await tx.variant.create({
                data: {
                  modelId: model.id,
                  name: e.name,
                  fuel: template.fuel,
                  transmission: template.transmission,
                  transmissionId: template.transmissionId,
                  drivetrain: template.drivetrain,
                  exShowroomPrice: e.price,
                  specs: baseSpecs(template.specs, e.name, template.fuel === "Electric"),
                  features: {},
                  lastVerifiedAt: now,
                },
              });
              await setAllIndiaExShowroom(tx, { variantId: created.id, rupees: e.price, source, updatedBy: BY });
            }
          }
          if (hide.length) await tx.variant.updateMany({ where: { id: { in: hide.map((v) => v.id) } }, data: { status: "DRAFT", isBase: false, isTop: false } });

          const live = await tx.variant.findMany({
            where: { modelId: model.id, status: "PUBLISHED" },
            orderBy: { exShowroomPrice: "asc" },
            select: { id: true },
          });
          for (let i = 0; i < live.length; i++) {
            await tx.variant.update({ where: { id: live[i].id }, data: { trimRank: i + 1, isBase: i === 0, isTop: i === live.length - 1 } });
          }
          await refreshPriceText(tx, model.id);
        },
        { timeout: 60000, maxWait: 30000 },
      );
    };
    await Promise.all(
      Array.from({ length: 6 }, async () => {
        for (let next = queue.shift(); next; next = queue.shift()) await writeOne(next);
      }),
    );
    console.log(`Written: ${plans.length} models.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
