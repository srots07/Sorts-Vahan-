import { cache } from "react";
import { getSelectedCitySlug } from "./city";
import type { OnRoadBreakup } from "./onroad";
import { getActiveAds, getCities, type CachedAd, type CatalogModel } from "./catalog";
import { getPricingDataset, getRegistrationLocation, quoteWithDataset } from "@/modules/pricing/server/data";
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

export type VariantForPricing = { id: string; exShowroomPrice: number; fuel: string };
export type VehicleExtras = { modelId: string; cc?: number | null; seating?: number | null; bodyType?: string | null };

const stateName = (code: string) => STATES.find((s) => s.code === code)?.name ?? code;

/** One variant through the rule engine → the breakup shape used across the UI (rupees). */
export function quoteBreakup(ctx: PricingCtx, v: VariantForPricing, type: VehicleType, stateCode: string, extras: VehicleExtras): OnRoadBreakup {
  const r = quoteWithDataset(ctx.ds, {
    vehicle: { variantId: v.id, type, fuel: v.fuel, cc: extras.cc ?? null, seating: extras.seating ?? null, bodyType: extras.bodyType ?? null },
    modelId: extras.modelId,
    exShowroomFallbackRupees: v.exShowroomPrice,
    stateCode,
    rtoCode: stateCode === ctx.loc.stateCode ? ctx.loc.rto?.code ?? null : null,
    cityId: stateCode === ctx.loc.stateCode ? ctx.loc.city?.id ?? null : null,
  })!;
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
  if (variants.length === 0) return null;
  let minV = variants[0];
  let maxV = variants[0];
  for (const v of variants) {
    if (v.exShowroomPrice < minV.exShowroomPrice) minV = v;
    if (v.exShowroomPrice > maxV.exShowroomPrice) maxV = v;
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

export async function getTargetedAd(
  placement: AdPlacement,
  context: { type?: "CAR" | "BIKE"; citySlug?: string; brandId?: string }
): Promise<CachedAd | null> {
  const now = Date.now();
  const ads = await getActiveAds();

  for (const ad of ads) {
    if (ad.placement !== placement || ad.startAtMs > now || ad.endAtMs < now) continue;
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
  return null;
}

/** Shared card mapping used by home, listings, and "similar models". */
export function toVehicleCard(
  m: CatalogModel,
  city: { name: string; stateCode: string | null },
  ctx: PricingCtx
): VehicleCardProps {
  const specs = m.baseSpecs as Record<string, number>;
  const prices = computeModelPriceRange(m.variants, m.type, city.stateCode ?? ctx.loc.stateCode, ctx, {
    modelId: m.id,
    cc: Number(specs.engineCc) || null,
    seating: Number(specs.seating) || null,
    bodyType: m.bodyType,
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
    mileage: specs.mileageArai || specs.mileage,
    rangeKm: specs.rangeKm,
    expertScore: m.expertScore,
    isSample: m.isSample,
  };
}
