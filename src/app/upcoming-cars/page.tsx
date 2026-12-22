import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { getListingPageData } from "@/lib/listing-data";
import { ListingClient } from "@/components/ListingClient";

export const revalidate = 60;

export const metadata: Metadata = pageMeta({
  title: "Upcoming Cars in India: Price & Launch",
  description: "Track upcoming car launches in India with expected ex-showroom prices, launch timelines, powertrain options, key specs and early details.",
  path: "/upcoming-cars",
});

export default async function UpcomingCarsPage() {
  const { items, brands } = await getListingPageData({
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
    />
  );
}

