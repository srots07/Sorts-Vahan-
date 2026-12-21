import { cache } from "react";
import { unstable_cache } from "next/cache";
import { prisma } from "./prisma";
import { CACHE_TAGS, getCatalogModels, type CatalogModel } from "./catalog";
import { computeModelPriceRange, getCitiesAndCurrent, getOnRoadRules, type PricingCtx } from "./queries";
import type { OnRoadBreakup } from "./onroad";
import { getModelUrl } from "./utils";

/* ------------------------------------------------------------------ */
/* Card shape shared by every home rail                                */
/* ------------------------------------------------------------------ */

export type HomeCard = {
  id: string;
  name: string;
  brandName: string;
  href: string;
  image: string;
  /** Shown on a white tile when the model has no photo yet. */
  brandLogo: string;
  type: "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS";
  bodyType: string;
  status: string;
  /** On-road range for the current city; falls back to expected prices for upcoming models. */
  priceMin: number;
  priceMax: number;
  isExpected: boolean;
  /** What priceMin/Max are: on-road (complete), ex-showroom (state rules missing), expected (upcoming) or NONE (no price yet). */
  priceBasis: "ON_ROAD" | "EX_SHOWROOM" | "EXPECTED" | "NONE";
  priceNote: string | null;
  /** Ex-showroom of the cheapest variant (budget grouping). */
  exMin: number;
  /** Base-variant on-road breakup for "View price breakup". */
  breakup: OnRoadBreakup | null;
  /** Cheapest variant — opens the engine-driven breakdown sheet. */
  variantId: string | null;
  launchDateMs: number | null;
};

export type CityLite = { id: string; name: string; slug: string; state: string; stateCode: string };

export function toHomeCard(m: CatalogModel, city: { id?: string; slug?: string; stateCode: string }, ctx: PricingCtx): HomeCard {
  const specs = m.baseSpecs as Record<string, unknown>;
  const prices = computeModelPriceRange(m.variants, m.type, city.stateCode, ctx, {
    modelId: m.id,
    cc: Number(specs.engineCc) || null,
    kw: Number(specs.motorKw) || null,
    seating: Number(specs.seating) || null,
    weightKg: Number(specs.kerbWeightKg) || null,
    lengthMm: Number(specs.lengthMm) || null,
    bodyType: m.bodyType,
    gstRatePct: Number(specs.gstRatePct) || null,
    cityId: city.id ?? null,
    citySlug: city.slug ?? null,
  });
  return {
    id: m.id,
    name: m.name,
    brandName: m.brand.name,
    href: getModelUrl(m.type, m.brand.slug, m.slug),
    image: m.image,
    brandLogo: m.brand.logo,
    type: m.type,
    bodyType: m.bodyType,
    status: m.status,
    priceMin: prices ? prices.onRoadMin ?? prices.exMin : m.expectedPriceMin ?? 0,
    priceMax: prices ? prices.onRoadMax ?? prices.exMax : m.expectedPriceMax ?? 0,
    isExpected: !prices,
    priceBasis: prices ? (prices.complete ? "ON_ROAD" : "EX_SHOWROOM") : m.expectedPriceMin ? "EXPECTED" : "NONE",
    priceNote: prices?.note ?? null,
    exMin: prices?.exMin ?? m.expectedPriceMin ?? 0,
    breakup: prices?.baseBreakup ?? null,
    variantId: m.variants[0]?.id ?? null,
    launchDateMs: m.launchDateMs,
  };
}

/** Everything a home section needs, resolved once per request. */
export const getHomeContext = cache(async () => {
  const [{ cities, currentCity }, ctx, catalog] = await Promise.all([
    getCitiesAndCurrent(),
    getOnRoadRules(),
    getCatalogModels(),
  ]);
  const city: CityLite = {
    id: currentCity.id,
    name: currentCity.name,
    slug: currentCity.slug,
    state: currentCity.state,
    stateCode: currentCity.stateCode ?? ctx.loc.stateCode,
  };
  const card = (m: CatalogModel) => toHomeCard(m, city, ctx);
  return { cities, city, ctx, catalog, card };
});

/* ------------------------------------------------------------------ */
/* Trending: model views in the last 7 days                            */
/* ------------------------------------------------------------------ */

const getTrendingCounts = unstable_cache(
  async (): Promise<Array<{ modelId: string; views: number }>> => {
    const since = new Date(Date.now() - 7 * 86_400_000);
    const rows = await prisma.viewEvent.groupBy({
      by: ["modelId"],
      where: { ts: { gte: since } },
      _count: { modelId: true },
      orderBy: { _count: { modelId: "desc" } },
      take: 30,
    });
    return rows.map((r) => ({ modelId: r.modelId, views: r._count.modelId }));
  },
  ["trending-7d-v1"],
  { tags: [CACHE_TAGS.trending], revalidate: 600 }
);

/**
 * Models ranked by views in the last 7 days. Models without recent views follow,
 * ordered by the editorial popularity score, so the rail is never empty on a new site.
 */
export async function getTrendingModels(limit = 12): Promise<CatalogModel[]> {
  const [{ catalog }, counts] = await Promise.all([getHomeContext(), getTrendingCounts().catch(() => [])]);
  const launched = catalog.filter((m) => m.status === "LAUNCHED");
  const rank = new Map(counts.map((c, i) => [c.modelId, i]));
  return [...launched]
    .sort((a, b) => {
      const ra = rank.get(a.id) ?? Infinity;
      const rb = rank.get(b.id) ?? Infinity;
      return ra !== rb ? ra - rb : b.popularity - a.popularity;
    })
    .slice(0, limit);
}

/* ------------------------------------------------------------------ */
/* Recommendations from recently viewed                                */
/* ------------------------------------------------------------------ */

/** Same type + body style + a similar budget (±35%) as what the visitor viewed recently. */
export function recommendFrom(catalog: CatalogModel[], recentIds: string[], limit = 8): CatalogModel[] {
  const byId = new Map(catalog.map((m) => [m.id, m]));
  const recent = recentIds.map((id) => byId.get(id)).filter((m): m is CatalogModel => !!m);
  const launched = catalog.filter((m) => m.status === "LAUNCHED" && !recentIds.includes(m.id));
  if (recent.length === 0) return launched.slice(0, limit); // catalogue is popularity-ordered

  const scored = launched
    .map((m) => {
      let best = 0;
      for (const r of recent) {
        if (r.type !== m.type) continue;
        let s = 1;
        if (r.bodyType === m.bodyType) s += 3;
        const rp = r.variants[0]?.exShowroomPrice ?? r.expectedPriceMin ?? 0;
        const mp = m.variants[0]?.exShowroomPrice ?? 0;
        if (rp > 0 && mp > 0 && Math.abs(mp - rp) / rp <= 0.35) s += 2;
        best = Math.max(best, s);
      }
      return { m, s: best };
    })
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || b.m.popularity - a.m.popularity)
    .map((x) => x.m);

  // Top up with popular models of the same type if the match set is small.
  const types = new Set(recent.map((r) => r.type));
  for (const m of launched) {
    if (scored.length >= limit) break;
    if (types.has(m.type) && !scored.includes(m)) scored.push(m);
  }
  return scored.slice(0, limit);
}

/* ------------------------------------------------------------------ */
/* Search-card facets (compact; counts are computed client-side)       */
/* ------------------------------------------------------------------ */

export type Facet = {
  t: "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS";
  p: number; // ex-showroom min
  b: string; // body type
  f: string[]; // fuels
  tr: string[]; // transmissions
  cc: number; // engine cc (0 for EVs)
  br: string; // brand name
};

export async function getSearchFacets(): Promise<Facet[]> {
  const { catalog } = await getHomeContext();
  return catalog
    .filter((m) => m.status === "LAUNCHED" && m.variants.length > 0)
    .map((m) => ({
      t: m.type,
      p: m.variants[0].exShowroomPrice,
      b: m.bodyType,
      // Base (cheapest) variant values — exactly what the listing page filters on.
      f: [m.baseFuel || "Petrol"],
      tr: [m.baseTransmission || "Manual"],
      cc: Number(m.baseSpecs.engineCc) || 0,
      br: m.brand.name,
    }));
}
