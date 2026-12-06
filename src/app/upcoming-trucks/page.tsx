import type { Metadata } from "next";
import { getListingPageData } from "@/lib/listing-data";
import { ListingClient } from "@/components/ListingClient";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Upcoming Commercial Trucks — Expected Launch & Prices",
  description: "Explore upcoming commercial trucks, electric mini trucks, and heavy-duty haulers launching in India.",
};

export default async function UpcomingTrucksPage() {
  const { items, brands, topAd, inlineAd, bottomAd, currentCity } = await getListingPageData({
    type: "TRUCK",
    status: "UPCOMING",
    pagePath: "/upcoming-trucks",
  });

  return (
    <ListingClient
      title={`Upcoming Commercial Trucks in ${currentCity.name}`}
      subtitle={`Track ${items.length} upcoming commercial trucks and electric haulers with expected prices in ${currentCity.name}.`}
      items={items}
      brands={brands}
      mode="TRUCK"
      topAd={topAd}
      inlineAd={inlineAd}
      bottomAd={bottomAd}
      pagePath="/upcoming-trucks"
      citySlug={currentCity.slug}
    />
  );
}

