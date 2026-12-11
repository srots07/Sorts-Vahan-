import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getCitiesAndCurrent } from "@/lib/queries";
import { getSetting } from "@/lib/settings";
import { UsedVehiclesClient } from "@/components/UsedVehiclesClient";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Used Cars",
  description: "Browse and submit verified used cars across India.",
};

export default async function UsedCarsPage() {
  const [{ currentCity }, rows, features] = await Promise.all([
    getCitiesAndCurrent(),
    prisma.usedVehicleListing.findMany({
      where: { type: "CAR", status: "PUBLISHED" },
      orderBy: { createdAt: "desc" },
      take: 48,
    }),
    getSetting("features"),
  ]);

  return (
    <UsedVehiclesClient
      title={`Used Cars in ${currentCity.name}`}
      subtitle="Browse verified pre-owned cars or submit an individual or dealer listing."
      vehicleType="CAR"
      initialListings={features.usedMarketplace ? rows : []}
      defaultCity={currentCity.name}
      defaultState={currentCity.state}
      publicUploads={features.usedMarketplace && features.usedPublicUploads}
      marketplaceEnabled={features.usedMarketplace}
    />
  );
}
