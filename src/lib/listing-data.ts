import { getCitiesAndCurrent, getOnRoadRules, getTargetedAd, toVehicleCard } from "./queries";
import { getActiveBrands, getCatalogModels } from "./catalog";
import { matchesCommercialCategory, type CommercialCategoryConfig } from "./commercial-categories";
import type { ListingItem } from "@/components/ListingClient";
import type { ModelStatus, VehicleType } from "@prisma/client";
import { brandSells } from "@/modules/catalog/brand-types";

export async function getListingPageData(opts: {
  type?: VehicleType;
  status?: ModelStatus;
  onlyScooters?: boolean;
  onlyElectric?: boolean;
  brandSlug?: string;
  category?: CommercialCategoryConfig;
  pagePath: string;
}) {
  // Everything below is served from the data cache; nothing waits on another query.
  const [{ currentCity }, ctx, allModels, allBrands] = await Promise.all([
    getCitiesAndCurrent(),
    getOnRoadRules(),
    getCatalogModels(),
    getActiveBrands(),
  ]);
  const effectiveType = opts.category?.type ?? opts.type;
  const adCtx = { type: effectiveType, citySlug: currentCity.slug };
  const [topAd, inlineAd, bottomAd] = await Promise.all([
    getTargetedAd("LISTING_TOP", adCtx),
    getTargetedAd("LISTING_INLINE", adCtx),
    getTargetedAd("LISTING_BOTTOM", adCtx),
  ]);

  const models = allModels.filter(
    (m) =>
      // with a category, matchesCommercialCategory decides the type (it also admits car pickups)
      (opts.category ? true : !effectiveType || m.type === effectiveType) &&
      (!opts.status || m.status === opts.status) &&
      (!opts.onlyScooters || m.bodyType.toLowerCase().includes("scooter")) &&
      (!opts.brandSlug || m.brand.slug === opts.brandSlug) &&
      // fuels = variant fuels, or the listed fuels of a model that has no variants yet
      (!opts.onlyElectric || m.fuels.some((f) => f.toLowerCase() === "electric")) &&
      (!opts.category ||
        matchesCommercialCategory(
          { type: m.type, bodyType: m.bodyType, gvwKg: Number(m.baseSpecs.gvwKg) || 0, fuels: m.fuels },
          opts.category
        ))
  );

  const modelBrandIds = new Set(models.map((m) => m.brandId));
  // Brand filter shows every active brand for this vehicle type,
  // not only brands that already have models in the current result set.
  const brands = allBrands
    .filter((b) => !effectiveType || brandSells(b, effectiveType))
    .sort((a, b) => {
      const aLive = modelBrandIds.has(a.id) ? 0 : 1;
      const bLive = modelBrandIds.has(b.id) ? 0 : 1;
      if (aLive !== bLive) return aLive - bLive;
      return a.name.localeCompare(b.name);
    })
    .map((b) => ({ id: b.id, name: b.name, logo: b.logo }));

  const items: ListingItem[] = models.map((m) => ({
    ...toVehicleCard(m, currentCity, ctx),
    brandId: m.brandId,
    transmission: m.baseTransmission || "Manual (MT)",
    transmissions: m.transmissions,
    features: m.features,
    engineCc: Number(m.baseSpecs.engineCc) || 0,
    gvwKg: Number(m.baseSpecs.gvwKg) || 0,
    payloadKg: Number(m.baseSpecs.payloadKg) || 0,
    axleConfig: typeof m.baseSpecs.axleConfig === "string" ? m.baseSpecs.axleConfig : undefined,
    seating: m.seating ?? (Number(m.baseSpecs.seating) || 0),
    batteryKwh: Number(m.baseSpecs.batteryKwh) || 0,
    gcwKg: Number(m.baseSpecs.gcwKg) || 0,
    deckLengthFt: Number(m.baseSpecs.deckLengthFt) || 0,
    tyres: Number(m.baseSpecs.tyres) || 0,
    createdAtMs: m.createdAtMs,
    fuels: m.fuels,
    priced: m.variants.length > 0,
  }));

  return { items, brands, topAd, inlineAd, bottomAd, currentCity };
}
