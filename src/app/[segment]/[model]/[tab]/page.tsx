import { loadModelPage } from "@/lib/model-page-data";
import { ModelDetailClient } from "@/components/ModelDetailClient";

export const revalidate = 60;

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
    topAd,
    sidebarAd,
    midAd,
    bottomAd,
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
      topAd={topAd}
      sidebarAd={sidebarAd}
      midAd={midAd}
      bottomAd={bottomAd}
      cityPrices={cityPrices}
      initialTab={tab}
    />
  );
}

