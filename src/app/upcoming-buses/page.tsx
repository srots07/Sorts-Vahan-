import { pageMeta } from "@/lib/seo";
import type { Metadata } from "next";
import { getListingPageData } from "@/lib/listing-data";
import { ListingClient } from "@/components/ListingClient";

export const revalidate = 60;

export const metadata: Metadata = pageMeta({
  title: "Upcoming Buses: Expected Launch & Prices",
  description: "Upcoming school, staff, city, intercity and electric buses launching in India.",
  path: "/upcoming-buses",
});

export default async function UpcomingBusesPage() {
  const { items, brands, topAd, inlineAd, bottomAd, currentCity } = await getListingPageData({
    type: "BUS",
    status: "UPCOMING",
    pagePath: "/upcoming-buses",
  });

  return (
    <ListingClient
      title={`Upcoming Buses in ${currentCity.name}`}
      subtitle={`Track ${items.length} upcoming buses and electric buses with expected prices in ${currentCity.name}.`}
      items={items}
      brands={brands}
      mode="BUS"
      topAd={topAd}
      inlineAd={inlineAd}
      bottomAd={bottomAd}
      pagePath="/upcoming-buses"
      citySlug={currentCity.slug}
    />
  );
}
