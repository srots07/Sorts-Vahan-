import Link from "next/link";
import { getCatalogModels } from "@/lib/catalog";
import { Scale, ArrowRight } from "lucide-react";

export default async function CompareLandingPage() {
  const catalog = await getCatalogModels();
  const launched = catalog.filter((m) => m.status === "LAUNCHED");
  const cars = launched.filter((m) => m.type === "CAR").slice(0, 12);
  const bikes = launched.filter((m) => m.type === "BIKE").slice(0, 12);

  const presets = [
    {
      title: "Tata Nexon vs Hyundai Creta vs Kia Seltos",
      href: "/compare/tata-nexon-vs-hyundai-creta-vs-kia-seltos",
      tag: "Top Indian SUVs",
    },
    {
      title: "Mahindra XUV700 vs Tata Harrier",
      href: "/compare/mahindra-xuv700-vs-tata-harrier",
      tag: "Mid-Size SUVs",
    },
    {
      title: "Royal Enfield Classic 350 vs Honda CB350 RS",
      href: "/compare/royal-enfield-classic-350-vs-honda-bikes-cb350-rs",
      tag: "350cc Classics",
    },
    {
      title: "KTM Duke 390 vs Triumph Speed 400 vs Bajaj Pulsar NS400Z",
      href: "/compare/ktm-duke-390-vs-triumph-speed-400-vs-bajaj-pulsar-ns400z",
      tag: "400cc Streetfighters",
    },
  ];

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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {presets.map((p) => (
          <Link
            key={p.href}
            href={p.href}
            className="rounded-[14px] border border-border bg-surface p-5 hover:border-cobalt transition flex items-center justify-between gap-4"
          >
            <div>
              <span className="text-[11px] font-bold uppercase text-coral">{p.tag}</span>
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
            {cars.slice(0, 6).map((c, idx) => {
              const rival = cars[(idx + 1) % 6];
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
            {bikes.slice(0, 6).map((b, idx) => {
              const rival = bikes[(idx + 1) % 6];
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

