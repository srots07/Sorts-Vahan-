import { NextRequest, NextResponse } from "next/server";
import { fuzzyScore } from "@/lib/search-fuzzy";
import { getActiveBrands, getCatalogModels, getLiveArticles, type CatalogModel } from "@/lib/catalog";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rate-limit";

function scoreModels(q: string, models: CatalogModel[], type: "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS") {
  return models
    .filter((m) => m.type === type)
    .map((m) => ({
      id: m.id,
      name: `${m.brand.name} ${m.name}`,
      slug: m.slug,
      brandSlug: m.brand.slug,
      type: m.type,
      price: m.variants[0]?.exShowroomPrice ?? m.expectedPriceMin ?? 0,
      image: m.image,
      score: Math.max(fuzzyScore(q, m.name), fuzzyScore(q, `${m.brand.name} ${m.name}`)),
      // Models that are no longer sold rank below live ones with a comparable match.
      penalty: m.status === "DISCONTINUED" || m.status === "ARCHIVED" ? 40 : 0,
    }))
    .filter((m) => m.score > 25)
    .sort((a, b) => b.score - b.penalty - (a.score - a.penalty))
    .slice(0, 5)
    .map((m) => ({ id: m.id, name: m.name, slug: m.slug, brandSlug: m.brandSlug, type: m.type, price: m.price, image: m.image, score: m.score }));
}

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = await checkRateLimit({ key: `search:ip:${ip}`, limit: 60, windowSec: 60 });
  if (!rl.ok) return rateLimitResponse(rl.retryAfterSec);

  const q = (req.nextUrl.searchParams.get("q") || "").trim().slice(0, 80);
  if (!q) {
    return NextResponse.json({ cars: [], bikes: [], trucks: [], autos: [], buses: [], brands: [], news: [] });
  }

  // Served from the data cache — typing no longer hits the database per keystroke.
  const [models, brands, articles] = await Promise.all([
    getCatalogModels(),
    getActiveBrands(),
    getLiveArticles(),
  ]);

  const scoredBrands = brands
    .map((b) => ({
      id: b.id,
      name: b.name,
      slug: b.slug,
      types: b.types,
      logo: b.logo,
      score: fuzzyScore(q, b.name),
    }))
    .filter((b) => b.score > 30)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  const scoredNews = articles
    .slice(0, 30)
    .map((a) => ({
      id: a.id,
      title: a.title,
      slug: a.slug,
      kind: a.kind,
      coverUrl: a.coverUrl,
      score: fuzzyScore(q, a.title),
    }))
    .filter((a) => a.score > 25)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  return NextResponse.json(
    {
      cars: scoreModels(q, models, "CAR"),
      bikes: scoreModels(q, models, "BIKE"),
      trucks: scoreModels(q, models, "TRUCK"),
      autos: scoreModels(q, models, "AUTO"),
      buses: scoreModels(q, models, "BUS"),
      brands: scoredBrands,
      news: scoredNews,
    },
    { headers: { "Cache-Control": "public, max-age=30, stale-while-revalidate=300" } }
  );
}
