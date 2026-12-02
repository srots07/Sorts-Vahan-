import { PrismaClient } from "@prisma/client";
import { calculateOnRoad } from "../src/modules/pricing/engine";
import { insuranceZoneFor } from "../src/modules/pricing/location-data";
import type { PricingRuleRecord } from "../src/modules/pricing/types";

const prisma = new PrismaClient();

async function main() {
  const validIds = new Set((await prisma.variant.findMany({ select: { id: true } })).map((v) => v.id));
  const orphanIds = (await prisma.exShowroomPrice.findMany({ select: { id: true, variantId: true } }))
    .filter((e) => !validIds.has(e.variantId))
    .map((e) => e.id);
  if (orphanIds.length > 0) {
    await prisma.exShowroomPrice.deleteMany({ where: { id: { in: orphanIds } } });
    console.log(`Cleaned ${orphanIds.length} orphaned ExShowroomPrice rows.`);
  }

  const [
    brandsActive,
    modelsLive,
    variantsPublished,
    exShowroom,
    colours,
    media,
    rtos,
    pinMaps,
    activeRules,
    sampleRules,
    tpRates,
    odRules,
    sampleOdRules,
    addonRates,
  ] = await Promise.all([
    prisma.brand.count({ where: { isActive: true } }),
    prisma.model.count({ where: { status: { in: ["LAUNCHED", "UPCOMING"] }, deletedAt: null } }),
    prisma.variant.count({ where: { status: "PUBLISHED" } }),
    prisma.exShowroomPrice.count(),
    prisma.colour.count(),
    prisma.media.count(),
    prisma.rtoOffice.count({ where: { active: true } }),
    prisma.pinRtoMap.count(),
    prisma.pricingRule.count({ where: { status: "ACTIVE", isSample: false } }),
    prisma.pricingRule.count({ where: { isSample: true } }),
    prisma.insuranceTpRate.count(),
    prisma.insuranceOdEstimateRule.count({ where: { isSample: false } }),
    prisma.insuranceOdEstimateRule.count({ where: { isSample: true } }),
    prisma.insuranceAddonRate.count(),
  ]);

  console.log("=== LIVE DB COUNTS ===");
  console.log(
    JSON.stringify(
      {
        brandsActive,
        modelsLive,
        variantsPublished,
        exShowroom,
        colours,
        media,
        rtos,
        pinMaps,
        activeRules,
        sampleRules,
        tpRates,
        odRules,
        sampleOdRules,
        addonRates,
      },
      null,
      2
    )
  );

  const [rawRules, rawOd, rawTp, rawAddons] = await Promise.all([
    prisma.pricingRule.findMany({ where: { status: "ACTIVE" } }),
    prisma.insuranceOdEstimateRule.findMany(),
    prisma.insuranceTpRate.findMany(),
    prisma.insuranceAddonRate.findMany(),
  ]);

  const rules: PricingRuleRecord[] = rawRules.map((r) => ({
    id: r.id,
    component: r.component as PricingRuleRecord["component"],
    stateCode: r.stateCode,
    vehicleType: r.vehicleType as PricingRuleRecord["vehicleType"],
    fuels: r.fuels,
    usage: r.usage as PricingRuleRecord["usage"],
    conditions: r.conditions as PricingRuleRecord["conditions"],
    calc: r.calc as PricingRuleRecord["calc"],
    label: r.label,
    effectiveFrom: r.effectiveFrom,
    effectiveTo: r.effectiveTo,
    priority: r.priority,
    sourceTitle: r.sourceTitle,
    sourceUrl: r.sourceUrl,
    notificationNo: r.notificationNo,
    isSample: r.isSample,
    status: r.status,
    verifiedAt: r.verifiedAt,
  }));

  const insuranceData = {
    quote: null,
    odRules: rawOd,
    tpRates: rawTp.map((t) => ({ ...t, unit: t.unit as "CC" | "KW", premiumPaise: Number(t.premiumPaise) })),
    addonRates: rawAddons.map((a) => ({ ...a, calc: a.calc as never })),
  };

  const sampleCases = [
    { model: "swift", variantMatch: "VXi Petrol MT", state: "MH", rto: "MH01", reg: "STATE" as const },
    { model: "nexon-ev", variantMatch: "Creative 45 LR", state: "KA", rto: "KA01", reg: "STATE" as const },
    { model: "nexon-ev", variantMatch: "Creative 45 LR", state: "MH", rto: "MH12", reg: "STATE" as const },
    { model: "creta", variantMatch: "SX 1.5L MPi Petrol MT", state: "DL", rto: "DL01", reg: "STATE" as const },
    { model: "creta", variantMatch: "SX 1.5L MPi Petrol MT", state: "DL", rto: "DL01", reg: "BH" as const },
    { model: "classic-350", variantMatch: "Halcyon", state: "TN", rto: "TN01", reg: "STATE" as const },
    { model: "iqube", variantMatch: "2.3 kWh Base", state: "KA", rto: "KA01", reg: "STATE" as const },
    { model: "splendor-plus", variantMatch: "i3S Alloy", state: "TG", rto: "TG09", reg: "STATE" as const },
    { model: "ace-gold", variantMatch: "Petrol CX", state: "AP", rto: "AP09", reg: "STATE" as const },
    { model: "bolero-pik-up", variantMatch: "ExtraLong CBC", state: "KA", rto: "KA01", reg: "STATE" as const },
  ];

  const now = new Date();
  console.log("\n=== LIVE ON-ROAD QUOTES FROM POSTGRES ===");
  for (const c of sampleCases) {
    const v = await prisma.variant.findFirst({
      where: { model: { slug: c.model }, name: { contains: c.variantMatch } },
      select: {
        id: true,
        name: true,
        fuel: true,
        transmission: true,
        exShowroomPrice: true,
        specs: true,
        model: { select: { name: true, type: true } },
      },
    });
    if (!v) {
      console.log(`MISSING VARIANT: ${c.model} / ${c.variantMatch}`);
      continue;
    }
    const specs = (v.specs ?? {}) as Record<string, unknown>;
    const r = calculateOnRoad({
      vehicle: {
        variantId: v.id,
        type: v.model.type,
        fuel: v.fuel,
        transmission: v.transmission,
        cc: typeof specs.engineCc === "number" ? specs.engineCc : undefined,
        kw: typeof specs.motorKw === "number" ? specs.motorKw : undefined,
        seating: typeof specs.seating === "number" ? specs.seating : undefined,
        weightKg: typeof specs.kerbWeightKg === "number" ? specs.kerbWeightKg : undefined,
        lengthMm: typeof specs.lengthMm === "number" ? specs.lengthMm : undefined,
        gstRatePct: typeof specs.gstRatePct === "number" ? specs.gstRatePct : undefined,
      },
      exShowroomPaise: v.exShowroomPrice * 100,
      exShowroomSource: { title: "OEM India", url: null, effectiveFrom: now, stateSpecific: false },
      location: { stateCode: c.state, rtoCode: c.rto, insuranceZone: insuranceZoneFor({ stateCode: c.state, rtoCode: c.rto }) },
      usage: "PRIVATE",
      buyerType: "INDIVIDUAL",
      registrationType: c.reg,
      isFinanced: false,
      date: now,
      insurance: { type: "COMPREHENSIVE", addons: ["PA_COVER"] },
      accessories: [],
      offers: [],
      applyOffers: false,
      offerFlags: {},
      rules,
      insuranceData,
    });
    const roadTax = r.lines.find((l) => l.component === "ROAD_TAX")?.amountPaise ?? 0;
    const cess = r.lines.find((l) => l.component === "CESS")?.amountPaise ?? 0;
    const ins = r.lines.find((l) => l.component === "INSURANCE")?.amountPaise ?? 0;
    const tcs = r.lines.find((l) => l.component === "TCS")?.amountPaise ?? 0;
    const ex = r.lines.find((l) => l.component === "EX_SHOWROOM")?.amountPaise ?? 0;
    console.log(
      `${v.model.name} (${v.name}) @ ${c.rto} [${c.reg}]: status=${r.status}, sample=${r.usesSampleData}, ex=₹${Math.round(ex / 100)}, rtoTax=₹${Math.round(roadTax / 100)}, cess=₹${Math.round(cess / 100)}, ins=₹${Math.round(ins / 100)}, tcs=₹${Math.round(tcs / 100)}, onRoad=₹${r.totalPaise != null ? Math.round(r.totalPaise / 100) : "null"}`
    );
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
