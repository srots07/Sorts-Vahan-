import { pageMeta } from "@/lib/seo";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getListingPageData } from "@/lib/listing-data";
import { COMMERCIAL_CATEGORIES, type CommercialCategorySlug } from "@/lib/commercial-categories";
import { ListingClient } from "@/components/ListingClient";

export const revalidate = 60;

const BUS_SLUGS: CommercialCategorySlug[] = ["school-bus", "staff-bus", "city-bus", "coach", "electric-bus", "chassis"];

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }): Promise<Metadata> {
  const { category } = await params;
  const cat = COMMERCIAL_CATEGORIES[category as CommercialCategorySlug];
  if (!cat || !BUS_SLUGS.includes(cat.slug)) return {};
  return pageMeta({
    title: `${cat.label}: Prices, Seating & Specs`,
    description: cat.descriptionTemplate.replace("{city}", "India"),
    path: `/new-buses/${cat.slug}`,
  });
}

export default async function BusCategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  const cat = COMMERCIAL_CATEGORIES[category as CommercialCategorySlug];
  if (!cat || !BUS_SLUGS.includes(cat.slug)) notFound();

  const { items, brands, topAd, inlineAd, bottomAd, currentCity } = await getListingPageData({
    type: "BUS",
    status: "LAUNCHED",
    category: cat,
    pagePath: cat.href,
  });

  return (
    <ListingClient
      title={cat.titleTemplate.replace("{city}", currentCity.name)}
      subtitle={cat.descriptionTemplate.replace("{city}", currentCity.name)}
      items={items}
      brands={brands}
      mode="BUS"
      topAd={topAd}
      inlineAd={inlineAd}
      bottomAd={bottomAd}
      pagePath={cat.href}
      citySlug={currentCity.slug}
    />
  );
}
