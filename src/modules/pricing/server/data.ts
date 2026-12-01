import { cache } from "react";
import { cookies } from "next/headers";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { CITY_COOKIE } from "@/lib/city";
import { getCities } from "@/lib/catalog";
import { calculateOnRoad } from "../engine";
import { insuranceZoneFor } from "../location-data";
import type { CalcSpec, CalculationInput, CalculationResult, InsuranceData, OfferRecord, PricingRuleRecord, RegistrationType, RuleConditions, VehicleFacts } from "../types";

/** Cache tag busted by every admin change to rules, prices, offers, insurance or RTOs. */
export const PRICING_TAG = "pricing";
export const LOCATION_COOKIE = "gh_loc";

const n = (v: bigint | number | null | undefined) => (v === null || v === undefined ? null : Number(v));

/* ------------------------------------------------------------------ */
/* Dataset (rules + insurance + ex-showroom + offers), JSON-safe       */
/* ------------------------------------------------------------------ */

const loadDataset = unstable_cache(
  async () => {
    const [rules, od, tp, addons, ex, offers, confirmed] = await Promise.all([
      prisma.pricingRule.findMany({ where: { status: "ACTIVE" } }),
      prisma.insuranceOdEstimateRule.findMany(),
      prisma.insuranceTpRate.findMany(),
      prisma.insuranceAddonRate.findMany(),
      prisma.exShowroomPrice.findMany({ orderBy: { effectiveFrom: "desc" } }),
      prisma.vehicleOffer.findMany({ where: { active: true, validTo: { gte: new Date() } } }),
      prisma.onroadPriceSnapshot.aggregate({ where: { status: "DEALER_CONFIRMED" }, _count: true, _max: { calculatedAt: true } }),
    ]);
    const iso = (d: Date | null) => (d ? d.toISOString() : null);
    const stamps = [...rules.map((r) => r.updatedAt), ...ex.map((e) => e.createdAt)].map((d) => d.getTime());
    return {
      version: `${rules.length}.${ex.length}.${offers.length}.${od.length}.${tp.length}.${addons.length}.${confirmed._count}.${confirmed._max.calculatedAt?.getTime() ?? 0}.${stamps.length ? Math.max(...stamps) : 0}`,
      rules: rules.map((r) => ({
        id: r.id,
        component: r.component,
        stateCode: r.stateCode,
        vehicleType: r.vehicleType,
        fuels: r.fuels,
        usage: r.usage,
        conditions: r.conditions as RuleConditions,
        calc: r.calc as CalcSpec,
        label: r.label,
        effectiveFrom: r.effectiveFrom.toISOString(),
        effectiveTo: iso(r.effectiveTo),
        priority: r.priority,
        sourceTitle: r.sourceTitle,
        sourceUrl: r.sourceUrl,
        notificationNo: r.notificationNo,
        isSample: r.isSample,
        status: r.status,
        verifiedAt: iso(r.verifiedAt),
      })),
      odRules: od.map((r) => ({ ...r, effectiveFrom: r.effectiveFrom.toISOString(), effectiveTo: iso(r.effectiveTo) })),
      tpRates: tp.map((r) => ({ ...r, unit: r.unit as "CC" | "KW", premiumPaise: Number(r.premiumPaise), effectiveFrom: r.effectiveFrom.toISOString(), effectiveTo: iso(r.effectiveTo) })),
      addonRates: addons.map((r) => ({ ...r, calc: r.calc as CalcSpec, effectiveFrom: r.effectiveFrom.toISOString(), effectiveTo: iso(r.effectiveTo) })),
      exShowroom: ex.map((e) => ({
        variantId: e.variantId,
        stateCode: e.stateCode,
        cityId: e.cityId,
        pricePaise: Number(e.pricePaise),
        effectiveFrom: e.effectiveFrom.toISOString(),
        effectiveTo: iso(e.effectiveTo),
        source: e.source,
        sourceUrl: e.sourceUrl,
      })),
      offers: offers.map((o) => ({
        id: o.id,
        variantId: o.variantId,
        modelId: o.modelId,
        type: o.type,
        title: o.title,
        amountPaise: n(o.amountPaise),
        pct: o.pct,
        stateCodes: o.stateCodes,
        cityIds: o.cityIds,
        eligibility: o.eligibility as OfferRecord["eligibility"],
        validFrom: o.validFrom.toISOString(),
        validTo: o.validTo.toISOString(),
        stackable: o.stackable,
        source: o.source,
      })),
    };
  },
  ["pricing-dataset-v1"],
  { tags: [PRICING_TAG], revalidate: 3600 }
);

export type PricingDataset = Awaited<ReturnType<typeof loadDataset>>;

/** Dataset with Date objects revived, deduplicated per request. */
export const getPricingDataset = cache(async () => {
  const d = await loadDataset();
  const date = (s: string | null) => (s ? new Date(s) : null);
  return {
    version: d.version,
    rules: d.rules.map((r) => ({ ...r, effectiveFrom: new Date(r.effectiveFrom), effectiveTo: date(r.effectiveTo), verifiedAt: date(r.verifiedAt) })) as PricingRuleRecord[],
    insurance: {
      odRules: d.odRules.map((r) => ({ ...r, effectiveFrom: new Date(r.effectiveFrom), effectiveTo: date(r.effectiveTo) })),
      tpRates: d.tpRates.map((r) => ({ ...r, effectiveFrom: new Date(r.effectiveFrom), effectiveTo: date(r.effectiveTo) })),
      addonRates: d.addonRates.map((r) => ({ ...r, effectiveFrom: new Date(r.effectiveFrom), effectiveTo: date(r.effectiveTo) })),
    } as Omit<InsuranceData, "quote">,
    exShowroom: d.exShowroom.map((e) => ({ ...e, effectiveFrom: new Date(e.effectiveFrom), effectiveTo: date(e.effectiveTo) })),
    offers: d.offers.map((o) => ({ ...o, validFrom: new Date(o.validFrom), validTo: new Date(o.validTo) })),
  };
});
export type RevivedDataset = Awaited<ReturnType<typeof getPricingDataset>>;

/** City-specific price first, then state-specific, then all-India; the newest row in force on `date`. */
export function resolveExShowroom(
  ds: RevivedDataset,
  variantId: string,
  stateCode: string,
  date: Date,
  fallbackRupees: number | null,
  cityId: string | null = null,
) {
  const live = ds.exShowroom.filter(
    (e) =>
      e.variantId === variantId &&
      e.effectiveFrom <= date &&
      (e.effectiveTo === null || date < e.effectiveTo) &&
      ((cityId !== null && e.cityId === cityId) || (e.cityId === null && (e.stateCode === stateCode || e.stateCode === null))),
  );
  const best =
    (cityId !== null ? live.find((e) => e.cityId === cityId) : undefined) ??
    live.find((e) => e.cityId === null && e.stateCode === stateCode) ??
    live.find((e) => e.cityId === null && e.stateCode === null);
  if (best)
    return {
      pricePaise: best.pricePaise,
      source: { title: best.source, url: best.sourceUrl, effectiveFrom: best.effectiveFrom, stateSpecific: best.stateCode !== null || best.cityId !== null },
    };
  if (fallbackRupees === null) return null;
  return { pricePaise: fallbackRupees * 100, source: { title: "Catalogue price", url: null, effectiveFrom: null, stateSpecific: false } };
}

export function offersFor(ds: RevivedDataset, args: { modelId: string; variantId: string; stateCode: string; cityId: string | null }): OfferRecord[] {
  return ds.offers
    .filter(
      (o) =>
        (o.variantId === args.variantId || (o.variantId === null && o.modelId === args.modelId)) &&
        (o.stateCodes.length === 0 || o.stateCodes.includes(args.stateCode)) &&
        (o.cityIds.length === 0 || (args.cityId !== null && o.cityIds.includes(args.cityId)))
    )
    .map((o) => ({ id: o.id, type: o.type, title: o.title, amountPaise: o.amountPaise, pct: o.pct, eligibility: o.eligibility, validFrom: o.validFrom, validTo: o.validTo, stackable: o.stackable, source: o.source }));
}

export const getRtos = unstable_cache(
  async () => prisma.rtoOffice.findMany({ select: { code: true, name: true, stateCode: true, districtId: true, active: true, source: true }, orderBy: { code: "asc" } }),
  ["rto-offices-v1"],
  { tags: [PRICING_TAG], revalidate: 3600 }
);

/* ------------------------------------------------------------------ */
/* Registration location (cookie → state / city / PIN / RTO)           */
/* ------------------------------------------------------------------ */

export type RegistrationLocation = {
  stateCode: string;
  stateName: string;
  city: { id: string; name: string; slug: string } | null;
  pin: string | null;
  rto: { code: string; name: string } | null;
};

export const getRegistrationLocation = cache(async (): Promise<RegistrationLocation> => {
  const store = await cookies();
  const citySlug = store.get(CITY_COOKIE)?.value || "mumbai";
  let loc: { pin?: string; rtoCode?: string } = {};
  try {
    loc = JSON.parse(store.get(LOCATION_COOKIE)?.value || "{}");
  } catch {
    loc = {};
  }
  const cities = await getCities();
  const city = cities.find((c) => c.slug === citySlug) ?? cities.find((c) => c.slug === "mumbai") ?? cities[0];
  const stateCode = city?.stateCode ?? "MH";
  const rtoRow = loc.rtoCode ? (await getRtos()).find((r) => r.code === loc.rtoCode && r.stateCode === stateCode && r.active) : undefined;
  const rto = rtoRow ? { code: rtoRow.code, name: rtoRow.name } : null;
  return {
    stateCode,
    stateName: city?.state ?? "Maharashtra",
    city: city ? { id: city.id, name: city.name, slug: city.slug } : null,
    pin: typeof loc.pin === "string" && /^\d{6}$/.test(loc.pin) ? loc.pin : null,
    rto,
  };
});

/* ------------------------------------------------------------------ */
/* Quotes                                                              */
/* ------------------------------------------------------------------ */

export type QuoteRequest = {
  vehicle: VehicleFacts;
  modelId: string;
  exShowroomFallbackRupees: number | null;
  exShowroomDeltaPaise?: number;
  exShowroomDeltaLabel?: string | null;
  stateCode: string;
  rtoCode: string | null;
  cityId: string | null;
  citySlug?: string | null;
  insuranceZone?: "A" | "B";
  usage?: "PRIVATE" | "COMMERCIAL";
  buyerType?: "INDIVIDUAL" | "COMPANY";
  registrationType?: RegistrationType;
  isFinanced?: boolean;
  insurance?: CalculationInput["insurance"];
  accessories?: CalculationInput["accessories"];
  applyOffers?: boolean;
  offerFlags?: CalculationInput["offerFlags"];
  date?: Date;
  insuranceQuote?: InsuranceData["quote"];
};

export function quoteWithDataset(ds: RevivedDataset, req: QuoteRequest): (CalculationResult & { exShowroomSource: string }) | null {
  const date = req.date ?? new Date();
  const ex = resolveExShowroom(ds, req.vehicle.variantId, req.stateCode, date, req.exShowroomFallbackRupees, req.cityId);
  if (!ex) return null;
  const result = calculateOnRoad({
    vehicle: req.vehicle,
    exShowroomPaise: ex.pricePaise,
    exShowroomDeltaPaise: req.exShowroomDeltaPaise,
    exShowroomDeltaLabel: req.exShowroomDeltaLabel,
    exShowroomSource: ex.source,
    location: {
      stateCode: req.stateCode,
      rtoCode: req.rtoCode,
      cityId: req.cityId,
      insuranceZone: req.insuranceZone ?? insuranceZoneFor({ stateCode: req.stateCode, citySlug: req.citySlug, rtoCode: req.rtoCode }),
    },
    usage: req.usage ?? "PRIVATE",
    buyerType: req.buyerType ?? "INDIVIDUAL",
    registrationType: req.registrationType ?? "STATE",
    isFinanced: req.isFinanced ?? false,
    date,
    insurance: req.insurance ?? { type: "COMPREHENSIVE", addons: [] },
    accessories: req.accessories ?? [],
    offers: offersFor(ds, { modelId: req.modelId, variantId: req.vehicle.variantId, stateCode: req.stateCode, cityId: req.cityId }),
    applyOffers: req.applyOffers ?? false,
    offerFlags: req.offerFlags ?? {},
    rules: ds.rules,
    insuranceData: { ...ds.insurance, quote: req.insuranceQuote ?? null },
  });
  return { ...result, exShowroomSource: ex.source.title };
}
