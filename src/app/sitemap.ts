import type { MetadataRoute } from "next";
import { getActiveBrands, getCatalogModels, getPublishedArticles } from "@/lib/catalog";
import { getModelUrl } from "@/lib/utils";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  const [models, brands, articles] = await Promise.all([
    getCatalogModels(),
    getActiveBrands(),
    getPublishedArticles(),
  ]);

  const staticRoutes = [
    "",
    "/new-cars",
    "/new-bikes",
    "/scooters",
    "/electric",
    "/upcoming-cars",
    "/upcoming-bikes",
    "/just-launched",
    "/compare",
    "/news",
    "/offers",
  ].map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: new Date(),
  }));

  const brandRoutes = brands.map((b) => ({
    url: `${baseUrl}/${b.slug}-${b.type === "BIKE" ? "bikes" : "cars"}`,
    lastModified: new Date(b.updatedAtMs),
  }));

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

