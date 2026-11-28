/**
 * Seeds the location-based pricing engine from existing data. Safe to re-run.
 *
 *   npx tsx --env-file=.env scripts/import-pincodes.ts      (first: states, districts, PINs, cities)
 *   npx tsx --env-file=.env prisma/seed-pricing.ts
 *
 * - Legacy OnRoadRule rows (sample, unverified) → ACTIVE pricing rules flagged isSample, so prices
 *   keep working with an "Estimate · sample rates" badge until admins enter verified rules.
 * - TCS: national rule from the spec (1% of ex-showroom above ₹10,00,000; adjustable against income tax).
 * - Ex-showroom: all-India rows from the catalogue variant prices.
 * - RTOs: demo codes for the app's cities, marked "Demo seed — verify".
 */
import { PrismaClient } from "@prisma/client";
import { DEMO_RTOS, STATES, slugify, stateCodeByName } from "../src/modules/pricing/location-data";
import { rebuildDefaultPinRtoMap } from "../src/modules/pricing/server/pincode-import";

const prisma = new PrismaClient();
const SAMPLE_SOURCE = "Sample data — not verified (migrated from legacy OnRoadRule)";
const EPOCH = new Date("2020-01-01T00:00:00Z");

async function main() {
  for (const s of STATES) await prisma.state.upsert({ where: { code: s.code }, create: { code: s.code, name: s.name }, update: {} });

  // RTOs
  for (const r of DEMO_RTOS) {
    const district = await prisma.district.findUnique({ where: { stateCode_slug: { stateCode: r.stateCode, slug: slugify(r.district) } } });
    await prisma.rtoOffice.upsert({
      where: { code: r.code },
      create: { code: r.code, name: r.name, stateCode: r.stateCode, districtId: district?.id ?? null, source: "Demo seed — verify" },
      update: { districtId: district?.id ?? null },
    });
  }
  await rebuildDefaultPinRtoMap(prisma);

  // Legacy sample rules → pricing rules + insurance estimate rules
  const already = await prisma.pricingRule.count({ where: { sourceTitle: SAMPLE_SOURCE } });
  if (already === 0) {
    const legacy = await prisma.onRoadRule.findMany();
    for (const l of legacy) {
      const stateCode = stateCodeByName(l.state);
      if (!stateCode) {
        console.warn(`skipping legacy rule for unknown state ${l.state}`);
        continue;
      }
      const isEv = l.fuel.toUpperCase() === "ELECTRIC";
      const common = {
        stateCode,
        vehicleType: l.type,
        fuels: isEv ? ["Electric"] : [],
        usage: "PRIVATE" as const,
        conditions: { price_min: l.priceFrom, price_max: l.priceTo },
        effectiveFrom: EPOCH,
        priority: isEv ? 20 : 10,
        sourceTitle: SAMPLE_SOURCE,
        isSample: true,
        status: "ACTIVE" as const,
        createdBy: "seed",
      };
      await prisma.pricingRule.create({
        data: { ...common, component: "ROAD_TAX", calc: l.rtoPct === 0 ? { type: "exempt" } : { type: "percent", base: "EX_SHOWROOM", rate: l.rtoPct / 100 } },
      });
      await prisma.pricingRule.create({
        data: { ...common, component: "REGISTRATION", label: "Registration & other fees", calc: { type: "fixed", amount: l.fixedFees } },
      });
      await prisma.insuranceOdEstimateRule.create({
        data: {
          vehicleType: l.type,
          stateCode,
          fuels: isEv ? ["Electric"] : [],
          ratePct: l.insurancePct,
          depreciationPct: 0,
          includesTp: true, // legacy % was a combined premium
          gstPct: 0,
          effectiveFrom: EPOCH,
          source: SAMPLE_SOURCE,
          isSample: true,
        },
      });
    }
    console.log(`migrated ${legacy.length} legacy rules`);
  }

  // TCS (national)
  const tcsTitle = "Income-tax Act, 1961 — s.206C(1F): TCS 1% on motor vehicles above ₹10 lakh";
  if (!(await prisma.pricingRule.findFirst({ where: { component: "TCS", sourceTitle: tcsTitle } }))) {
    await prisma.pricingRule.create({
      data: {
        component: "TCS",
        stateCode: null,
        vehicleType: null,
        fuels: [],
        usage: "PRIVATE",
        conditions: { price_gt: 1_000_000 },
        calc: { type: "percent", base: "EX_SHOWROOM", rate: 0.01 },
        label: "TCS (1%, adjustable against income tax)",
        effectiveFrom: EPOCH,
        priority: 0,
        sourceTitle: tcsTitle,
        status: "ACTIVE",
        createdBy: "seed",
      },
    });
  }

  // All-India ex-showroom rows from the catalogue
  const variants = await prisma.variant.findMany({ select: { id: true, exShowroomPrice: true } });
  const have = new Set((await prisma.exShowroomPrice.findMany({ where: { stateCode: null }, select: { variantId: true } })).map((x) => x.variantId));
  const rows = variants
    .filter((v) => !have.has(v.id))
    .map((v) => ({ variantId: v.id, stateCode: null, pricePaise: BigInt(v.exShowroomPrice) * BigInt(100), effectiveFrom: EPOCH, source: "Catalogue price (seed data)" }));
  if (rows.length) await prisma.exShowroomPrice.createMany({ data: rows });
  console.log(`ex-showroom rows added: ${rows.length}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
