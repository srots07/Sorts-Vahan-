import type { Metadata } from "next";
import { loadModelPage } from "@/lib/model-page-data";
import { ModelDetailClient } from "@/components/ModelDetailClient";
import { formatINR, getBrandUrl, getModelUrl, jsonLdString, vehicleName } from "@/lib/utils";
import { absoluteUrl, canonicalPath, fitDescription, fitTitle, pageMeta, SITE_NAME } from "@/lib/seo";
import { getCatalogModels } from "@/lib/catalog";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ segment: string; model: string }>;
}): Promise<Metadata> {
  const { segment, model: modelSlug } = await params;
  const { model, variantsWithOnRoad, currentCity } = await loadModelPage(segment, modelSlug);
  const price = variantsWithOnRoad[0]?.onRoad.onRoadTotal ?? model.expectedPriceMin ?? 0;
  const name = vehicleName(model.brand.name, model.name);

  return pageMeta({
    title:
      model.seoTitle ||
      fitTitle(`${name} Price in ${currentCity.name}, Photos & Specs`, `${name} Price, Photos & Specs`, `${name} Price & Specs`, `${name} Price`),
    description:
      model.seoDesc ||
      (price > 0
        ? fitDescription(
            `${name} starts at ${formatINR(price)} on-road in ${currentCity.name}.`,
            "Compare variants, specs, mileage and colours.",
            "See photos, reviews and dealer offers.",
            "Check EMI too.",
          )
        : fitDescription(
            `${name}: on-road price in ${currentCity.name} coming soon.`,
            "Check specs, variants, colours and photos.",
            "See reviews and dealer offers.",
            "Compare it with similar models.",
          )),
    path: canonicalPath(
      getModelUrl(model.type, model.brand.slug, model.slug),
      new Set((await getCatalogModels()).map((m) => getModelUrl(m.type, m.brand.slug, m.slug))),
    ),
    image: model.media.find((m) => !/\.(mp4|webm)(\?|$)/i.test(m.url))?.url,
    noindex: model.isSample,
  });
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
    cityPrices,
  } = await loadModelPage(segment, modelSlug);

  // An offer only for a vehicle on sale with a real price: ₹0 would read as "free", and an
  // expected price is not an offer.
  const prices = variantsWithOnRoad.map((v) => v.onRoad.onRoadTotal).filter((p): p is number => p !== null && p > 0);
  const offers =
    model.status === "LAUNCHED" && prices.length
      ? { "@type": "AggregateOffer", priceCurrency: "INR", lowPrice: Math.min(...prices), highPrice: Math.max(...prices), offerCount: prices.length }
      : null;
  // The score is our editorial team's, so it is one review, never a crowd "aggregate rating".
  const review = model.expertScore
    ? {
        "@type": "Review",
        author: { "@type": "Organization", name: SITE_NAME },
        reviewRating: { "@type": "Rating", ratingValue: model.expertScore, bestRating: 10, worstRating: 0 },
      }
    : null;
  const productName = vehicleName(model.brand.name, model.name);
  const image = model.media.find((m) => !/\.(mp4|webm)(\?|$)/i.test(m.url))?.url;
  // Google rejects a Product with neither an offer nor a review.
  const jsonLd =
    offers || review
      ? {
          "@context": "https://schema.org",
          "@type": "Product",
          name: productName,
          brand: { "@type": "Brand", name: model.brand.name },
          description: model.summary,
          ...(image ? { image: absoluteUrl(image) } : {}),
          ...(offers ? { offers } : {}),
          ...(review ? { review } : {}),
        }
      : null;

  const crumbs = [
    ["Home", "/"],
    [model.brand.name, getBrandUrl(model.type, model.brand.slug)],
    [productName, getModelUrl(model.type, model.brand.slug, model.slug)],
  ];
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: absoluteUrl(path) })),
  };

  const faqJsonLd = model.faqs.length
    ? {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: model.faqs.map((f) => ({
          "@type": "Question",
          name: f.question,
          acceptedAnswer: { "@type": "Answer", text: f.answer },
        })),
      }
    : null;

  return (
    <>
      {[jsonLd, breadcrumbJsonLd, faqJsonLd].map(
        (data, i) => data && <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(data) }} />,
      )}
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
      />
    </>
  );
}

