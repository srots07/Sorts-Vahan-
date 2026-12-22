import { pageMeta } from "@/lib/seo";
import type { Metadata } from "next";
import { getCatalogModels } from "@/lib/catalog";
import { getCitiesAndCurrent } from "@/lib/queries";
import { STATES } from "@/modules/pricing/location-data";
import { InsuranceComparisonClient } from "@/components/VehicleToolsExtra";

export const metadata: Metadata = pageMeta({
  title: "Vehicle Insurance Comparison",
  description: "Estimate and compare comprehensive and third-party car and two-wheeler insurance premiums in India with IDV, add-ons and renewal quotes.",
  path: "/insurance",
});

export default async function InsurancePage() {
  const [catalog, { currentCity }] = await Promise.all([getCatalogModels(), getCitiesAndCurrent()]);
  // One entry per model and fuel: trims are not named here, so listing each would repeat the same label.
  const variants = catalog
    .flatMap((model) => {
      const byFuel = new Map(model.variants.map((v) => [v.fuel, v.id]));
      return [...byFuel].map(([fuel, id]) => ({ id, label: `${model.brand.name} ${model.name} · ${fuel}` }));
    })
    .slice(0, 500);
  return (
    <div className="container-sv py-8 space-y-6">
      <div><span className="text-xs font-bold uppercase text-cobalt">Insurance</span><h1 className="mt-1 font-display text-3xl font-extrabold">Compare insurance plans</h1></div>
      <InsuranceComparisonClient
        variants={variants}
        defaultState={currentCity.stateCode ?? undefined}
        states={STATES.map((state) => ({ code: state.code, name: state.name }))}
      />
    </div>
  );
}
