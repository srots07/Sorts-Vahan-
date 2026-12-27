import type { Metadata } from "next";
import { loadModelPage } from "@/lib/model-page-data";
import { ModelDetailClient } from "@/components/ModelDetailClient";
import { getModelUrl, vehicleName } from "@/lib/utils";
import { canonicalPath, pageMeta } from "@/lib/seo";
import { getCatalogModels } from "@/lib/catalog";

export const revalidate = 60;

/**
 * Tab URLs (/variants, /colours, /price-in-mumbai…) are deep links into sections of the same model page, so they get
 * their own title and description but canonicalise to the model page — one piece of content, one indexed URL.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ segment: string; model: string; tab: string }>;
}): Promise<Metadata> {
  const { segment, model: modelSlug, tab } = await params;
  const citySlug = tab.startsWith("price-in-") ? tab.replace("price-in-", "") : undefined;
  const { model, currentCity } = await loadModelPage(segment, modelSlug, citySlug);
  const name = vehicleName(model.brand.name, model.name);
  const label = tab.replace(/-/g, " ");
  const title = citySlug
    ? `${name} On-Road Price in ${currentCity.name}`
    : `${name} ${label.replace(/\b\w/g, (c) => c.toUpperCase())}: Price, Specs & Details`;
  const description = citySlug
    ? `${name} on-road price in ${currentCity.name}: ex-showroom price, road tax, registration and insurance by variant.`
    : `${name} ${label}: compare variants, prices, specifications, colours and reviews.`;
  return pageMeta({
    title,
    description,
    path: canonicalPath(
      getModelUrl(model.type, model.brand.slug, model.slug),
      new Set((await getCatalogModels()).map((m) => getModelUrl(m.type, m.brand.slug, m.slug))),
    ),
    image: model.media.find((m) => !/\.(mp4|webm)(\?|$)/i.test(m.url))?.url,
    noindex: model.isSample,
  });
}

export default async function ModelTabPage({
  params,
}: {
  params: Promise<{ segment: string; model: string; tab: string }>;
}) {
  const { segment, model: modelSlug, tab } = await params;
  const citySlug = tab.startsWith("price-in-") ? tab.replace("price-in-", "") : undefined;

  const {
    model,
    variantsWithOnRoad,
    dealers,
    articles,
    similar,
    cities,
    currentCity,
    cityPrices,
  } = await loadModelPage(segment, modelSlug, citySlug);

  return (
    <ModelDetailClient
      model={{
        id: model.id,
        name: model.name,
        slug: model.slug,
        type: model.type,
        brandId: model.brandId,
        brandName: model.brand.name,
        brandSlug: model.brand.slug,
        bodyType: model.bodyType,
        segment: model.segment,
        status: model.status,
        launchDate: model.launchDate,
        expectedPriceMin: model.expectedPriceMin,
        expectedPriceMax: model.expectedPriceMax,
        expertScore: model.expertScore,
        expertScores: (model.expertScores || {}) as Record<string, number>,
        summary: model.summary,
        pros: model.pros,
        cons: model.cons,
        verdict: model.verdict,
        brochureUrl: model.brochureUrl,
        spin360Frames: model.spin360Frames,
      }}
      variants={variantsWithOnRoad}
      colours={model.colours}
      media={model.media}
      faqs={model.faqs}
      reviews={model.reviews}
      dealers={dealers}
      articles={articles}
      similar={similar}
      cities={cities}
      currentCity={currentCity}
      cityPrices={cityPrices}
      initialTab={tab}
    />
  );
}

