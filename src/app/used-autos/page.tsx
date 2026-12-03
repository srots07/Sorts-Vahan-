import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getCitiesAndCurrent } from "@/lib/queries";
import { UsedVehiclesClient } from "@/components/UsedVehiclesClient";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Used Auto Rickshaws & 3-Wheelers",
  description: "Browse verified pre-owned auto rickshaws, cargo 3-wheelers, and EV autos across India.",
};

export default async function UsedAutosPage() {
  const [{ currentCity }, rows] = await Promise.all([
    getCitiesAndCurrent(),
    prisma.usedVehicleListing.findMany({
      where: { type: "AUTO", status: "PUBLISHED" },
      orderBy: { createdAt: "desc" },
      take: 48,
    }),
  ]);

  return (
    <UsedVehiclesClient
      title={`Used Auto (3-Wheelers) in ${currentCity.name}`}
      subtitle="Browse verified pre-owned passenger autos, goods carriers, and EV 3-wheelers or list yours."
      vehicleType="AUTO"
      initialListings={rows}
      defaultCity={currentCity.name}
      defaultState={currentCity.state}
    />
  );
}

