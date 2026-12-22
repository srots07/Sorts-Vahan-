import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { getListingPageData } from "@/lib/listing-data";
import { ListingClient } from "@/components/ListingClient";

export const revalidate = 60;

export const metadata: Metadata = pageMeta({
  title: "Upcoming Bikes in India: Price & Launch",
  description: "Track upcoming motorcycle and scooter launches in India with expected ex-showroom prices, launch dates, engine specs and EV range details.",
  path: "/upcoming-bikes",
});

export default async function UpcomingBikesPage() {
  const { items, brands } = await getListingPageData({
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
    />
  );
}

