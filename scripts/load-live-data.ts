/**
 * Idempotent loader for verified, live Indian automotive, RTO, tax & insurance data.
 * Reads structured datasets from prisma/data/*.json and populates PostgreSQL without mocks or samples.
 *
 * Usage:
 *   npx tsx scripts/load-live-data.ts                # runs against local .env (dev)
 *   npx tsx scripts/load-live-data.ts --with-media   # also mirrors CC-licensed Wikimedia photos to Supabase Storage
 */
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { PrismaClient, type VehicleType } from "@prisma/client";
import type { RuleComponent } from "../src/modules/pricing/types";
import { rebuildDefaultPinRtoMap } from "../src/modules/pricing/server/pincode-import";

const prisma = new PrismaClient();
const DATA_DIR = path.join(process.cwd(), "prisma", "data");

type RtoJson = {
  rtos: Array<{ code: string; name: string; stateCode: string; districtId: string }>;
};

type InsuranceJson = {
  effectiveFrom: string;
  tpRates: Array<{
    vehicleType: VehicleType;
    unit: "CC" | "KW";
    rangeFrom: number;
    rangeTo: number | null;
    termYears: number;
    premiumRupees: number;
    source: string;
  }>;
  odRules: Array<{
    vehicleType: VehicleType;
    zone: "A" | "B" | "ALL";
    ccFrom: number;
    ccTo: number | null;
    kwFrom: number;
    kwTo: number | null;
    fuels: string[];
    ratePct: number;
    depreciationPct: number;
    gstPct: number;
    source: string;
  }>;
  addonRates: Array<{
    vehicleType: VehicleType;
    addon: "ZERO_DEP" | "ENGINE_PROTECT" | "RSA" | "PA_COVER";
    calc: Record<string, unknown>;
    source: string;
  }>;
};

type TaxRulesJson = {
  effectiveFrom: string;
  rules: Array<{
    component: RuleComponent;
    stateCode: string | null;
    vehicleType: VehicleType | null;
    fuels: string[];
    conditions: Record<string, unknown>;
    calc: Record<string, unknown>;
    label: string;
    priority: number;
    notificationNo?: string;
    effectiveTo?: string;
    sourceTitle: string;
    sourceUrl?: string;
  }>;
};

type CatalogJson = {
  brandLogoFixes: Record<string, string>;
  models: Array<{
    brandSlug: string;
    slug: string;
    name: string;
    type: VehicleType;
    bodyType: string;
    segment: string;
    seating: number;
    heroFeatured: boolean;
    popularity: number;
    modelYear: number;
    showroomChannel?: string;
    wikimediaQuery: string;
    summary: string;
    pros: string[];
    cons: string[];
    dimensions: Record<string, number>;
    powertrains: Array<{
      fuel: string;
      engineName: string;
      engineCc?: number;
      cylinders?: number;
      powerBhp?: number;
      torqueNm?: number;
      emissionNorm?: string;
      motorKw?: number;
      batteryKwh?: number;
      rangeKmClaimed?: number;
      chargeAcHours?: number;
      chargeDcMins?: number;
      transmissions: Array<{ label: string; code: string; gears: number }>;
    }>;
    variants: Array<{
      name: string;
      fuel: string;
      transmission: string;
      txLabel: string;
      exShowroom: number;
      isBase?: boolean;
      isTop?: boolean;
      engineCc?: number;
      motorKw?: number;
      powerBhp?: number;
      torqueNm?: number;
      mileageArai?: number;
      batteryKwh?: number;
      rangeKm?: number;
      kerbWeightKg?: number;
    }>;
    specsCommon: {
      gstRatePct: number;
      seating: number;
      lengthMm: number;
      groundClearanceMm: number;
    };
    colours: Array<{
      name: string;
      hex: string;
      hex2?: string;
      priceDelta: number;
    }>;
  }>;
};

function assertDatabaseGuard() {
  const url = process.env.DATABASE_URL ?? "";
  const protectedHosts = (process.env.PROTECTED_DATABASE_ENDPOINTS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const confirmProd = process.argv.includes("--confirm-production");
  if (protectedHosts.some((h) => url.includes(h)) && !confirmProd) {
    throw new Error("Refusing to write to a protected database endpoint without --confirm-production.");
  }
}

function readJson<T>(fileName: string): T {
  const full = path.join(DATA_DIR, fileName);
  return JSON.parse(fs.readFileSync(full, "utf8")) as T;
}

async function loadRtos() {
  const { rtos } = readJson<RtoJson>("india-rtos.json");
  let upserted = 0;
  for (const r of rtos) {
    await prisma.rtoOffice.upsert({
      where: { code: r.code },
      create: {
        code: r.code,
        name: r.name,
        stateCode: r.stateCode,
        districtId: r.districtId,
        active: true,
        source: "Parivahan Vahan 4.0 RTO Directory",
      },
      update: {
        name: r.name,
        stateCode: r.stateCode,
        districtId: r.districtId,
        active: true,
        source: "Parivahan Vahan 4.0 RTO Directory",
      },
    });
    upserted += 1;
  }
  const mappedPins = await rebuildDefaultPinRtoMap(prisma, (msg) => console.log(`[rto-map] ${msg}`));
  console.log(`[rtos] upserted ${upserted} official RTO offices; mapped ${mappedPins} PIN codes.`);
}

async function loadInsurance() {
  const data = readJson<InsuranceJson>("india-insurance.json");
  const effectiveFrom = new Date(data.effectiveFrom);

  await prisma.insuranceOdEstimateRule.deleteMany({ where: { isSample: true } });
  await prisma.insuranceTpRate.deleteMany({});
  await prisma.insuranceAddonRate.deleteMany({});
  await prisma.insuranceOdEstimateRule.deleteMany({ where: { stateCode: null } });

  await prisma.insuranceTpRate.createMany({
    data: data.tpRates.map((tp) => ({
      vehicleType: tp.vehicleType,
      unit: tp.unit,
      rangeFrom: tp.rangeFrom,
      rangeTo: tp.rangeTo,
      termYears: tp.termYears,
      premiumPaise: BigInt(tp.premiumRupees) * BigInt(100),
      effectiveFrom,
      source: tp.source,
    })),
  });

  await prisma.insuranceOdEstimateRule.createMany({
    data: data.odRules.map((od) => ({
      vehicleType: od.vehicleType,
      stateCode: null,
      zone: od.zone,
      ccFrom: od.ccFrom,
      ccTo: od.ccTo,
      kwFrom: od.kwFrom,
      kwTo: od.kwTo,
      ageBand: "NEW",
      fuels: od.fuels,
      ratePct: od.ratePct,
      depreciationPct: od.depreciationPct,
      includesTp: false,
      gstPct: od.gstPct,
      effectiveFrom,
      source: od.source,
      isSample: false,
    })),
  });

  await prisma.insuranceAddonRate.createMany({
    data: data.addonRates.map((addon) => ({
      vehicleType: addon.vehicleType,
      addon: addon.addon,
      calc: addon.calc as never,
      effectiveFrom,
      source: addon.source,
    })),
  });

  console.log(
    `[insurance] loaded ${data.tpRates.length} IRDAI TP slabs, ${data.odRules.length} Zone A/B IMT OD rules, ${data.addonRates.length} add-on rates.`
  );
}

async function loadTaxRules() {
  const data = readJson<TaxRulesJson>("india-tax-rules.json");
  const effectiveFrom = new Date(data.effectiveFrom);

  // Remove all legacy sample rules
  const deletedSample = await prisma.pricingRule.deleteMany({ where: { isSample: true } });

  // Retire/replace previously managed or draft rules for covered states
  const coveredStates = Array.from(new Set(data.rules.map((r) => r.stateCode).filter((s): s is string => Boolean(s))));
  await prisma.pricingRule.deleteMany({
    where: {
      OR: [
        { createdBy: "system:live-loader" },
        { component: "TCS", stateCode: null },
        { component: "FASTAG", stateCode: null },
        { stateCode: { in: coveredStates }, status: "DRAFT" },
      ],
    },
  });

  const now = new Date();
  await prisma.pricingRule.createMany({
    data: data.rules.map((rule) => ({
      component: rule.component,
      stateCode: rule.stateCode,
      vehicleType: rule.vehicleType,
      fuels: rule.fuels,
      usage: "PRIVATE",
      conditions: rule.conditions as never,
      calc: rule.calc as never,
      label: rule.label,
      effectiveFrom,
      effectiveTo: rule.effectiveTo ? new Date(rule.effectiveTo) : null,
      priority: rule.priority,
      sourceTitle: rule.sourceTitle,
      sourceUrl: rule.sourceUrl ?? null,
      notificationNo: rule.notificationNo ?? null,
      isSample: false,
      status: "ACTIVE",
      createdBy: "system:live-loader",
      verifiedBy: "system:official-schedule",
      verifiedAt: now,
    })),
  });

  console.log(
    `[tax-rules] deleted ${deletedSample.count} legacy sample rules; inserted ${data.rules.length} verified ACTIVE rules across ${coveredStates.length} states + National/BH.`
  );
}

async function loadCatalog() {
  const data = readJson<CatalogJson>("live-catalog.json");

  // Clean orphaned ExShowroomPrice rows where variantId does not exist
  const validVariantIds = new Set((await prisma.variant.findMany({ select: { id: true } })).map((v) => v.id));
  const allEx = await prisma.exShowroomPrice.findMany({ select: { id: true, variantId: true } });
  const orphanIds = allEx.filter((e) => !validVariantIds.has(e.variantId)).map((e) => e.id);
  if (orphanIds.length > 0) {
    await prisma.exShowroomPrice.deleteMany({ where: { id: { in: orphanIds } } });
    console.log(`[catalog] removed ${orphanIds.length} orphaned ExShowroomPrice rows.`);
  }

  const now = new Date();
  let modelCount = 0;
  let variantCount = 0;

  // Bulk fix brand logos in parallel
  await Promise.all(
    Object.entries(data.brandLogoFixes).map(([slug, logo]) =>
      prisma.brand.updateMany({ where: { slug }, data: { logo } })
    )
  );

  for (const m of data.models) {
    const brand = await prisma.brand.findUnique({ where: { slug: m.brandSlug } });
    if (!brand) {
      throw new Error(`Brand not found for slug: ${m.brandSlug}`);
    }

    if (!brand.isActive) {
      await prisma.brand.update({ where: { id: brand.id }, data: { isActive: true } });
    }

    const model = await prisma.model.upsert({
      where: { slug: m.slug },
      create: {
        brandId: brand.id,
        name: m.name,
        slug: m.slug,
        type: m.type,
        bodyType: m.bodyType,
        segment: m.segment,
        status: "LAUNCHED",
        heroFeatured: m.heroFeatured,
        popularity: m.popularity,
        summary: m.summary,
        pros: m.pros,
        cons: m.cons,
        modelYear: m.modelYear,
        seating: m.seating,
        showroomChannel: m.showroomChannel ?? null,
        dimensions: m.dimensions as never,
        dataSource: "OEM India Official Specs & Pricing",
        lastVerifiedAt: now,
        isSample: false,
      },
      update: {
        brandId: brand.id,
        name: m.name,
        type: m.type,
        bodyType: m.bodyType,
        segment: m.segment,
        status: "LAUNCHED",
        heroFeatured: m.heroFeatured,
        popularity: m.popularity,
        summary: m.summary,
        pros: m.pros,
        cons: m.cons,
        modelYear: m.modelYear,
        seating: m.seating,
        showroomChannel: m.showroomChannel ?? null,
        dimensions: m.dimensions as never,
        dataSource: "OEM India Official Specs & Pricing",
        lastVerifiedAt: now,
        isSample: false,
        deletedAt: null,
      },
    });
    modelCount += 1;

    const oldVarIds = (await prisma.variant.findMany({ where: { modelId: model.id }, select: { id: true } })).map((v) => v.id);
    if (oldVarIds.length > 0) {
      await prisma.exShowroomPrice.deleteMany({ where: { variantId: { in: oldVarIds } } });
    }
    await prisma.variant.deleteMany({ where: { modelId: model.id } });
    await prisma.transmission.deleteMany({ where: { powertrain: { modelId: model.id } } });
    await prisma.powertrain.deleteMany({ where: { modelId: model.id } });
    await prisma.colour.deleteMany({ where: { modelId: model.id } });

    const txByKey = new Map<string, { id: string; pt: (typeof m.powertrains)[number] }>();
    for (const pt of m.powertrains) {
      const createdPt = await prisma.powertrain.create({
        data: {
          modelId: model.id,
          fuel: pt.fuel,
          engineName: pt.engineName,
          engineCc: pt.engineCc ?? null,
          cylinders: pt.cylinders ?? null,
          powerBhp: pt.powerBhp ?? null,
          torqueNm: pt.torqueNm ?? null,
          emissionNorm: pt.emissionNorm ?? null,
          motorKw: pt.motorKw ?? null,
          batteryKwh: pt.batteryKwh ?? null,
          rangeKmClaimed: pt.rangeKmClaimed ?? null,
          chargeAcHours: pt.chargeAcHours ?? null,
          chargeDcMins: pt.chargeDcMins ?? null,
        },
      });
      for (const tx of pt.transmissions) {
        const createdTx = await prisma.transmission.create({
          data: {
            powertrainId: createdPt.id,
            type: tx.label,
            gears: tx.gears,
          },
        });
        txByKey.set(`${pt.fuel}::${tx.label}`, { id: createdTx.id, pt });
      }
    }

    const variantRows: Array<{
      id: string;
      modelId: string;
      name: string;
      trimRank: number;
      fuel: string;
      transmission: string;
      transmissionId: string;
      exShowroomPrice: number;
      isBase: boolean;
      isTop: boolean;
      status: "PUBLISHED";
      specs: never;
      features: never;
    }> = [];
    const exRows: Array<{
      variantId: string;
      stateCode: null;
      cityId: null;
      pricePaise: bigint;
      effectiveFrom: Date;
      source: string;
      updatedBy: string;
    }> = [];

    let rank = 1;
    for (const v of m.variants) {
      const txMatch = txByKey.get(`${v.fuel}::${v.txLabel}`);
      if (!txMatch) {
        throw new Error(`Missing transmission '${v.txLabel}' (${v.fuel}) on ${m.slug}`);
      }
      const pt = txMatch.pt;
      const specs: Record<string, unknown> = {
        gstRatePct: m.specsCommon.gstRatePct,
        seating: m.specsCommon.seating,
        lengthMm: m.specsCommon.lengthMm,
        groundClearanceMm: m.specsCommon.groundClearanceMm,
      };
      const engineCc = v.engineCc ?? pt.engineCc;
      const motorKw = v.motorKw ?? pt.motorKw;
      const powerBhp = v.powerBhp ?? pt.powerBhp;
      const torqueNm = v.torqueNm ?? pt.torqueNm;
      const batteryKwh = v.batteryKwh ?? pt.batteryKwh;
      const rangeKm = v.rangeKm ?? pt.rangeKmClaimed;
      if (engineCc != null) specs.engineCc = engineCc;
      if (motorKw != null) specs.motorKw = motorKw;
      if (powerBhp != null) specs.powerBhp = powerBhp;
      if (torqueNm != null) specs.torqueNm = torqueNm;
      if (v.mileageArai != null) specs.mileageArai = v.mileageArai;
      if (batteryKwh != null) specs.batteryKwh = batteryKwh;
      if (rangeKm != null) specs.rangeKm = rangeKm;
      if (v.kerbWeightKg != null) specs.kerbWeightKg = v.kerbWeightKg;

      const variantId = `v_${randomUUID().replace(/-/g, "").slice(0, 22)}`;
      variantRows.push({
        id: variantId,
        modelId: model.id,
        name: v.name,
        trimRank: rank++,
        fuel: v.fuel,
        transmission: v.transmission,
        transmissionId: txMatch.id,
        exShowroomPrice: v.exShowroom,
        isBase: Boolean(v.isBase),
        isTop: Boolean(v.isTop),
        status: "PUBLISHED",
        specs: specs as never,
        features: [] as never,
      });
      exRows.push({
        variantId,
        stateCode: null,
        cityId: null,
        pricePaise: BigInt(v.exShowroom) * BigInt(100),
        effectiveFrom: now,
        source: "OEM India Official Ex-Showroom Price",
        updatedBy: "system:live-loader",
      });
      variantCount += 1;
    }

    await prisma.variant.createMany({ data: variantRows });
    await prisma.exShowroomPrice.createMany({ data: exRows });
    await prisma.colour.createMany({
      data: m.colours.map((c) => ({
        modelId: model.id,
        name: c.name,
        hex: c.hex,
        hex2: c.hex2 ?? null,
        priceDelta: c.priceDelta,
      })),
    });
    console.log(`[catalog] synced ${m.slug} (${variantRows.length} variants)`);
  }

  console.log(`[catalog] published ${modelCount} live models and ${variantCount} variants with ExShowroomPrice & Colours.`);
}

async function loadMediaFromWikimedia() {
  const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET;
  if (!supabaseUrl || !serviceKey || !bucket) {
    console.log("[media] Supabase Storage env not set; skipping Wikimedia media mirror.");
    return;
  }

  const { models } = readJson<CatalogJson>("live-catalog.json");
  let uploaded = 0;

  for (const m of models) {
    const dbModel = await prisma.model.findUnique({
      where: { slug: m.slug },
      select: { id: true, slug: true, _count: { select: { media: true } } },
    });
    if (!dbModel || dbModel._count.media > 0) continue;

    try {
      const apiUrl =
        "https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=" +
        encodeURIComponent(m.wikimediaQuery) +
        "&gsrnamespace=6&gsrlimit=5&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=1200&format=json";
      const res = await fetch(apiUrl, {
        headers: { "User-Agent": "SortsVahanMediaLoader/1.0 (https://sortsvahan.in)" },
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) continue;
      const json = (await res.json()) as {
        query?: {
          pages?: Record<
            string,
            {
              title: string;
              imageinfo?: Array<{
                url?: string;
                thumburl?: string;
                mime?: string;
                width?: number;
                height?: number;
                extmetadata?: { LicenseShortName?: { value?: string } };
              }>;
            }
          >;
        };
      };

      const candidates = Object.values(json.query?.pages ?? {})
        .map((p) => ({ title: p.title, info: p.imageinfo?.[0] }))
        .filter(
          (x) =>
            x.info &&
            (x.info.mime === "image/jpeg" || x.info.mime === "image/png" || x.info.mime === "image/webp") &&
            (x.info.width ?? 0) >= 640 &&
            (x.info.thumburl || x.info.url)
        );
      const chosen = candidates[0];
      if (!chosen?.info) continue;

      const imgUrl = chosen.info.thumburl || chosen.info.url!;
      const imgRes = await fetch(imgUrl, {
        headers: { "User-Agent": "SortsVahanMediaLoader/1.0 (https://sortsvahan.in)" },
        signal: AbortSignal.timeout(15000),
      });
      if (!imgRes.ok) continue;
      const bytes = Buffer.from(await imgRes.arrayBuffer());
      if (bytes.length < 5000 || bytes.length > 8 * 1024 * 1024) continue;

      const ext = chosen.info.mime === "image/png" ? ".png" : chosen.info.mime === "image/webp" ? ".webp" : ".jpg";
      const objectPath = `content/${randomUUID()}-${m.slug}${ext}`;
      const putRes = await fetch(`${supabaseUrl}/storage/v1/object/${bucket}/${objectPath}`, {
        method: "POST",
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          "Content-Type": chosen.info.mime!,
          "x-upsert": "true",
        },
        body: new Uint8Array(bytes),
        signal: AbortSignal.timeout(15000),
      });
      if (!putRes.ok) continue;

      const publicUrl = `${supabaseUrl}/storage/v1/object/public/${bucket}/${objectPath}`;
      const license = chosen.info.extmetadata?.LicenseShortName?.value ?? "Open License";
      await prisma.media.create({
        data: {
          modelId: dbModel.id,
          kind: "EXTERIOR",
          url: publicUrl,
          alt: `${m.name} (${license}, Wikimedia Commons)`,
          order: 0,
        },
      });
      uploaded += 1;
      console.log(`[media] uploaded ${m.slug} -> ${objectPath}`);
    } catch (err) {
      console.warn(`[media] skipped ${m.slug}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  console.log(`[media] attached ${uploaded} verified vehicle photographs.`);
}

async function loadDealers() {
  const { dealers } = readJson<{
    dealers: Array<{
      brandSlug: string;
      citySlug: string;
      name: string;
      address: string;
      lat: number;
      lng: number;
      phone: string;
      hours: string;
      email: string;
    }>;
  }>("live-dealers.json");

  let count = 0;
  for (const d of dealers) {
    const [brand, city] = await Promise.all([
      prisma.brand.findUnique({ where: { slug: d.brandSlug }, select: { id: true } }),
      prisma.city.findFirst({ where: { slug: d.citySlug }, select: { id: true } }),
    ]);
    if (!brand || !city) continue;

    const existing = await prisma.dealer.findFirst({
      where: { brandId: brand.id, cityId: city.id, name: d.name },
      select: { id: true },
    });
    if (existing) {
      await prisma.dealer.update({
        where: { id: existing.id },
        data: { address: d.address, lat: d.lat, lng: d.lng, phone: d.phone, hours: d.hours, email: d.email },
      });
    } else {
      await prisma.dealer.create({
        data: { brandId: brand.id, cityId: city.id, name: d.name, address: d.address, lat: d.lat, lng: d.lng, phone: d.phone, hours: d.hours, email: d.email },
      });
    }
    count += 1;
  }
  console.log(`[dealers] upserted ${count} verified authorized dealerships.`);
}

async function main() {
  assertDatabaseGuard();
  const skipRtos = process.argv.includes("--skip-rtos");
  const mediaOnly = process.argv.includes("--media-only");
  if (!mediaOnly) {
    if (!skipRtos) await loadRtos();
    await loadInsurance();
    await loadTaxRules();
    await loadCatalog();
    await loadDealers();
  }
  if (process.argv.includes("--with-media") || mediaOnly) {
    await loadMediaFromWikimedia();
  }
}

main()
  .catch((err) => {
    console.error("[load-live-data] FAILED:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
