import { pageMeta } from "@/lib/seo";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getListingPageData } from "@/lib/listing-data";
import { COMMERCIAL_CATEGORIES, type CommercialCategorySlug } from "@/lib/commercial-categories";
import { ListingClient } from "@/components/ListingClient";

export const revalidate = 60;

const AUTO_SLUGS: CommercialCategorySlug[] = ["passenger", "goods-carrier", "electric"];

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }): Promise<Metadata> {
  const { category } = await params;
  const cat = COMMERCIAL_CATEGORIES[category as CommercialCategorySlug];
  if (!cat || !AUTO_SLUGS.includes(cat.slug)) return {};
  return pageMeta({
    title: `${cat.label}: Prices, Specs & Range`,
    description: cat.descriptionTemplate.replace("{city}", "India"),
    path: `/new-autos/${cat.slug}`,
  });
}

export default async function AutoCategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  const cat = COMMERCIAL_CATEGORIES[category as CommercialCategorySlug];
  if (!cat || !AUTO_SLUGS.includes(cat.slug)) notFound();

  const { items, brands, topAd, inlineAd, bottomAd, currentCity } = await getListingPageData({
    type: "AUTO",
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
      mode="AUTO"
      topAd={topAd}
      inlineAd={inlineAd}
      bottomAd={bottomAd}
      pagePath={cat.href}
      citySlug={currentCity.slug}
    />
  );
}

