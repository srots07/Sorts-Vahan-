import { pageMeta } from "@/lib/seo";
import type { Metadata } from "next";
import { ServiceCostClient } from "@/components/VehicleToolsExtra";

export const metadata: Metadata = pageMeta({
  title: "Vehicle Service Cost Estimates",
  description: "Estimate scheduled service and maintenance costs for your vehicle.",
  path: "/service-cost",
});

export default async function ServiceCostPage() {
  return (
    <div className="container-sv py-8 space-y-6">
      <div><span className="text-xs font-bold uppercase text-cobalt">Ownership costs</span><h1 className="mt-1 font-display text-3xl font-extrabold">Estimate vehicle service cost</h1></div>
      <ServiceCostClient />
    </div>
  );
}
