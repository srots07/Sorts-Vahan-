import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { getListingPageData } from "@/lib/listing-data";
import { getSelectedLocale } from "@/lib/city";
import { ListingClient } from "@/components/ListingClient";

export const revalidate = 60;

export const metadata: Metadata = pageMeta({
  title: "New Trucks in India: Prices, Payload & Specs",
  description: "Compare new commercial trucks, pickups, tippers and trailers in India by price, payload and mileage.",
  path: "/new-trucks",
});

export default async function NewTrucksPage() {
  const [{ items, brands, topAd, inlineAd, bottomAd, currentCity }, locale] = await Promise.all([
    getListingPageData({
      type: "TRUCK",
      status: "LAUNCHED",
      pagePath: "/new-trucks",
    }),
    getSelectedLocale(),
  ]);

  const priced = items.filter((i) => i.priced).length;

  return (
    <ListingClient
      title={locale === "hi" ? `${currentCity.name} में कमर्शियल ट्रक` : `Commercial Trucks in ${currentCity.name}`}
      subtitle={
        locale === "hi"
          ? `${currentCity.name} में ${items.length} मिनी ट्रक, पिकअप और भारी ट्रकों की तुलना करें।`
          : priced === items.length
            ? `Compare ${items.length} mini trucks, pickups, I&LCVs, and heavy-duty trucks in ${currentCity.name}.`
            : `Compare ${items.length} commercial trucks in ${currentCity.name}.`
      }
      items={items}
      brands={brands}
      mode="TRUCK"
      topAd={topAd}
      inlineAd={inlineAd}
      bottomAd={bottomAd}
      pagePath="/new-trucks"
      citySlug={currentCity.slug}
    />
  );
}
