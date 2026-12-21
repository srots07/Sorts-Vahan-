import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { getListingPageData } from "@/lib/listing-data";
import { getSelectedLocale } from "@/lib/city";
import { ListingClient } from "@/components/ListingClient";

export const revalidate = 60;

export const metadata: Metadata = pageMeta({
  title: "Scooters in India: Prices, Mileage & Electric Range",
  description: "Compare petrol and electric scooters in India by on-road price, mileage, range and features.",
  path: "/scooters",
});

export default async function ScootersPage() {
  const [{ items, brands, topAd, inlineAd, bottomAd, currentCity }, locale] = await Promise.all([
    getListingPageData({
      type: "BIKE",
      onlyScooters: true,
      pagePath: "/scooters",
    }),
    getSelectedLocale(),
  ]);

  return (
    <ListingClient
      title={locale === "hi" ? `${currentCity.name} में स्कूटर और मैक्सी-स्कूटर` : `Scooters & Maxi-Scooters in ${currentCity.name}`}
      subtitle={
        locale === "hi"
          ? "शहर के अनुसार ऑन-रोड कीमतों के साथ पेट्रोल और इलेक्ट्रिक स्कूटर।"
          : "Petrol and electric scooters with city-wise on-road pricing."
      }
      items={items}
      brands={brands}
      mode="BIKE"
      topAd={topAd}
      inlineAd={inlineAd}
      bottomAd={bottomAd}
      pagePath="/scooters"
      citySlug={currentCity.slug}
    />
  );
}

