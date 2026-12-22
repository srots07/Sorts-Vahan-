import { pageMeta } from "@/lib/seo";
import type { Metadata } from "next";
import { ChargingStationClient } from "@/components/VehicleToolsExtra";

export const metadata: Metadata = pageMeta({
  title: "EV Charging Stations in India",
  description: "Find public electric vehicle charging stations near you across India with connector types, charging speeds, availability and route support.",
  path: "/charging-stations",
});

export default async function ChargingStationsPage() {
  return (
    <div className="container-sv py-8 space-y-6">
      <div><span className="text-xs font-bold uppercase text-cobalt">EV services</span><h1 className="mt-1 font-display text-3xl font-extrabold">Find charging stations</h1></div>
      <ChargingStationClient />
    </div>
  );
}
