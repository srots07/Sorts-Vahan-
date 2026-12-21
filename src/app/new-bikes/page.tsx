import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { getListingPageData } from "@/lib/listing-data";
import { getSelectedLocale } from "@/lib/city";
import { ListingClient } from "@/components/ListingClient";

export const revalidate = 60;

export const metadata: Metadata = pageMeta({
  title: "New Bikes in India: Prices, Mileage & Specs",
  description: "Browse new motorcycles and scooters in India with city-wise on-road prices, mileage, variants and specifications.",
  path: "/new-bikes",
});

export default async function NewBikesPage() {
  const [{ items, brands, topAd, inlineAd, bottomAd, currentCity }, locale] = await Promise.all([
    getListingPageData({
      type: "BIKE",
      status: "LAUNCHED",
      pagePath: "/new-bikes",
    }),
    getSelectedLocale(),
  ]);

  return (
    <ListingClient
      title={locale === "hi" ? `${currentCity.name} में नई बाइक्स और स्कूटर` : `New Bikes & Scooters in ${currentCity.name}`}
      subtitle={
        locale === "hi"
          ? `${currentCity.name} में इंजन (cc), बॉडी स्टाइल, माइलेज और ऑन-रोड कीमत के अनुसार खोजें।`
          : `Filter by displacement (cc), body style, mileage, and on-road price in ${currentCity.name}.`
      }
      items={items}
      brands={brands}
      mode="BIKE"
      topAd={topAd}
      inlineAd={inlineAd}
      bottomAd={bottomAd}
      pagePath="/new-bikes"
      citySlug={currentCity.slug}
    />
  );
}

