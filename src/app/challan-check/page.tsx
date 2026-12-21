import type { Metadata } from "next";
import { ComingSoon } from "@/components/lookup/ComingSoon";

export const metadata: Metadata = { title: "Challan check", robots: { index: false } };

export default function ChallanCheckPage() {
  return <ComingSoon title="All India challan check" site={{ href: "https://echallan.parivahan.nic.in/challan/challan-services", name: "e-Challan" }} />;
}
