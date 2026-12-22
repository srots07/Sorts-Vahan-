import { pageMeta } from "@/lib/seo";
import type { Metadata } from "next";
import { getListingPageData } from "@/lib/listing-data";
import { getSelectedLocale } from "@/lib/city";
import { ListingClient } from "@/components/ListingClient";

export const revalidate = 60;

export const metadata: Metadata = pageMeta({
  title: "New Buses: School, City & Electric Prices",
  description: "Compare new school buses, staff buses, city buses, intercity coaches and electric buses in India with seating capacity, specs and prices.",
  path: "/new-buses",
});

export default async function NewBusesPage() {
  const [{ items, brands, currentCity }, locale] = await Promise.all([
    getListingPageData({
      type: "BUS",
      status: "LAUNCHED",
      pagePath: "/new-buses",
    }),
    getSelectedLocale(),
  ]);

  return (
    <ListingClient
      title={locale === "hi" ? `${currentCity.name} में बसें` : `Buses in ${currentCity.name}`}
      subtitle={
        items.length === 0
          ? locale === "hi"
            ? "स्कूल, स्टाफ, सिटी, इंटरसिटी और इलेक्ट्रिक बसें।"
            : "School, staff, city, intercity and electric buses."
          : locale === "hi"
          ? `${currentCity.name} में ${items.length} स्कूल, स्टाफ, सिटी और इंटरसिटी बसों की तुलना करें।`
          : `Compare ${items.length} school, staff, city, intercity and electric buses in ${currentCity.name}.`
      }
      items={items}
      brands={brands}
      mode="BUS"
    />
  );
}
