import { cache } from "react";
import { notFound } from "next/navigation";
import { computeModelPriceRange, getCitiesAndCurrent, getOnRoadRules, getTargetedAd, quoteBreakup, toVehicleCard } from "./queries";
import { getCatalogModels, getDealers, getLiveArticles, getModelDetail } from "./catalog";

/**
 * Deduplicated per request — generateMetadata and the page both call it.
 * All reads come from the data cache.
 */
export const loadModelPage = cache(async (segment: string, modelSlug: string, cityOverrideSlug?: string) => {
  const isCarSeg = segment.endsWith("-cars");
  const isBikeSeg = segment.endsWith("-bikes");
  const isTruckSeg = segment.endsWith("-trucks");
  const isAutoSeg = segment.endsWith("-autos");
  const isBusSeg = segment.endsWith("-buses");
  if (!isCarSeg && !isBikeSeg && !isTruckSeg && !isAutoSeg && !isBusSeg) notFound();

  const brandSlug = segment.replace(/-(cars|bikes|trucks|autos|buses)$/, "");
  const expectedType = isCarSeg ? "CAR" : isTruckSeg ? "TRUCK" : isAutoSeg ? "AUTO" : isBusSeg ? "BUS" : "BIKE";

  const [{ cities, currentCity: cookieCity }, ctx, strippedModel, wholeModel, catalog, allDealers, articles] = await Promise.all([
    getCitiesAndCurrent(),
    getOnRoadRules(),
    getModelDetail(brandSlug, modelSlug, expectedType),
    brandSlug !== segment ? getModelDetail(segment, modelSlug, expectedType) : Promise.resolve(null),
    getCatalogModels(),
    getDealers(),
    getLiveArticles(),
  ]);
  const model = strippedModel ?? wholeModel;

  if (!model) notFound();

  const currentCity =
    (cityOverrideSlug ? cities.find((c) => c.slug === cityOverrideSlug) : null) ?? cookieCity;

  const adCtx = { type: model.type, citySlug: currentCity.slug, brandId: model.brandId };
  const [topAd, sidebarAd, midAd, bottomAd] = await Promise.all([
    getTargetedAd("MODEL_TOP", adCtx),
    getTargetedAd("MODEL_SIDEBAR", adCtx),
    getTargetedAd("MODEL_MID", adCtx),
    getTargetedAd("MODEL_BOTTOM", adCtx),
  ]);

  const dealers = allDealers.filter((d) => d.brandId === model.brandId && d.cityId === currentCity.id);
  const relatedArticles = articles.filter((a) => a.modelIds.includes(model.id)).slice(0, 4);

  const variantsWithOnRoad = model.variants.map((v) => {
    const vSpecs = (v.specs ?? {}) as Record<string, unknown>;
    return {
      id: v.id,
      name: v.name,
      fuel: v.fuel,
      transmission: v.transmission,
      exShowroomPrice: v.exShowroomPrice,
      onRoad: quoteBreakup(ctx, { id: v.id, exShowroomPrice: v.exShowroomPrice, fuel: v.fuel, specs: vSpecs }, model.type, currentCity.stateCode ?? ctx.loc.stateCode, {
        modelId: model.id,
        cc: Number(vSpecs.engineCc) || null,
        kw: Number(vSpecs.motorKw) || null,
        seating: Number(vSpecs.seating) || null,
        weightKg: Number(vSpecs.kerbWeightKg) || null,
        lengthMm: Number(vSpecs.lengthMm) || null,
        bodyType: model.bodyType,
        gstRatePct: Number(vSpecs.gstRatePct) || null,
        cityId: currentCity.id,
        citySlug: currentCity.slug,
      }),
      specs: (v.specs || {}) as Record<string, string | number | boolean>,
      features: (v.features || {}) as Record<string, boolean>,
    };
  });

  const similar = catalog
    .filter((m) => m.type === model.type && m.id !== model.id && m.status === "LAUNCHED")
    .slice(0, 4)
    .map((m) => {
      const card = toVehicleCard(m, currentCity, ctx);
      // Keep previous behaviour: similar cards don't fall back to expected prices.
      return m.variants.length ? card : { ...card, onRoadMin: 0, onRoadMax: 0, exMin: 0 };
    });

  // "Price in other cities": same engine, popular cities (each in its own state).
  const baseSpecs = (model.variants[0]?.specs ?? {}) as Record<string, unknown>;
  const pricingVariants = model.variants.map((v) => ({
    id: v.id,
    exShowroomPrice: v.exShowroomPrice,
    fuel: v.fuel,
    specs: (v.specs ?? {}) as Record<string, unknown>,
  }));
  const cityPrices = cities
    .filter((c) => (c.isPopular || c.id === currentCity.id) && c.stateCode)
    .map((c) => {
      const range = computeModelPriceRange(pricingVariants, model.type, c.stateCode!, ctx, {
        modelId: model.id,
        cc: Number(baseSpecs.engineCc) || null,
        kw: Number(baseSpecs.motorKw) || null,
        seating: Number(baseSpecs.seating) || null,
        weightKg: Number(baseSpecs.kerbWeightKg) || null,
        lengthMm: Number(baseSpecs.lengthMm) || null,
        bodyType: model.bodyType,
        gstRatePct: Number(baseSpecs.gstRatePct) || null,
        cityId: c.id,
        citySlug: c.slug,
      });
      return { id: c.id, name: c.name, slug: c.slug, onRoadMin: range?.onRoadMin ?? null, exMin: range?.exMin ?? null, note: range?.note ?? null };
    });

  return {
    cityPrices,
    model,
    variantsWithOnRoad,
    dealers,
    articles: relatedArticles,
    similar,
    cities: cities.filter((c) => c.isPopular || c.id === currentCity.id),
    currentCity,
    topAd,
    sidebarAd,
    midAd,
    bottomAd,
  };
});
