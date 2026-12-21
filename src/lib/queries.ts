import { cache } from "react";
import { getSelectedCitySlug } from "./city";
import type { OnRoadBreakup } from "./onroad";
import { kwFromBhp } from "@/modules/pricing/specs";
import { getActiveAds, getCities, type CachedAd, type CatalogModel } from "./catalog";
import { getDemoAd } from "./demo-ads";
import { getPricingDataset, getRegistrationLocation, quoteWithDataset, resolveExShowroom } from "@/modules/pricing/server/data";
import { STATES } from "@/modules/pricing/location-data";
import type { AdPlacement, VehicleType } from "@prisma/client";
import type { VehicleCardProps } from "@/components/VehicleCard";

/** Deduplicated per request: layout and page both call this. */
export const getCitiesAndCurrent = cache(async () => {
  const [cities, selectedSlug] = await Promise.all([getCities(), getSelectedCitySlug()]);
  const currentCity = cities.find((c) => c.slug === selectedSlug) ?? cities[0];
  return { cities, currentCity };
});

/**
 * Pricing context for the request: the cached rule dataset + the visitor's registration location.
 * (Name kept for existing callers; it no longer returns the legacy flat rules.)
 */
export const getOnRoadRules = cache(async () => {
  const [ds, loc] = await Promise.all([getPricingDataset(), getRegistrationLocation()]);
  return { ds, loc };
});
export type PricingCtx = Awaited<ReturnType<typeof getOnRoadRules>>;

export type VariantForPricing = {
  id: string;
  exShowroomPrice: number;
  fuel: string;
  specs?: Record<string, unknown> | null;
};
export type VehicleExtras = {
  modelId: string;
  cc?: number | null;
  kw?: number | null;
  seating?: number | null;
  weightKg?: number | null;
  gvwKg?: number | null;
  lengthMm?: number | null;
  bodyType?: string | null;
  gstRatePct?: number | null;
  cityId?: string | null;
  citySlug?: string | null;
};

const stateName = (code: string) => STATES.find((s) => s.code === code)?.name ?? code;

/** One variant through the rule engine → the breakup shape used across the UI (rupees). */
export function quoteBreakup(ctx: PricingCtx, v: VariantForPricing, type: VehicleType, stateCode: string, extras: VehicleExtras): OnRoadBreakup {
  const vSpecs = (v.specs ?? {}) as Record<string, unknown>;
  const cc = (Number(vSpecs.engineCc) || null) ?? extras.cc ?? null;
  const kw = (Number(vSpecs.motorKw) || null) ?? extras.kw ?? kwFromBhp(vSpecs, v.fuel);
  const seating = (Number(vSpecs.seating) || null) ?? extras.seating ?? null;
  const weightKg = (Number(vSpecs.kerbWeightKg) || null) ?? extras.weightKg ?? null;
  const gvwKg = (Number(vSpecs.gvwKg) || null) ?? extras.gvwKg ?? null;
  const lengthMm = (Number(vSpecs.lengthMm) || null) ?? extras.lengthMm ?? null;
  const gstRatePct = (Number(vSpecs.gstRatePct) || null) ?? extras.gstRatePct ?? null;

  const r = quoteWithDataset(ctx.ds, {
    vehicle: { variantId: v.id, type, fuel: v.fuel, cc, kw, seating, weightKg, gvwKg, lengthMm, bodyType: extras.bodyType ?? null, gstRatePct },
    modelId: extras.modelId,
    exShowroomFallbackRupees: v.exShowroomPrice,
    stateCode,
    rtoCode: stateCode === ctx.loc.stateCode ? ctx.loc.rto?.code ?? null : null,
    cityId: extras.cityId ?? (stateCode === ctx.loc.stateCode ? ctx.loc.city?.id ?? null : null),
    citySlug: extras.citySlug ?? (stateCode === ctx.loc.stateCode ? ctx.loc.city?.slug ?? null : null),
  });
  if (!r) {
    return {
      exShowroom: v.exShowroomPrice,
      rto: 0,
      insurance: 0,
      tcs: 0,
      otherFees: 0,
      onRoadTotal: null,
      rtoPct: 0,
      insurancePct: 0,
      status: "INCOMPLETE",
      missing: ["EX_SHOWROOM"],
      sample: false,
    };
  }
  const sum = (...cs: string[]) => r.lines.filter((l) => cs.includes(l.component)).reduce((a, l) => a + l.amountPaise, 0) / 100;
  const exShowroom = sum("EX_SHOWROOM");
  const rto = sum("ROAD_TAX", "CESS", "GREEN_TAX");
  const insurance = sum("INSURANCE");
  const roadTax = r.lines.find((l) => l.component === "ROAD_TAX");
  return {
    exShowroom,
    rto,
    insurance,
    tcs: r.tcsPaise / 100,
    otherFees: sum("REGISTRATION", "RC_CARD", "HSRP", "HYPOTHECATION", "FASTAG", "OTHER"),
    onRoadTotal: r.totalPaise === null ? null : Math.round(r.totalPaise / 100),
    rtoPct: roadTax?.rate != null ? +(roadTax.rate * 100).toFixed(2) : exShowroom ? +((rto / exShowroom) * 100).toFixed(2) : 0,
    insurancePct: exShowroom ? +((insurance / exShowroom) * 100).toFixed(2) : 0,
    status: r.status,
    missing: r.missing,
    sample: r.usesSampleData,
  };
}

export type PriceRange = {
  exMin: number;
  exMax: number;
  /** null when the on-road price is not available for this state. */
  onRoadMin: number | null;
  onRoadMax: number | null;
  baseBreakup: OnRoadBreakup;
  complete: boolean;
  sample: boolean;
  note: string | null;
};

export function computeModelPriceRange(
  variants: VariantForPricing[],
  type: VehicleType,
  stateCode: string,
  ctx: PricingCtx,
  extras: VehicleExtras
): PriceRange | null {
  const now = new Date();
  const priceOf = (v: VariantForPricing) =>
    ctx.ds?.exShowroom
      ? resolveExShowroom(ctx.ds, v.id, stateCode, now, v.exShowroomPrice, extras.cityId ?? null)?.pricePaise ?? v.exShowroomPrice * 100
      : v.exShowroomPrice * 100;
  // A ₹0 price means "not known yet": leave such variants out instead of quoting an on-road price built on ₹0.
  variants = variants.filter((v) => priceOf(v) > 0);
  if (variants.length === 0) return null;
  let minV = variants[0];
  let maxV = variants[0];
  let minEx = priceOf(minV);
  let maxEx = minEx;
  for (let i = 1; i < variants.length; i++) {
    const v = variants[i];
    const ex = priceOf(v);
    if (ex < minEx) {
      minV = v;
      minEx = ex;
    }
    if (ex > maxEx) {
      maxV = v;
      maxEx = ex;
    }
  }
  const lo = quoteBreakup(ctx, minV, type, stateCode, extras);
  const hi = minV === maxV ? lo : quoteBreakup(ctx, maxV, type, stateCode, extras);
  const complete = lo.onRoadTotal !== null && hi.onRoadTotal !== null;
  return {
    exMin: lo.exShowroom,
    exMax: hi.exShowroom,
    onRoadMin: complete ? lo.onRoadTotal : null,
    onRoadMax: complete ? hi.onRoadTotal : null,
    baseBreakup: lo,
    complete,
    sample: !!(lo.sample || hi.sample),
    note: complete ? null : `On-road price for ${stateName(stateCode)} not available yet`,
  };
}

/**
 * Positions switched off so that no page shows more than two large ads (one in the page, plus the footer)
 * and none sits above the page title. Remove a name here to bring that position back.
 * The home page top and bottom banners are left out in app/page.tsx.
 */
const PLACEMENTS_OFF = new Set<AdPlacement>(["HEADER_BANNER", "LISTING_TOP", "LISTING_BOTTOM", "SEARCH_TOP", "MODEL_TOP", "MODEL_MID", "MODEL_BOTTOM"]);

export async function getTargetedAd(
  placement: AdPlacement,
  context: { type?: "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS"; citySlug?: string; brandId?: string }
): Promise<CachedAd | null> {
  if (PLACEMENTS_OFF.has(placement)) return null;
  const now = Date.now();
  const ads = await getActiveAds();

  for (const ad of ads) {
    if (ad.placement !== placement || ad.startAtMs > now || ad.endAtMs < now) continue;
    // Seeded placeholder campaigns ("… Sample") must not reach the live site either.
    if (process.env.NODE_ENV === "production" && /\bsample$/i.test(ad.advertiser)) continue;
    const t = ad.targeting;
    if (t.type && context.type && t.type !== context.type) continue;
    if (t.citySlugs && t.citySlugs.length > 0 && context.citySlug && !t.citySlugs.includes(context.citySlug)) {
      continue;
    }
    if (t.brandIds && t.brandIds.length > 0 && context.brandId && !t.brandIds.includes(context.brandId)) {
      continue;
    }
    return ad;
  }
  // Sample creatives are a development aid only: on the live site placeholder ads hurt AdSense review
  // and would stop Google ads from filling the empty slot.
  return process.env.NODE_ENV === "production" ? null : getDemoAd(placement);
}

/** Shared card mapping used by home, listings, and "similar models". */
export function toVehicleCard(
  m: CatalogModel,
  city: { id?: string; slug?: string; name: string; stateCode: string | null },
  ctx: PricingCtx
): VehicleCardProps {
  const specs = m.baseSpecs as Record<string, number>;
  const prices = computeModelPriceRange(m.variants, m.type, city.stateCode ?? ctx.loc.stateCode, ctx, {
    modelId: m.id,
    cc: Number(specs.engineCc) || null,
    kw: Number(specs.motorKw) || null,
    seating: Number(specs.seating) || null,
    weightKg: Number(specs.kerbWeightKg) || null,
    gvwKg: Number(specs.gvwKg) || null,
    lengthMm: Number(specs.lengthMm) || null,
    bodyType: m.bodyType,
    gstRatePct: Number(specs.gstRatePct) || null,
    cityId: city.id ?? null,
    citySlug: city.slug ?? null,
  });
  // NONE: published without variants or an expected price yet → the card says "Price coming soon".
  const basis: VehicleCardProps["priceBasis"] = prices ? (prices.complete ? "ON_ROAD" : "EX_SHOWROOM") : m.expectedPriceMin ? "EXPECTED" : "NONE";
  return {
    id: m.id,
    name: m.name,
    slug: m.slug,
    brandName: m.brand.name,
    brandSlug: m.brand.slug,
    type: m.type,
    bodyType: m.bodyType,
    status: m.status,
    image: m.image,
    brandLogo: m.brand.logo,
    // When the on-road price is unavailable the card shows the ex-showroom range, labelled as such.
    onRoadMin: prices ? prices.onRoadMin ?? prices.exMin : m.expectedPriceMin ?? 0,
    onRoadMax: prices ? prices.onRoadMax ?? prices.exMax : m.expectedPriceMax ?? 0,
    exMin: prices?.exMin ?? m.expectedPriceMin ?? 0,
    priceBasis: basis,
    priceNote: prices?.note ?? null,
    cityName: city.name,
    // Unpriced models carry the fuels their data source listed; "" when unknown (no chip, no guess).
    fuel: m.baseFuel || m.fuels.join(" / "),
    powerBhp: specs.powerBhp,
    mileage: specs.mileageArai || specs.mileage || specs.mileageKmpl,
    rangeKm: specs.rangeKm,
    expertScore: m.expertScore,
    isSample: m.isSample,
  };
}
