import { pageMeta } from "@/lib/seo";
import type { Metadata } from "next";
import { getUsedPageData } from "@/lib/used-listings";
import { UsedVehiclesClient } from "@/components/UsedVehiclesClient";

export const revalidate = 60;

export const metadata: Metadata = pageMeta({
  title: "Used Auto Rickshaws & 3-Wheelers",
  description: "Browse verified pre-owned passenger auto rickshaws, cargo 3-wheelers and electric autos across India with mileage and pricing details.",
  path: "/used-autos",
});

export default async function UsedAutosPage() {
  const { currentCity, features, listings, options } = await getUsedPageData("AUTO");

  return (
    <UsedVehiclesClient
      title={`Used Auto (3-Wheelers) in ${currentCity.name}`}
      subtitle="Browse verified pre-owned passenger autos, goods carriers, and EV 3-wheelers or list yours."
      vehicleType="AUTO"
      initialListings={listings}
      filterOptions={options}
      defaultCity={currentCity.name}
      defaultState={currentCity.state}
      publicUploads={features.usedMarketplace && features.usedPublicUploads}
      marketplaceEnabled={features.usedMarketplace}
    />
  );
}
