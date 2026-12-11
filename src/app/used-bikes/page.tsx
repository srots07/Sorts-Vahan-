import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getCitiesAndCurrent } from "@/lib/queries";
import { getSetting } from "@/lib/settings";
import { UsedVehiclesClient } from "@/components/UsedVehiclesClient";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Used Bikes",
  description: "Browse and submit verified used bikes and scooters across India.",
};

export default async function UsedBikesPage() {
  const [{ currentCity }, rows, features] = await Promise.all([
    getCitiesAndCurrent(),
    prisma.usedVehicleListing.findMany({
      where: { type: "BIKE", status: "PUBLISHED" },
      orderBy: { createdAt: "desc" },
      take: 48,
    }),
    getSetting("features"),
  ]);

  return (
    <UsedVehiclesClient
      title={`Used Bikes & Scooters in ${currentCity.name}`}
      subtitle="Browse verified pre-owned motorcycles and scooters or submit an individual or dealer listing."
      vehicleType="BIKE"
      initialListings={features.usedMarketplace ? rows : []}
      defaultCity={currentCity.name}
      defaultState={currentCity.state}
      publicUploads={features.usedMarketplace && features.usedPublicUploads}
      marketplaceEnabled={features.usedMarketplace}
    />
  );
}
