import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { getCatalogModels } from "@/lib/catalog";
import { Scale, ArrowRight } from "lucide-react";
import { CompareLandingBuilder } from "@/components/CompareModelPicker";

export const metadata: Metadata = pageMeta({
  title: "Compare Cars, Bikes, Trucks & Buses",
  description: "Compare cars, bikes, trucks, autos and buses side by side on on-road price, mileage, engine, dimensions, safety and features before you buy.",
  path: "/compare",
});

export default async function CompareLandingPage() {
  const catalog = await getCatalogModels();
  const launched = catalog.filter((m) => m.status === "LAUNCHED");
  const cars = launched.filter((m) => m.type === "CAR").slice(0, 12);
  const bikes = launched.filter((m) => m.type === "BIKE").slice(0, 12);
  const trucks = launched.filter((m) => m.type === "TRUCK").slice(0, 12);
  const autos = launched.filter((m) => m.type === "AUTO").slice(0, 12);

  const buses = launched.filter((m) => m.type === "BUS").slice(0, 12);

  // Build live popular duels dynamically from launched cars & bikes so both Cars and Bikes always appear.
  const evCars = cars.filter((c) => c.fuels.some((f) => f.toLowerCase() === "electric"));
  const iceSuvs = cars.filter((c) => c.bodyType.toLowerCase().includes("suv") && !c.fuels.every((f) => f.toLowerCase() === "electric"));
  const hatchSedans = cars.filter((c) => /hatchback|sedan/i.test(c.bodyType));
  const motorcycles = bikes.filter((b) => !b.bodyType.toLowerCase().includes("scooter"));
  const scooters = bikes.filter((b) => b.bodyType.toLowerCase().includes("scooter"));

  const makeDuel = (tag: string, list: typeof launched, count = 3) => {
    const picked = list.slice(0, count);
    return {
      tag,
      title: picked.map((m) => `${m.brand.name} ${m.name}`).join(" vs "),
      href: `/compare/${picked.map((m) => `${m.brand.slug}-${m.slug}`).join("-vs-")}`,
      ok: picked.length >= 2,
    };
  };

  const presets = [
    makeDuel("Popular SUVs", iceSuvs.length >= 2 ? iceSuvs : cars, 3),
    makeDuel("Hatchbacks & Sedans", hatchSedans.length >= 2 ? hatchSedans : cars.slice(2), 2),
    makeDuel("Electric Cars", evCars, 2),
    makeDuel("Popular Motorcycles", motorcycles.length >= 2 ? motorcycles : bikes, 3),
    makeDuel("Popular Scooters", scooters, 2),
    makeDuel("Popular Commercial Trucks", trucks, 3),
    makeDuel("Popular Auto & EV 3-Wheelers", autos, 3),
    makeDuel("Popular Buses", buses, 3),
  ].filter((p) => p.ok);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 space-y-10">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-cobalt">
          <Scale className="w-4 h-4" /> Side-by-Side Comparison
        </span>
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl mt-1">Compare Cars or Bikes</h1>
        <p className="text-sm text-muted mt-1">
          Use the &ldquo;+ Compare&rdquo; button on any vehicle card to compare up to 4 models, or pick a popular duel below.
        </p>
      </div>

      <CompareLandingBuilder
        options={catalog.map((m) => ({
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
        }))}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {presets.map((p) => (
          <Link
            key={p.href}
            href={p.href}
            className="rounded-[14px] border border-border bg-surface p-5 hover:border-cobalt transition flex items-center justify-between gap-4"
          >
            <div>
              <span className="text-xs font-bold uppercase text-coral">{p.tag}</span>
              <h2 className="font-display font-bold text-lg mt-1">{p.title}</h2>
            </div>
            <ArrowRight className="w-5 h-5 text-cobalt shrink-0" />
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-[14px] border border-border bg-surface p-6 space-y-3">
          <h3 className="font-display font-bold text-lg">Quick Car Pairs</h3>
          <div className="flex flex-wrap gap-2">
            {cars.length > 1 && cars.slice(0, 6).map((c, idx, list) => {
              const rival = list[(idx + 1) % list.length];
              return (
                <Link
                  key={c.id}
                  href={`/compare/${c.brand.slug}-${c.slug}-vs-${rival.brand.slug}-${rival.slug}`}
                  className="rounded-lg bg-surface-2 hover:bg-cobalt hover:text-white px-3 py-2 text-xs font-semibold transition"
                >
                  {c.name} vs {rival.name}
                </Link>
              );
            })}
          </div>
        </div>

        <div className="rounded-[14px] border border-border bg-surface p-6 space-y-3">
          <h3 className="font-display font-bold text-lg">Quick Bike Pairs</h3>
          <div className="flex flex-wrap gap-2">
            {bikes.length > 1 && bikes.slice(0, 6).map((b, idx, list) => {
              const rival = list[(idx + 1) % list.length];
              return (
                <Link
                  key={b.id}
                  href={`/compare/${b.brand.slug}-${b.slug}-vs-${rival.brand.slug}-${rival.slug}`}
                  className="rounded-lg bg-surface-2 hover:bg-coral hover:text-white px-3 py-2 text-xs font-semibold transition"
                >
                  {b.name} vs {rival.name}
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

