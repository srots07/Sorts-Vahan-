import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { getListingPageData } from "@/lib/listing-data";
import { getSelectedLocale } from "@/lib/city";
import { ListingClient } from "@/components/ListingClient";

export const revalidate = 60;

export const metadata: Metadata = pageMeta({
  title: "New Cars in India: Prices, Variants & Offers",
  description: "Browse new cars in India with city-wise on-road prices, variants, colours, specifications and dealer offers.",
  path: "/new-cars",
});

export default async function NewCarsPage() {
  const [{ items, brands, topAd, inlineAd, bottomAd, currentCity }, locale] = await Promise.all([
    getListingPageData({
      type: "CAR",
      status: "LAUNCHED",
      pagePath: "/new-cars",
    }),
    getSelectedLocale(),
  ]);

  const priced = items.filter((i) => i.priced).length;

  return (
    <ListingClient
      title={locale === "hi" ? `${currentCity.name} में नई कारें` : `New Cars in ${currentCity.name}`}
      subtitle={
        locale === "hi"
          ? `${currentCity.name} में लाइव ऑन-रोड कीमतों के साथ ${items.length} नई कारों की तुलना करें।`
          : priced === items.length
            ? `Compare ${items.length} new cars with live on-road prices in ${currentCity.name}.`
            : `Compare ${items.length} new cars in ${currentCity.name}${priced ? ` (${priced} with on-road prices; more coming soon)` : " (prices coming soon)"}.`
      }
      items={items}
      brands={brands}
      mode="CAR"
      topAd={topAd}
      inlineAd={inlineAd}
      bottomAd={bottomAd}
      pagePath="/new-cars"
      citySlug={currentCity.slug}
    />
  );
}

