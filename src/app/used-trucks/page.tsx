import { pageMeta } from "@/lib/seo";
import type { Metadata } from "next";
import { getUsedPageData } from "@/lib/used-listings";
import { UsedVehiclesClient } from "@/components/UsedVehiclesClient";

export const revalidate = 60;

export const metadata: Metadata = pageMeta({
  title: "Used Commercial Trucks, Pickups & Tippers",
  description: "Browse verified pre-owned commercial trucks, mini trucks, pickups, tippers and trailers across India with payload specs and fair pricing.",
  path: "/used-trucks",
});

export default async function UsedTrucksPage() {
  const { currentCity, features, listings, options } = await getUsedPageData("TRUCK");

  return (
    <UsedVehiclesClient
      title={`Used Commercial Trucks in ${currentCity.name}`}
      subtitle="Browse verified pre-owned pickups, mini trucks, tippers, and haulage trucks or list yours."
      vehicleType="TRUCK"
      initialListings={listings}
      filterOptions={options}
      defaultCity={currentCity.name}
      defaultState={currentCity.state}
      publicUploads={features.usedMarketplace && features.usedPublicUploads}
      marketplaceEnabled={features.usedMarketplace}
    />
  );
}
