import { vehicleName } from "@/lib/utils";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { notFound } from "next/navigation";
import { getCatalogModels } from "@/lib/catalog";
import { getCitiesAndCurrent, getOnRoadRules, quoteBreakup } from "@/lib/queries";
import { CompareTableClient } from "@/components/CompareTableClient";
import { SaveComparisonButton } from "@/components/SaveComparisonButton";

export async function generateMetadata({ params }: { params: Promise<{ slugs: string }> }): Promise<Metadata> {
  const { slugs } = await params;
  const parts = slugs.split("-vs-").slice(0, 4);
  const models = await getCatalogModels();
  const matched = parts
    .map((p) => models.find((m) => `${m.brand.slug}-${m.slug}` === p || m.slug === p))
    .filter((m): m is NonNullable<typeof m> => Boolean(m));
  if (matched.length < 2) return {};
  const names = matched.map((m) => vehicleName(m.brand.name, m.name)).join(" vs ");
  return pageMeta({
    title: `${names}: Price & Specs Comparison`,
    description: `Compare ${names} on price, mileage, engine, dimensions and features.`,
    path: `/compare/${matched.map((m) => `${m.brand.slug}-${m.slug}`).sort().join("-vs-")}`,
    noindex: matched.some((m) => m.isSample),
  });
}

export default async function CompareSlugsPage({
  params,
}: {
  params: Promise<{ slugs: string }>;
}) {
  const { slugs } = await params;
  const parts = slugs.split("-vs-").slice(0, 4);
  if (parts.length < 2) notFound();

  const [{ currentCity }, rules, allModels] = await Promise.all([
    getCitiesAndCurrent(),
    getOnRoadRules(),
    getCatalogModels(),
  ]);

  const matched = parts
    .map((p) =>
      allModels.find((m) => `${m.brand.slug}-${m.slug}` === p || m.slug === p)
    )
    .filter((m): m is NonNullable<typeof m> => Boolean(m));

  if (matched.length < 2) notFound();

  const vehicles = matched.map((m) => {
    const ex = m.variants[0]?.exShowroomPrice ?? m.expectedPriceMin ?? 0;
    const fuel = m.baseFuel || "Petrol";
    const base = m.variants[0];
    const vSpecs = (base?.specs ?? m.baseSpecs ?? {}) as Record<string, unknown>;
    const onRoad = base
      ? quoteBreakup(
          rules,
          { id: base.id, exShowroomPrice: base.exShowroomPrice, fuel: base.fuel, specs: vSpecs },
          m.type,
          currentCity.stateCode ?? rules.loc.stateCode,
          {
            modelId: m.id,
            cc: Number(vSpecs.engineCc) || null,
            kw: Number(vSpecs.motorKw) || null,
            seating: Number(vSpecs.seating) || null,
            bodyType: m.bodyType,
            gstRatePct: Number(vSpecs.gstRatePct) || null,
            cityId: currentCity.id,
          },
        )
      : null;
    return {
      id: m.id,
      name: m.name,
      slug: m.slug,
      brandName: m.brand.name,
      brandSlug: m.brand.slug,
      brandLogo: m.brand.logo,
      bodyType: m.bodyType,
      type: m.type,
      image: m.image,
      onRoadPrice: onRoad?.onRoadTotal ?? null,
      exShowroomPrice: ex,
      fuel,
      transmission: m.baseTransmission || "Manual",
      expertScore: m.expertScore,
      specs: m.baseSpecs,
    };
  });

  const catalogOptions = allModels.map((m) => ({
    id: m.id,
    name: m.name,
    slug: m.slug,
    brandName: m.brand.name,
    brandSlug: m.brand.slug,
    brandLogo: m.brand.logo,
    bodyType: m.bodyType,
    type: m.type,
    image: m.image,
    exMin: m.variants[0]?.exShowroomPrice ?? m.expectedPriceMin ?? 0,
  }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display font-extrabold text-2xl sm:text-4xl">
          {vehicles.map((v) => `${v.brandName} ${v.name}`).join(" vs ")}
        </h1>
        <SaveComparisonButton slugs={vehicles.map((v) => `${v.brandSlug}-${v.slug}`)} />
      </div>
      <CompareTableClient vehicles={vehicles} cityName={currentCity.name} catalogOptions={catalogOptions} />
    </div>
  );
}

