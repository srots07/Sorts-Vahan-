import type { Metadata } from "next";
import { ComingSoon } from "@/components/lookup/ComingSoon";

export const metadata: Metadata = { title: "Vehicle check", robots: { index: false } };

export default function VehicleCheckPage() {
  return <ComingSoon title="Vehicle check" site={{ href: "https://parivahan.gov.in/", name: "Parivahan" }} />;
}
