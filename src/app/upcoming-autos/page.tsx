import { pageMeta } from "@/lib/seo";
import type { Metadata } from "next";
import { getListingPageData } from "@/lib/listing-data";
import { ListingClient } from "@/components/ListingClient";

export const revalidate = 60;

export const metadata: Metadata = pageMeta({
  title: "Upcoming Auto Rickshaws & 3-Wheelers: Expected Prices",
  description: "Upcoming electric auto rickshaws and cargo 3-wheelers launching in India.",
  path: "/upcoming-autos",
});

export default async function UpcomingAutosPage() {
  const { items, brands, topAd, inlineAd, bottomAd, currentCity } = await getListingPageData({
    type: "AUTO",
    status: "UPCOMING",
    pagePath: "/upcoming-autos",
  });

  return (
    <ListingClient
      title={`Upcoming Auto (3-Wheelers) in ${currentCity.name}`}
      subtitle={`Track ${items.length} upcoming passenger and electric cargo 3-wheelers with expected prices in ${currentCity.name}.`}
      items={items}
      brands={brands}
      mode="AUTO"
      topAd={topAd}
      inlineAd={inlineAd}
      bottomAd={bottomAd}
      pagePath="/upcoming-autos"
      citySlug={currentCity.slug}
    />
  );
}

