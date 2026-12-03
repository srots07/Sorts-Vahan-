import type { Metadata } from "next";
import { getListingPageData } from "@/lib/listing-data";
import { COMMERCIAL_CATEGORIES } from "@/lib/commercial-categories";
import { ListingClient } from "@/components/ListingClient";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Auto Rickshaws & 3-Wheelers — Prices, Range & Mileage",
  description: COMMERCIAL_CATEGORIES.autos.descriptionTemplate.replace("{city}", "India"),
};

export default async function NewAutosPage() {
  const cat = COMMERCIAL_CATEGORIES.autos;
  const { items, brands, inlineAd, currentCity } = await getListingPageData({
    type: "AUTO",
    status: "LAUNCHED",
    category: cat,
    pagePath: "/new-autos",
  });

  return (
    <ListingClient
      title={cat.titleTemplate.replace("{city}", currentCity.name)}
      subtitle={cat.descriptionTemplate.replace("{city}", currentCity.name)}
      items={items}
      brands={brands}
      mode="AUTO"
      inlineAd={inlineAd}
      pagePath="/new-autos"
      citySlug={currentCity.slug}
    />
  );
}

