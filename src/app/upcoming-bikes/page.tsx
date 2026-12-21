import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { getListingPageData } from "@/lib/listing-data";
import { ListingClient } from "@/components/ListingClient";

export const revalidate = 60;

export const metadata: Metadata = pageMeta({
  title: "Upcoming Bikes in India: Expected Price & Launch Date",
  description: "Upcoming motorcycle and scooter launches in India with expected prices and launch timelines.",
  path: "/upcoming-bikes",
});

export default async function UpcomingBikesPage() {
  const { items, brands, topAd, inlineAd, bottomAd, currentCity } = await getListingPageData({
    type: "BIKE",
    status: "UPCOMING",
    pagePath: "/upcoming-bikes",
  });

  return (
    <ListingClient
      title="Upcoming Bikes & Scooters in India"
      subtitle="Upcoming motorcycles, adventure tourers, and electric two-wheelers."
      items={items}
      brands={brands}
      mode="BIKE"
      topAd={topAd}
      inlineAd={inlineAd}
      bottomAd={bottomAd}
      pagePath="/upcoming-bikes"
      citySlug={currentCity.slug}
    />
  );
}

