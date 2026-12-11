import type { Metadata } from "next";
import { getCatalogModels } from "@/lib/catalog";
import { STATES } from "@/modules/pricing/location-data";
import { InsuranceComparisonClient } from "@/components/VehicleToolsExtra";

export const metadata: Metadata = { title: "Insurance comparison" };

export default async function InsurancePage() {
  const catalog = await getCatalogModels();
  const variants = catalog.flatMap((model) =>
    model.variants.map((variant) => ({
      id: variant.id,
      label: `${model.brand.name} ${model.name}`,
    }))
  ).slice(0, 500);
  return (
    <div className="container-sv py-8 space-y-6">
      <div><span className="text-xs font-bold uppercase text-cobalt">Insurance</span><h1 className="mt-1 font-display text-3xl font-extrabold">Compare insurance plans</h1></div>
      <InsuranceComparisonClient
        variants={variants}
        states={STATES.map((state) => ({ code: state.code, name: state.name }))}
      />
    </div>
  );
}
