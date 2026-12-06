import type { Metadata } from "next";
import { loadModelPage } from "@/lib/model-page-data";
import { ModelDetailClient } from "@/components/ModelDetailClient";
import { formatINR, jsonLdString } from "@/lib/utils";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ segment: string; model: string }>;
}): Promise<Metadata> {
  const { segment, model: modelSlug } = await params;
  const { model, variantsWithOnRoad, currentCity } = await loadModelPage(segment, modelSlug);
  const price = variantsWithOnRoad[0]?.onRoad.onRoadTotal ?? model.expectedPriceMin ?? 0;

  return {
    title: model.seoTitle || `${model.brand.name} ${model.name} Price in ${currentCity.name}, Photos & Specs`,
    description:
      model.seoDesc ||
      (price > 0
        ? `${model.brand.name} ${model.name} starts at ${formatINR(price)} on-road in ${currentCity.name}. See it in every colour, check mileage, variants, and reviews.`
        : `${model.brand.name} ${model.name}: on-road price in ${currentCity.name} coming soon. Specs, variants, reviews and dealer offers.`),
  };
}

export default async function ModelPage({
  params,
}: {
  params: Promise<{ segment: string; model: string }>;
}) {
  const { segment, model: modelSlug } = await params;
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
  } = await loadModelPage(segment, modelSlug);

  const lowPrice = variantsWithOnRoad[0]?.onRoad.onRoadTotal ?? model.expectedPriceMin ?? 0;
  const highPrice = variantsWithOnRoad[variantsWithOnRoad.length - 1]?.onRoad.onRoadTotal ?? model.expectedPriceMax ?? 0;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${model.brand.name} ${model.name}`,
    brand: { "@type": "Brand", name: model.brand.name },
    description: model.summary,
    image: model.media[0]?.url,
    // No offer at all until there is a price: a ₹0 offer would read as "free" to search engines.
    ...(lowPrice > 0 ? { offers: { "@type": "AggregateOffer", priceCurrency: "INR", lowPrice, highPrice: highPrice || lowPrice } } : {}),
    ...(model.expertScore
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: model.expertScore,
            bestRating: 10,
            reviewCount: Math.max(1, model.reviews.length),
          },
        }
      : {}),
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: model.faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(faqJsonLd) }} />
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
      />
    </>
  );
}

