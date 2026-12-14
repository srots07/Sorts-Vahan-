import type { MetadataRoute } from "next";
import { getActiveBrands, getCatalogModels, getLiveArticles } from "@/lib/catalog";
import { getModelUrl, getBrandUrl } from "@/lib/utils";
import { env } from "@/lib/env";
import { brandSells, VEHICLE_TYPES } from "@/modules/catalog/brand-types";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = env.NEXT_PUBLIC_SITE_URL;

  const [models, brands, articles] = await Promise.all([
    getCatalogModels(),
    getActiveBrands(),
    getLiveArticles(), // scheduled stories join the sitemap once they go live
  ]);

  const staticRoutes = [
    "",
    "/new-cars",
    "/new-bikes",
    "/new-trucks",
    "/scooters",
    "/electric",
    "/upcoming-cars",
    "/upcoming-bikes",
    "/just-launched",
    "/compare",
    "/news",
    "/offers",
    "/ev-intelligence",
    "/charging-stations",
    "/service-cost",
    "/insurance",
    "/used-cars",
    "/used-bikes",
    "/used-trucks",
    "/used-autos",
    "/about",
    "/contact",
    "/privacy",
    "/terms",
  ].map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: new Date(),
  }));

  // Only brands with at least one public model (empty brand pages are thin content), one route per type the brand sells.
  const liveBrandTypes = new Set(models.map((m) => `${m.brand.slug}:${m.type}`));
  const brandRoutes = brands.flatMap((b) =>
    VEHICLE_TYPES
      .filter((t) => brandSells(b, t) && liveBrandTypes.has(`${b.slug}:${t}`))
      .map((t) => ({ url: `${baseUrl}${getBrandUrl(t, b.slug)}`, lastModified: new Date(b.updatedAtMs) })),
  );

  const modelRoutes = models.map((m) => ({
    url: `${baseUrl}${getModelUrl(m.type, m.brand.slug, m.slug)}`,
    lastModified: new Date(m.updatedAtMs),
  }));

  const articleRoutes = articles.map((a) => ({
    url: `${baseUrl}/news/${a.slug}`,
    lastModified: new Date(a.updatedAtMs),
  }));

  return [...staticRoutes, ...brandRoutes, ...modelRoutes, ...articleRoutes];
}

