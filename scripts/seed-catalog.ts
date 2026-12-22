/**
 * Loads the built-in catalogue data (brands, trucks, autos, news) into the database.
 * Page requests never do this; run it on a new database, or after changing a seed list.
 *
 *   npm run seed:catalog                        # dry run: shows the target and the steps
 *   npm run seed:catalog -- --apply             # run every step
 *   npm run seed:catalog -- trucks news --apply # run some steps
 *
 * The steps only add missing records; they never change or delete existing ones. (A brand that gains
 * a seeded category, e.g. a car maker that also sells trucks, gets that vehicle type added to it.)
 * A database listed in PROTECTED_DATABASE_ENDPOINTS also needs --allow-protected.
 */
import { PrismaClient } from "@prisma/client";
import { ensureAutoPricingSeeded, ensureAutosAndTrailersSeeded } from "../src/modules/catalog/autos-trailers-seed";
import { ensureBikeBrandsSeeded } from "../src/modules/catalog/bike-brands-seed";
import { ensureCarBrandsSeeded } from "../src/modules/catalog/car-brands-seed";
import { ensureNewsSeeded } from "../src/modules/catalog/news-seed";
import { ensureTrucksSeeded } from "../src/modules/catalog/trucks-seed";
import { describeTarget, findProtectedTarget } from "./db/targets.mjs";

// Order matters: brands first, then the models that belong to them.
const STEPS: Record<string, (prisma: PrismaClient) => Promise<void>> = {
  "car-brands": ensureCarBrandsSeeded,
  "bike-brands": ensureBikeBrandsSeeded,
  trucks: ensureTrucksSeeded,
  autos: ensureAutosAndTrailersSeeded,
  "auto-pricing": ensureAutoPricingSeeded,
  news: ensureNewsSeeded,
};

async function main() {
  const args = process.argv.slice(2);
  const flags = args.filter((a) => a.startsWith("--"));
  const names = args.filter((a) => !a.startsWith("--"));
  const unknown = [...names.filter((n) => !(n in STEPS)), ...flags.filter((f) => f !== "--apply" && f !== "--allow-protected")];
  if (unknown.length) throw new Error(`Unknown argument(s): ${unknown.join(", ")}. Steps: ${Object.keys(STEPS).join(", ")}`);

  const selected = Object.keys(STEPS).filter((n) => names.length === 0 || names.includes(n));
  const target = describeTarget(process.env.DATABASE_URL);
  if (!target) throw new Error("DATABASE_URL is not set or could not be parsed");
  console.log(`database: ${target.endpoint}/${target.database}`);
  console.log(`steps: ${selected.join(", ")}`);

  if (!flags.includes("--apply")) {
    console.log("Dry run, nothing written. Add --apply to run.");
    return;
  }
  const protectedTarget = findProtectedTarget(["DIRECT_URL", "DATABASE_URL"]);
  if (protectedTarget && !flags.includes("--allow-protected")) {
    throw new Error(`Refused: ${protectedTarget}. Add --allow-protected to write to it anyway.`);
  }

  const prisma = new PrismaClient();
  try {
    for (const name of selected) {
      console.log(`running ${name}...`);
      await STEPS[name](prisma);
    }
    console.log("Done. A running site shows the changes once its cache expires (up to 5 minutes).");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
