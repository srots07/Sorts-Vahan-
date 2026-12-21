import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { after } from "next/server";
import { getSession } from "@/lib/auth";
import { recordRecentSearch } from "@/lib/recent-searches";
import { getActiveBrands, getCatalogModels, getLiveArticles } from "@/lib/catalog";
import { searchVehicles } from "@/lib/vehicle-search";
import { fuzzyScore } from "@/lib/search-fuzzy";
import { getCitiesAndCurrent, getTargetedAd } from "@/lib/queries";
import { formatINR, getBrandUrl, getModelUrl } from "@/lib/utils";
import { AdSlot } from "@/components/AdSlot";
import { ModelThumb } from "@/components/ModelThumb";

export const metadata: Metadata = pageMeta({
  title: "Search",
  description: "Search vehicles and news on Sorts Vahan.",
  path: "/search",
  noindex: true, // internal search results should not be indexed
});

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const query = q.trim().slice(0, 80);
  const [{ currentCity }, models, brands, liveArticles, session] = await Promise.all([
    getCitiesAndCurrent(),
    getCatalogModels(),
    getActiveBrands(),
    getLiveArticles(),
    getSession(),
  ]);
  // Signed-in customers see their searches under Account → Recent searches (written after the page is sent).
  if (session && query.length >= 2) {
    const userId = session.userId;
    after(() => recordRecentSearch(userId, query).catch(() => {}));
  }
  const [topAd, midAd] = await Promise.all([
    getTargetedAd("SEARCH_TOP", { citySlug: currentCity.slug }),
    getTargetedAd("SEARCH_MID", { citySlug: currentCity.slug }),
  ]);
  const articles = liveArticles.slice(0, 30);

  const matchedModels = searchVehicles(query, models);

  const matchedBrands = query
    ? brands
        .map((b) => ({ b, score: fuzzyScore(query, b.name) }))
        .filter((x) => x.score > 30)
        .sort((a, b) => b.score - a.score)
        .slice(0, 4)
    : [];

  const matchedArticles = query
    ? articles
        .map((a) => ({ a, score: fuzzyScore(query, a.title) }))
        .filter((x) => x.score > 25)
        .sort((a, b) => b.score - a.score)
    : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      <h1 className="font-display font-extrabold text-2xl sm:text-3xl">
        Search results for &ldquo;{query}&rdquo;
      </h1>

      {topAd && <AdSlot ad={topAd} page="/search" citySlug={currentCity.slug} variant="banner" />}

      {matchedModels.length === 0 && matchedBrands.length === 0 && matchedArticles.length === 0 ? (
        <p className="text-muted text-sm">No matching vehicles, brands, or news found. Try another keyword like &ldquo;Nexon&rdquo; or &ldquo;Classic 350&rdquo;.</p>
      ) : (
        <div className="space-y-8">
          {matchedBrands.length > 0 && (
            <div className="space-y-3">
              <h2 className="font-display font-bold text-xl">Brands</h2>
              <div className="flex flex-wrap gap-3">
                {matchedBrands.map(({ b }) => (
                  <Link
                    key={b.id}
                    href={getBrandUrl(b.types[0] ?? "CAR", b.slug)}
                    className="rounded-[14px] border border-border bg-surface px-5 py-3 font-display font-bold hover:border-cobalt transition"
                  >
                    {b.name}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {matchedModels.length > 0 && (
            <div className="space-y-3">
              <h2 className="font-display font-bold text-xl">Vehicles ({matchedModels.length})</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {matchedModels.map(({ model: m }) => (
                  <Link
                    key={m.id}
                    href={getModelUrl(m.type, m.brand.slug, m.slug)}
                    className="rounded-[14px] border border-border bg-surface p-4 flex items-center gap-4 hover:border-cobalt transition"
                  >
                    <div className="relative w-24 h-16 rounded-lg overflow-hidden shrink-0 bg-surface-2">
                      <ModelThumb
                        image={m.image}
                        brandLogo={m.brand.logo}
                        brandName={m.brand.name}
                        bodyType={m.bodyType}
                        type={m.type}
                        alt={`${m.brand.name} ${m.name}`}
                        sizes="96px"
                      />
                    </div>
                    <div>
                      <div className="text-xs font-bold uppercase text-muted">{m.brand.name} · {m.type}</div>
                      <div className="font-display font-bold text-base">{m.name}</div>
                      <div className="text-xs text-cobalt font-semibold">
                        {(m.variants[0]?.exShowroomPrice ?? m.expectedPriceMin ?? 0) > 0
                          ? `From ${formatINR(m.variants[0]?.exShowroomPrice ?? m.expectedPriceMin ?? 0)}`
                          : "Price coming soon"}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {midAd && <AdSlot ad={midAd} page="/search" citySlug={currentCity.slug} variant="banner" />}

          {matchedArticles.length > 0 && (
            <div className="space-y-3">
              <h2 className="font-display font-bold text-xl">News &amp; Reviews ({matchedArticles.length})</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {matchedArticles.map(({ a }) => (
                  <Link
                    key={a.id}
                    href={`/news/${a.slug}`}
                    className="rounded-[14px] border border-border bg-surface p-4 hover:border-cobalt transition"
                  >
                    <div className="text-xs font-bold uppercase text-coral">{a.kind}</div>
                    <div className="font-display font-bold text-base mt-1">{a.title}</div>
                    <p className="text-xs text-muted mt-1 line-clamp-2">{a.summary}</p>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

