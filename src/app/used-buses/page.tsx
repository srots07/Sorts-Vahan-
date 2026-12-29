import { pageMeta } from "@/lib/seo";
import type { Metadata } from "next";
import { getUsedPageData } from "@/lib/used-listings";
import { UsedVehiclesClient } from "@/components/UsedVehiclesClient";

export const revalidate = 3600;

export const metadata: Metadata = pageMeta({
  title: "Used Buses for Sale in India",
  description: "Browse pre-owned school, staff, city and intercity buses across India with seating capacity, mileage, condition details and verified pricing.",
  path: "/used-buses",
});

export default async function UsedBusesPage() {
  const { currentCity, features, listings, options } = await getUsedPageData("BUS");

  return (
    <UsedVehiclesClient
      title={`Used Buses in ${currentCity.name}`}
      subtitle="Browse pre-owned school, staff, city and intercity buses or list yours."
      vehicleType="BUS"
      initialListings={listings}
      filterOptions={options}
      defaultCity={currentCity.name}
      defaultState={currentCity.state}
      publicUploads={features.usedMarketplace && features.usedPublicUploads}
      marketplaceEnabled={features.usedMarketplace}
    />
  );
}
