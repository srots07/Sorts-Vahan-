import type { Metadata } from "next";
import { fitDescription, pageMeta } from "@/lib/seo";
import Link from "next/link";
import { getActiveBrands, getBrandBySlug, getCities, getDealers } from "@/lib/catalog";
import { MapPin, Phone, Clock } from "lucide-react";

export async function generateMetadata({ params }: { params: Promise<{ brand: string; city: string }> }): Promise<Metadata> {
  const { brand: brandSlug, city: citySlug } = await params;
  const [brand, cities, dealers] = await Promise.all([getBrandBySlug(brandSlug), getCities(), getDealers()]);
  const city = cities.find((c) => c.slug === citySlug);
  if (!brand || !city) return { robots: { index: false, follow: true } };
  return pageMeta({
    title: `${brand.name} Showrooms & Dealers in ${city.name}`,
    description: fitDescription(
      `${brand.name} dealers in ${city.name} with addresses, phone numbers and opening hours.`,
      "Find a showroom near you and check on-road prices before you visit.",
    ),
    path: `/dealers/${brand.slug}/${city.slug}`,
    noindex: !dealers.some((d) => d.brandId === brand.id && d.cityId === city.id),
  });
}

export default async function DealersPage({
  params,
}: {
  params: Promise<{ brand: string; city: string }>;
}) {
  const { brand: brandSlug, city: citySlug } = await params;

  const [brand, cities, activeBrands, allDealers] = await Promise.all([
    getBrandBySlug(brandSlug),
    getCities(),
    getActiveBrands(),
    getDealers(),
  ]);
  const city = cities.find((c) => c.slug === citySlug) ?? null;
  const allCities = [...cities].sort((a, b) => a.name.localeCompare(b.name));
  const allBrands = activeBrands.slice(0, 15);
  const brandNameById = new Map(activeBrands.map((b) => [b.id, b.name]));
  if (brand) brandNameById.set(brand.id, brand.name);

  const dealers = allDealers
    .filter((d) => (!brand || d.brandId === brand.id) && (!city || d.cityId === city.id))
    .map((d) => ({ ...d, brand: { name: brandNameById.get(d.brandId) ?? "" } }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      <div>
        <h1 className="font-display font-extrabold text-3xl">
          {brand?.name || "Authorized"} Showrooms in {city?.name || "India"}
        </h1>
        <p className="text-sm text-muted mt-1">Verified sales &amp; service outlets with contact details and hours.</p>
      </div>

      <div className="flex flex-wrap gap-2 text-xs">
        {allCities.map((c) => (
          <Link
            key={c.id}
            href={`/dealers/${brandSlug}/${c.slug}`}
            className={`rounded-full px-3 py-1.5 font-semibold ${
              c.slug === citySlug ? "bg-cobalt text-white" : "bg-surface border border-border"
            }`}
          >
            {c.name}
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {dealers.length === 0 ? (
          <div className="col-span-full rounded-[14px] border border-border bg-surface p-8 text-center text-sm text-muted">
            No direct listings for {brand?.name} in {city?.name} yet. Try another city or brand below.
          </div>
        ) : (
          dealers.map((d) => (
            <div key={d.id} className="rounded-[14px] border border-border bg-surface p-5 space-y-2.5">
              <span className="text-xs font-bold uppercase text-coral">{d.brand.name}</span>
              <h2 className="font-display font-bold text-lg">{d.name}</h2>
              <p className="text-xs text-muted flex items-start gap-1.5">
                <MapPin className="w-4 h-4 text-cobalt shrink-0 mt-0.5" />
                <span>{d.address}</span>
              </p>
              <p className="text-xs flex items-center gap-1.5 font-semibold">
                <Phone className="w-3.5 h-3.5 text-success" /> {d.phone}
              </p>
              <p className="text-xs text-muted flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" /> {d.hours}
              </p>
            </div>
          ))
        )}
      </div>

      <div className="pt-4 border-t border-border">
        <div className="text-xs font-bold uppercase text-muted mb-2">Switch Brand</div>
        <div className="flex flex-wrap gap-2">
          {allBrands.map((b) => (
            <Link
              key={b.id}
              href={`/dealers/${b.slug}/${citySlug}`}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                b.slug === brandSlug ? "bg-coral text-white" : "bg-surface-2"
              }`}
            >
              {b.name}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

