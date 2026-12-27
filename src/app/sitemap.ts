import type { MetadataRoute } from "next";
import { getActiveBrands, getCatalogModels, getCities, getDealers, getLiveArticles } from "@/lib/catalog";
import { getModelUrl, getBrandUrl } from "@/lib/utils";
import { BUDGETS, canonicalPath, siteUrl } from "@/lib/seo";
import { brandSells, VEHICLE_TYPES } from "@/modules/catalog/brand-types";

export const dynamic = "force-dynamic";

/** Every fixed page that should be indexed. A new public page belongs here; `npm run seo:check` verifies each entry. */
const STATIC_PATHS = [
  "",
  "/new-cars",
  "/new-bikes",
  "/new-trucks",
  "/new-autos",
  "/new-buses",
  ...["pickup", "mini-trucks", "medium-trucks", "heavy-trucks", "tipper", "trailers"].map((c) => `/new-trucks/${c}`),
  ...["passenger", "goods-carrier", "electric"].map((c) => `/new-autos/${c}`),
  ...["school-bus", "staff-bus", "city-bus", "coach", "electric-bus", "chassis"].map((c) => `/new-buses/${c}`),
  "/scooters",
  "/electric",
  "/just-launched",
  "/upcoming-cars",
  "/upcoming-bikes",
  "/upcoming-trucks",
  "/upcoming-autos",
  "/upcoming-buses",
  "/used-cars",
  "/used-bikes",
  "/used-trucks",
  "/used-autos",
  "/used-buses",
  "/compare",
  "/news",
  "/offers",
  "/ev-intelligence",
  "/charging-stations",
  "/service-cost",
  "/insurance",
  "/about",
  "/contact",
  "/credits",
  "/privacy",
  "/terms",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = siteUrl();

  const [catalog, brands, articles, dealers, cities] = await Promise.all([
    getCatalogModels(),
    getActiveBrands(),
    getLiveArticles(), // scheduled stories join the sitemap once they go live
    getDealers(),
    getCities(),
  ]);
  // Sample entries are placeholders: their pages are noindex, so they stay out of the sitemap.
  const models = catalog.filter((m) => !m.isSample);

  // No lastModified on fixed pages: Google only trusts the field when it reflects a real change.
  const staticRoutes = STATIC_PATHS.map((path) => ({ url: `${baseUrl}${path}` }));

  const budgetRoutes = (["CAR", "BIKE"] as const).flatMap((type) =>
    BUDGETS[type]
      .filter((lakh) =>
        models.some(
          (m) => m.type === type && m.status === "LAUNCHED" && m.variants.some((v) => v.exShowroomPrice > 0 && v.exShowroomPrice <= lakh * 100000),
        ),
      )
      .map((lakh) => ({ url: `${baseUrl}/${type === "CAR" ? "cars" : "bikes"}-under-${lakh}-lakh` })),
  );

  // Only brands with at least one public model (empty brand pages are thin content), one route per type the brand sells.
  const liveBrandTypes = new Set(models.map((m) => `${m.brand.slug}:${m.type}`));
  const brandRoutes = brands.flatMap((b) =>
    VEHICLE_TYPES
      .filter((t) => brandSells(b, t) && liveBrandTypes.has(`${b.slug}:${t}`))
      .map((t) => ({ url: `${baseUrl}${getBrandUrl(t, b.slug)}`, lastModified: new Date(b.updatedAtMs) })),
  );

  const modelPaths = new Set(models.map((m) => getModelUrl(m.type, m.brand.slug, m.slug)));
  const modelRoutes = models.flatMap((m) => {
    const path = getModelUrl(m.type, m.brand.slug, m.slug);
    // A duplicate's canonical is another page, so only that one is listed.
    return canonicalPath(path, modelPaths) === path ? [{ url: `${baseUrl}${path}`, lastModified: new Date(m.updatedAtMs) }] : [];
  });

  // Imported stories without our own text are noindex.
  const articleRoutes = articles.filter((a) => !a.excerptOnly).map((a) => ({
    url: `${baseUrl}/news/${a.slug}`,
    lastModified: new Date(a.updatedAtMs),
  }));

  // Dealer pages exist for every brand and city; list only the combinations that have a dealer.
  const brandSlugs = new Map(brands.map((b) => [b.id, b.slug]));
  const citySlugs = new Map(cities.map((c) => [c.id, c.slug]));
  const dealerRoutes = [
    ...new Set(
      dealers.flatMap((d) => {
        const brand = brandSlugs.get(d.brandId);
        const city = citySlugs.get(d.cityId);
        return brand && city ? [`${baseUrl}/dealers/${brand}/${city}`] : [];
      }),
    ),
  ].map((url) => ({ url }));

  return [...staticRoutes, ...budgetRoutes, ...brandRoutes, ...modelRoutes, ...articleRoutes, ...dealerRoutes];
}
