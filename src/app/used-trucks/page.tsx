import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getCitiesAndCurrent } from "@/lib/queries";
import { UsedVehiclesClient } from "@/components/UsedVehiclesClient";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Used Commercial Trucks, Pickups & Tippers",
  description: "Browse verified pre-owned trucks, mini trucks, pickups, tippers, and trailers across India.",
};

export default async function UsedTrucksPage() {
  const [{ currentCity }, rows] = await Promise.all([
    getCitiesAndCurrent(),
    prisma.usedVehicleListing.findMany({
      where: { type: "TRUCK", status: "PUBLISHED" },
      orderBy: { createdAt: "desc" },
      take: 48,
    }),
  ]);

  return (
    <UsedVehiclesClient
      title={`Used Commercial Trucks in ${currentCity.name}`}
      subtitle="Browse verified pre-owned pickups, mini trucks, tippers, and haulage trucks or list yours."
      vehicleType="TRUCK"
      initialListings={rows}
      defaultCity={currentCity.name}
      defaultState={currentCity.state}
    />
  );
}

