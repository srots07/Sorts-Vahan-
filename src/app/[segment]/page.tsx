import { notFound } from "next/navigation";
import { getBrandBySlug } from "@/lib/catalog";
import { getListingPageData } from "@/lib/listing-data";
import { ListingClient } from "@/components/ListingClient";
import { SmartImage } from "@/components/SmartImage";
import { brandSells } from "@/modules/catalog/brand-types";

export const revalidate = 60;

export default async function SegmentPage({
  params,
}: {
  params: Promise<{ segment: string }>;
}) {
  const { segment } = await params;

  // Programmatic SEO: /cars-under-10-lakh or /bikes-under-2-lakh
  const underMatch = segment.match(/^(cars|bikes)-under-(\d+)-lakh$/);
  if (underMatch) {
    const type = underMatch[1] === "cars" ? "CAR" : "BIKE";
    const lakhs = Number(underMatch[2]);
    const maxBudget = lakhs * 100000;
    const { items, brands, topAd, inlineAd, bottomAd, currentCity } = await getListingPageData({
      type,
      status: "LAUNCHED",
      pagePath: `/${segment}`,
    });
    // Unpriced models can't be "under ₹X lakh": leave them out.
    const filtered = items.filter((i) => i.priced && i.exMin <= maxBudget);
    return (
      <ListingClient
        title={`Best ${type === "CAR" ? "Cars" : "Bikes"} Under ₹${lakhs} Lakh in ${currentCity.name}`}
        subtitle={`Explore ${filtered.length} ${type === "CAR" ? "cars" : "bikes"} priced under ₹${lakhs} Lakh ex-showroom.`}
        items={filtered}
        brands={brands}
        mode={type}
        topAd={topAd}
      inlineAd={inlineAd}
      bottomAd={bottomAd}
        pagePath={`/${segment}`}
        citySlug={currentCity.slug}
        initialMaxBudget={maxBudget}
      />
    );
  }

  // Brand page: /tata-cars, /royal-enfield-bikes, /tata-trucks, or /bajaj-autos
  const isCar = segment.endsWith("-cars");
  const isBike = segment.endsWith("-bikes");
  const isTruck = segment.endsWith("-trucks");
  const isAuto = segment.endsWith("-autos");
  if (!isCar && !isBike && !isTruck && !isAuto) notFound();

  const strippedSlug = segment.replace(/-(cars|bikes|trucks|autos)$/, "");
  const type = isCar ? "CAR" : isTruck ? "TRUCK" : isAuto ? "AUTO" : "BIKE";
  const fits = (b: { types: string[] } | null) => brandSells(b, type);

  // Some brands' own slug already ends in -bikes (e.g. "honda-bikes" = Honda Two-Wheelers, separate from the
  // "honda" car brand). /honda-bikes must show that brand, not Honda cars with zero bikes.
  const stripped = await getBrandBySlug(strippedSlug);
  const whole = fits(stripped) ? null : await getBrandBySlug(segment);
  const brand = fits(whole) ? whole : stripped;
  if (!brand) notFound();
  const brandSlug = brand.slug;

  const { items, brands, topAd, inlineAd, bottomAd, currentCity } = await getListingPageData({
    type,
    brandSlug,
    pagePath: `/${segment}`,
  });

  return (
    <div>
      <div className="mx-auto max-w-7xl px-4 pt-8">
        <div className="rounded-[14px] border border-border bg-surface p-6 flex flex-col sm:flex-row items-start sm:items-center gap-5">
          {/* White tile (as on the home brand grid) keeps real, transparent or dark logos legible in dark mode */}
          <span className="w-16 h-16 rounded-2xl bg-white border border-border p-2 flex items-center justify-center shrink-0">
            <SmartImage logo width={128} height={128} src={brand.logo} alt={brand.name} className="max-h-full w-auto object-contain" />
          </span>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-coral">{brand.country}</div>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl mt-0.5">
              {brand.name}{" "}
              {type === "CAR"
                ? "Cars"
                : type === "TRUCK"
                  ? "Commercial Trucks"
                  : type === "AUTO"
                    ? "Autos & 3-Wheelers"
                    : "Bikes & Scooters"}
            </h1>
            <p className="text-sm text-muted mt-1">{brand.about}</p>
          </div>
        </div>
      </div>

      <ListingClient
        title={`${brand.name} Models in ${currentCity.name}`}
        subtitle={`All ${items.length} ${brand.name} models with live on-road prices.`}
        items={items}
        brands={brands}
        mode={type}
        topAd={topAd}
      inlineAd={inlineAd}
      bottomAd={bottomAd}
        pagePath={`/${segment}`}
        citySlug={currentCity.slug}
      />
    </div>
  );
}

