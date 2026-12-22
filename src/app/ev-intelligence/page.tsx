import { pageMeta } from "@/lib/seo";
import type { Metadata } from "next";
import { EvIntelligenceClient } from "@/components/VehicleTools";

export const metadata: Metadata = pageMeta({
  title: "EV Intelligence: Subsidy, Range & Running Cost",
  description: "Plan electric vehicle ownership in India: check state and central EV subsidies, per-km running costs, charging expenses and real-world range.",
  path: "/ev-intelligence",
});

export default async function EvIntelligencePage() {
  return (
    <div className="container-sv py-8 space-y-6">
      <div><span className="text-xs font-bold uppercase text-cobalt">EV intelligence</span><h1 className="mt-1 font-display text-3xl font-extrabold">Plan your EV ownership</h1></div>
      <EvIntelligenceClient />
    </div>
  );
}
