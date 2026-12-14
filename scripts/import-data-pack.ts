/**
 * Import the "Sorts Vahan India Vehicle Data Pack (Nov 2026)".
 *
 *   npm run import:data-pack -- --pack "C:/path/to/SortsVahan_India_Vehicle_Data"                    # dry run (default)
 *   npm run import:data-pack -- --pack "C:/path/to/SortsVahan_India_Vehicle_Data" --retire-samples --apply
 *
 * Reads data/brands.csv, data/models.csv and pricing/pricing_rules.json as data (nothing in the pack
 * is executed). Logos are served from public/brand-logos/<cars|bikes>/<brand_slug>.<ext>, which are
 * committed to the repo; a brand only gets a logo URL when that file exists.
 *
 *   Brands  : real logos replace the generated avatars on existing brands; new brands are created
 *             inactive (their models are drafts). Placeholder logos in the pack are not used.
 *   Models  : created as DRAFT with isSample=false; dataSource records what the pack listed them as.
 *             Existing slugs are never overwritten (re-running is safe).
 *   Pricing : DRAFT PricingRules for states that have no road-tax rules yet, plus a national FASTag
 *             rule; a second person verifies them in /admin/pricing. Insurance tables are NOT
 *             imported: InsuranceTpRate / InsuranceOdEstimateRule have no draft state.
 *   --retire-samples: soft-deletes the sample models and renames their slugs to "<slug>-sample",
 *             so real models get the clean URLs. Nothing is hard-deleted.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { PrismaClient, type Prisma } from "@prisma/client";
import {
  PACK_TAG,
  csvObjects,
  planBrands,
  planModels,
  planNationalRules,
  planStateRules,
  stateCodesFor,
  type PackBrand,
  type PackModel,
  type PackPricing,
} from "../src/modules/catalog/data-pack";

const IMPORTER = "import:data-pack";

async function main() {
  const args = process.argv.slice(2);
  const arg = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
  const apply = args.includes("--apply");
  const retireSamples = args.includes("--retire-samples");
  const pack = arg("--pack");
  if (!pack || !existsSync(path.join(pack, "data", "models.csv"))) {
    throw new Error('Pass --pack "<folder containing data/ and pricing/>"');
  }

  const read = (rel: string) => readFileSync(path.join(pack, rel), "utf8");
  const packBrands = csvObjects(read("data/brands.csv")) as unknown as PackBrand[];
  const packModels = csvObjects(read("data/models.csv")) as unknown as PackModel[];
  const pricingPath = path.join(pack, "pricing", "pricing_rules.json");
  const pricing: PackPricing | null = existsSync(pricingPath) ? JSON.parse(readFileSync(pricingPath, "utf8")) : null;

  const publicDir = path.join(process.cwd(), "public");
  const publicLogo = (b: PackBrand) => {
    const rel = `brand-logos/${b.type === "car" ? "cars" : "bikes"}/${b.brand_slug}${path.extname(b.logo_file).toLowerCase()}`;
    return existsSync(path.join(publicDir, rel)) ? `/${rel}` : null;
  };

  const prisma = new PrismaClient();
  try {
    const [dbBrands, dbModels, dbStates, dbRules] = await Promise.all([
      prisma.brand.findMany({ select: { id: true, slug: true, types: true, logo: true } }),
      prisma.model.findMany({ select: { id: true, slug: true, name: true, isSample: true, deletedAt: true, dataSource: true, brand: { select: { slug: true } } } }),
      prisma.state.findMany({ select: { code: true, name: true } }),
      prisma.pricingRule.findMany({ select: { component: true, stateCode: true, vehicleType: true, fuels: true, sourceTitle: true } }),
    ]);

    // ---- plan ----
    const samples = dbModels.filter((m) => m.isSample);
    const sampleRenames = retireSamples
      ? samples.filter((m) => !m.slug.endsWith("-sample") || !m.deletedAt).map((m) => ({ id: m.id, slug: m.slug.endsWith("-sample") ? m.slug : `${m.slug}-sample`, wasDeleted: !!m.deletedAt }))
      : [];
    const takenSlugs = new Set(dbModels.map((m) => m.slug));
    for (const r of sampleRenames) {
      takenSlugs.delete(samples.find((s) => s.id === r.id)!.slug);
      takenSlugs.add(r.slug);
    }

    const brandPlans = planBrands(packBrands, dbBrands, publicLogo);
    const modelPlans = planModels(packModels, packBrands, brandPlans);
    // Already imported from the pack (same brand + name) is skipped even if the slug rule changed since.
    const imported = new Set(dbModels.filter((m) => m.dataSource?.startsWith(PACK_TAG)).map((m) => `${m.brand.slug}:${m.name}`));
    const alreadyImported = modelPlans.filter((m) => imported.has(`${m.brandSlug}:${m.data.name}`));
    const pending = modelPlans.filter((m) => !imported.has(`${m.brandSlug}:${m.data.name}`));
    const newModels = pending.filter((m) => !takenSlugs.has(m.data.slug));
    const skippedModels = pending.filter((m) => takenSlugs.has(m.data.slug));

    const statesWithRoadTax = new Set(dbRules.filter((r) => r.component === "ROAD_TAX" && r.stateCode).map((r) => r.stateCode!));
    const ruleKey = (r: { component: string; stateCode: string | null; vehicleType: string | null; fuels: string[] }) =>
      [r.component, r.stateCode ?? "*", r.vehicleType ?? "*", [...r.fuels].sort().join("+")].join("|");
    const packRuleKeys = new Set(dbRules.filter((r) => r.sourceTitle.startsWith(PACK_TAG)).map(ruleKey));
    const ruleStates: Array<{ packName: string; codes: string[]; skipped: string[] }> = [];
    const newRules = [];
    if (pricing) {
      for (const [packName, st] of Object.entries(pricing.states)) {
        const codes = stateCodesFor(packName, dbStates);
        const todo = codes.filter((c) => !statesWithRoadTax.has(c));
        ruleStates.push({ packName, codes: todo, skipped: codes.filter((c) => statesWithRoadTax.has(c)) });
        for (const code of todo) newRules.push(...planStateRules(packName, st, code));
      }
      newRules.push(...planNationalRules(pricing));
    }
    const rulesToCreate = newRules.filter((r) => !packRuleKeys.has(ruleKey(r)));

    // ---- report ----
    const count = (a: Array<{ action: string }>, k: string) => a.filter((x) => x.action === k).length;
    console.log(`Pack: ${packBrands.length} brands, ${packModels.length} models${pricing ? `, ${Object.keys(pricing.states).length} pricing states` : ""}`);
    console.log(`Brands : create ${count(brandPlans, "create")} (inactive), update logo ${count(brandPlans, "update-logo")}, keep ${count(brandPlans, "keep")}`);
    console.log(`Models : create ${newModels.length} as DRAFT, already imported ${alreadyImported.length}, skip ${skippedModels.length} (slug already used)${skippedModels.length ? `: ${skippedModels.map((m) => m.data.slug).join(", ")}` : ""}`);
    console.log(`Samples: ${retireSamples ? `retire ${sampleRenames.length} (soft-delete + "-sample" slug)` : `left as is (${samples.length}); pass --retire-samples to retire`}`);
    const covered = ruleStates.filter((s) => s.codes.length);
    console.log(`Pricing: ${rulesToCreate.length} DRAFT rules for ${covered.reduce((n, s) => n + s.codes.length, 0)} states (${covered.map((s) => s.codes.join("/")).join(", ")}); already have rules: ${ruleStates.flatMap((s) => s.skipped).join(", ") || "none"}`);
    const unmapped = ruleStates.filter((s) => !s.codes.length && !s.skipped.length).map((s) => s.packName);
    if (unmapped.length) console.log(`Pricing: pack states with no matching State row: ${unmapped.join(", ")}`);
    console.log("Insurance tables: not imported (no draft state in InsuranceTpRate / InsuranceOdEstimateRule).");

    if (!apply) {
      console.log("\nDry run — nothing written. Re-run with --apply to import.");
      return;
    }

    // ---- apply (each step is idempotent; re-running continues where a failed run stopped) ----
    if (sampleRenames.length) {
      const now = new Date();
      await prisma.$transaction(
        sampleRenames.map((r) => prisma.model.update({ where: { id: r.id }, data: { slug: r.slug, ...(r.wasDeleted ? {} : { deletedAt: now }) } }))
      );
      console.log(`✓ retired ${sampleRenames.length} sample models`);
    }

    const creates = brandPlans.flatMap((p) => (p.action === "create" ? [p.data] : []));
    if (creates.length) await prisma.brand.createMany({ data: creates, skipDuplicates: true });
    const logoUpdates = brandPlans.flatMap((p) => (p.action === "update-logo" ? [p] : []));
    if (logoUpdates.length) await prisma.$transaction(logoUpdates.map((p) => prisma.brand.update({ where: { slug: p.slug }, data: { logo: p.logo } })));
    console.log(`✓ brands: ${creates.length} created, ${logoUpdates.length} logos updated`);

    const brandIdBySlug = new Map((await prisma.brand.findMany({ select: { id: true, slug: true } })).map((b) => [b.slug, b.id]));
    const modelRows: Prisma.ModelCreateManyInput[] = newModels.map((m) => {
      const brandId = brandIdBySlug.get(m.brandSlug);
      if (!brandId) throw new Error(`Brand ${m.brandSlug} missing after brand step`);
      return { ...m.data, brandId };
    });
    const made = modelRows.length ? await prisma.model.createMany({ data: modelRows, skipDuplicates: true }) : { count: 0 };
    console.log(`✓ models: ${made.count} created as DRAFT`);
    if (made.count !== modelRows.length) console.warn(`! ${modelRows.length - made.count} planned models were not created (slug taken concurrently?) — re-run to see which.`);

    const ruleRows: Prisma.PricingRuleCreateManyInput[] = rulesToCreate.map((r) => ({
      ...r,
      conditions: r.conditions as Prisma.InputJsonValue,
      calc: r.calc as Prisma.InputJsonValue,
      status: "DRAFT",
      isSample: false,
      createdBy: IMPORTER,
    }));
    const rules = ruleRows.length ? await prisma.pricingRule.createMany({ data: ruleRows }) : { count: 0 };
    console.log(`✓ pricing: ${rules.count} DRAFT rules created`);

    await prisma.vehicleImportJob.create({
      data: {
        userId: IMPORTER,
        fileName: `${PACK_TAG} (${path.basename(pack)})`,
        totalRows: packBrands.length + packModels.length,
        createdCount: creates.length + made.count,
        updatedCount: logoUpdates.length,
        errorCount: 0,
        errors: skippedModels.map((m) => ({ sheet: "models", row: m.packKey, message: `slug "${m.data.slug}" already used` })),
        status: "COMPLETED",
      },
    });
    console.log("✓ import recorded in VehicleImportJob. Public pages pick up brand logo changes within 5 minutes (data cache).");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
