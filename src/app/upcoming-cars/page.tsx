import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { getListingPageData } from "@/lib/listing-data";
import { ListingClient } from "@/components/ListingClient";

export const revalidate = 60;

export const metadata: Metadata = pageMeta({
  title: "Upcoming Cars in India: Expected Price & Launch Date",
  description: "Upcoming car launches in India with expected prices and launch timelines.",
  path: "/upcoming-cars",
});

export default async function UpcomingCarsPage() {
  const { items, brands, topAd, inlineAd, bottomAd, currentCity } = await getListingPageData({
    type: "CAR",
    status: "UPCOMING",
    pagePath: "/upcoming-cars",
  });

  return (
    <ListingClient
      title="Upcoming Cars in India"
      subtitle="Expected prices, launch timelines, and instant launch alerts."
      items={items}
      brands={brands}
      mode="CAR"
      topAd={topAd}
      inlineAd={inlineAd}
      bottomAd={bottomAd}
      pagePath="/upcoming-cars"
      citySlug={currentCity.slug}
    />
  );
}

