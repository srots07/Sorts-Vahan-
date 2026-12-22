import { pageMeta } from "@/lib/seo";
import type { Metadata } from "next";
import { getUsedPageData } from "@/lib/used-listings";
import { UsedVehiclesClient } from "@/components/UsedVehiclesClient";

export const revalidate = 60;

export const metadata: Metadata = pageMeta({
  title: "Used Bikes & Scooters in India",
  description: "Browse and submit verified used bikes and scooters across India with fair pricing, mileage records, condition checks and seller contacts.",
  path: "/used-bikes",
});

export default async function UsedBikesPage() {
  const { currentCity, features, listings, options } = await getUsedPageData("BIKE");

  return (
    <UsedVehiclesClient
      title={`Used Bikes & Scooters in ${currentCity.name}`}
      subtitle="Browse verified pre-owned motorcycles and scooters or submit an individual or dealer listing."
      vehicleType="BIKE"
      initialListings={listings}
      filterOptions={options}
      defaultCity={currentCity.name}
      defaultState={currentCity.state}
      publicUploads={features.usedMarketplace && features.usedPublicUploads}
      marketplaceEnabled={features.usedMarketplace}
    />
  );
}
