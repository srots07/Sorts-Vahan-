import { getCitiesAndCurrent, getOnRoadRules, getTargetedAd, toVehicleCard } from "./queries";
import { getActiveBrands, getCatalogModels } from "./catalog";
import type { ListingItem } from "@/components/ListingClient";
import type { ModelStatus, VehicleType } from "@prisma/client";

export async function getListingPageData(opts: {
  type?: VehicleType;
  status?: ModelStatus;
  onlyScooters?: boolean;
  onlyElectric?: boolean;
  brandSlug?: string;
  pagePath: string;
}) {
  // Everything below is served from the data cache; nothing waits on another query.
  const [{ currentCity }, ctx, allModels, allBrands] = await Promise.all([
    getCitiesAndCurrent(),
    getOnRoadRules(),
    getCatalogModels(),
    getActiveBrands(),
  ]);
  const inlineAd = await getTargetedAd("LISTING_INLINE", { type: opts.type, citySlug: currentCity.slug });

  const models = allModels.filter(
    (m) =>
      (!opts.type || m.type === opts.type) &&
      (!opts.status || m.status === opts.status) &&
      (!opts.onlyScooters || m.bodyType.toLowerCase().includes("scooter")) &&
      (!opts.brandSlug || m.brand.slug === opts.brandSlug) &&
      // fuels = variant fuels, or the listed fuels of a model that has no variants yet
      (!opts.onlyElectric || m.fuels.some((f) => f.toLowerCase() === "electric"))
  );

  const brands = allBrands
    .filter((b) => !opts.type || b.type === opts.type || b.type === "BOTH")
    .map((b) => ({ id: b.id, name: b.name }));

  const items: ListingItem[] = models.map((m) => ({
    ...toVehicleCard(m, currentCity, ctx),
    brandId: m.brandId,
    transmission: m.baseTransmission || "Manual (MT)",
    transmissions: m.transmissions,
    features: m.features,
    engineCc: Number(m.baseSpecs.engineCc) || 0,
    gvwKg: Number(m.baseSpecs.gvwKg) || 0,
    createdAtMs: m.createdAtMs,
    fuels: m.fuels,
    priced: m.variants.length > 0,
  }));

  return { items, brands, inlineAd, currentCity };
}
