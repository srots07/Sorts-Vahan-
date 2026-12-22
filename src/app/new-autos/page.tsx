import { pageMeta } from "@/lib/seo";
import type { Metadata } from "next";
import { getListingPageData } from "@/lib/listing-data";
import { getSelectedLocale } from "@/lib/city";
import { COMMERCIAL_CATEGORIES } from "@/lib/commercial-categories";
import { ListingClient } from "@/components/ListingClient";

export const revalidate = 60;

export const metadata: Metadata = pageMeta({
  title: "Auto Rickshaws & 3-Wheelers: Prices & Range",
  description: "Compare passenger and cargo auto rickshaws, CNG and electric 3-wheelers in India with city-wise prices, range, payload, mileage and specs.",
  path: "/new-autos",
});

export default async function NewAutosPage() {
  const cat = COMMERCIAL_CATEGORIES.autos;
  const [{ items, brands, currentCity }, locale] = await Promise.all([
    getListingPageData({
      type: "AUTO",
      status: "LAUNCHED",
      category: cat,
      pagePath: "/new-autos",
    }),
    getSelectedLocale(),
  ]);

  return (
    <ListingClient
      title={locale === "hi" ? `${currentCity.name} में ऑटो रिक्शा और 3-व्हीलर` : cat.titleTemplate.replace("{city}", currentCity.name)}
      subtitle={
        locale === "hi"
          ? `${currentCity.name} में पैसेंजर ऑटो, लोडर और ईवी 3-व्हीलर्स की तुलना करें।`
          : cat.descriptionTemplate.replace("{city}", currentCity.name)
      }
      items={items}
      brands={brands}
      mode="AUTO"
    />
  );
}

