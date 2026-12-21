import type { Metadata } from "next";
import { BUDGETS, pageMeta } from "@/lib/seo";
import { getBrandUrl } from "@/lib/utils";
import { getCatalogModels } from "@/lib/catalog";
import { notFound } from "next/navigation";
import { getBrandBySlug } from "@/lib/catalog";
import { getListingPageData } from "@/lib/listing-data";
import { ListingClient } from "@/components/ListingClient";
import { SmartImage } from "@/components/SmartImage";
import { brandSells } from "@/modules/catalog/brand-types";

export const revalidate = 60;

type VehicleKind = "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS";
const BRAND_LABEL: Record<VehicleKind, string> = { CAR: "Cars", BIKE: "Bikes & Scooters", TRUCK: "Trucks", AUTO: "Auto Rickshaws", BUS: "Buses" };

/** Brand + vehicle type for /tata-cars, /honda-bikes etc., or null when the segment is not a brand page. */
async function resolveBrandSegment(segment: string) {
  const suffix = segment.match(/-(cars|bikes|trucks|autos|buses)$/)?.[1];
  if (!suffix) return null;
  const type: VehicleKind = suffix === "cars" ? "CAR" : suffix === "trucks" ? "TRUCK" : suffix === "autos" ? "AUTO" : suffix === "buses" ? "BUS" : "BIKE";
  const fits = (b: { types: string[] } | null) => brandSells(b, type);
  // Some brands' own slug already ends in -bikes (e.g. "honda-bikes" = Honda Two-Wheelers, separate from the
  // "honda" car brand). /honda-bikes must show that brand, not Honda cars with zero bikes.
  const stripped = await getBrandBySlug(segment.slice(0, -(suffix.length + 1)));
  const whole = fits(stripped) ? null : await getBrandBySlug(segment);
  const brand = fits(whole) ? whole : stripped;
  return brand ? { brand, type } : null;
}

export async function generateMetadata({ params }: { params: Promise<{ segment: string }> }): Promise<Metadata> {
  const { segment } = await params;
  const models = (await getCatalogModels()).filter((m) => !m.isSample);

  const under = segment.match(/^(cars|bikes)-under-(\d+)-lakh$/);
  if (under) {
    const type = under[1] === "cars" ? "CAR" : "BIKE";
    const lakhs = Number(under[2]);
    const hasResults = models.some(
      (m) => m.type === type && m.status === "LAUNCHED" && m.variants.some((v) => v.exShowroomPrice > 0 && v.exShowroomPrice <= lakhs * 100000),
    );
    return pageMeta({
      title: `Best ${type === "CAR" ? "Cars" : "Bikes"} Under ₹${lakhs} Lakh in India`,
      description: `${type === "CAR" ? "Cars" : "Bikes and scooters"} priced under ₹${lakhs} Lakh ex-showroom, with variants, specs and on-road prices.`,
      path: `/${segment}`,
      // Any number resolves here; only the listed bands are worth indexing.
      noindex: !hasResults || !BUDGETS[type].includes(lakhs),
    });
  }

  const resolved = await resolveBrandSegment(segment);
  if (!resolved) return {};
  const { brand, type } = resolved;
  return pageMeta({
    title: `${brand.name} ${BRAND_LABEL[type]}: Models & On-Road Prices`,
    description: `All ${brand.name} ${BRAND_LABEL[type].toLowerCase()} in India with on-road prices, variants and specifications.`,
    path: getBrandUrl(type, brand.slug),
    noindex: !models.some((m) => m.brand.slug === brand.slug && m.type === type),
  });
}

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
  const resolved = await resolveBrandSegment(segment);
  if (!resolved) notFound();
  const { brand, type } = resolved;
  const brandSlug = brand.slug;

  const { items, brands, topAd, inlineAd, bottomAd, currentCity } = await getListingPageData({
    type,
    brandSlug,
    pagePath: `/${segment}`,
  });

  return (
    <div>
      <ListingClient
        lead={
          // White tile (as on the home brand grid) keeps transparent or dark logos legible in dark mode.
          <span className="w-16 h-16 rounded-[14px] bg-white border border-border p-2 flex items-center justify-center shrink-0">
            <SmartImage logo width={128} height={128} src={brand.logo} alt={brand.name} className="max-h-full w-auto object-contain" />
          </span>
        }
        title={`${brand.name} ${type === "CAR" ? "Cars" : type === "TRUCK" ? "Commercial Trucks" : type === "AUTO" ? "Autos & 3-Wheelers" : type === "BUS" ? "Buses" : "Bikes & Scooters"} in ${currentCity.name}`}
        subtitle={[`All ${items.length} models with live on-road prices.`, brand.about].filter(Boolean).join(" ")}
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

