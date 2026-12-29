import { pageMeta } from "@/lib/seo";
import type { Metadata } from "next";
import { getUsedPageData } from "@/lib/used-listings";
import { UsedVehiclesClient } from "@/components/UsedVehiclesClient";

export const revalidate = 3600;

export const metadata: Metadata = pageMeta({
  title: "Used Cars for Sale in India",
  description: "Browse and submit verified used cars across India with transparent pricing, inspection details, ownership history and direct seller contacts.",
  path: "/used-cars",
});

export default async function UsedCarsPage() {
  const { currentCity, features, listings, options } = await getUsedPageData("CAR");

  return (
    <UsedVehiclesClient
      title={`Used Cars in ${currentCity.name}`}
      subtitle="Browse verified pre-owned cars or submit an individual or dealer listing."
      vehicleType="CAR"
      initialListings={listings}
      filterOptions={options}
      defaultCity={currentCity.name}
      defaultState={currentCity.state}
      publicUploads={features.usedMarketplace && features.usedPublicUploads}
      marketplaceEnabled={features.usedMarketplace}
    />
  );
}
