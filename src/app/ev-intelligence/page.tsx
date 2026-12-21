import { pageMeta } from "@/lib/seo";
import type { Metadata } from "next";
import { EvIntelligenceClient } from "@/components/VehicleTools";

export const metadata: Metadata = pageMeta({
  title: "EV Intelligence: Subsidy, Range & Running Cost",
  description: "Plan EV ownership: check subsidies, running costs and range before buying an electric vehicle.",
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
