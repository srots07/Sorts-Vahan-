import { getListingPageData } from "@/lib/listing-data";
import { ListingClient } from "@/components/ListingClient";

export const revalidate = 60;

export default async function NewTrucksPage() {
  const { items, brands, inlineAd, currentCity } = await getListingPageData({
    type: "TRUCK",
    status: "LAUNCHED",
    pagePath: "/new-trucks",
  });

  const priced = items.filter((i) => i.priced).length;

  return (
    <ListingClient
      title={`Commercial Trucks in ${currentCity.name}`}
      subtitle={
        priced === items.length
          ? `Compare ${items.length} mini trucks, pickups, I&LCVs, and heavy-duty trucks in ${currentCity.name}.`
          : `Compare ${items.length} commercial trucks in ${currentCity.name}.`
      }
      items={items}
      brands={brands}
      mode="TRUCK"
      inlineAd={inlineAd}
      pagePath="/new-trucks"
      citySlug={currentCity.slug}
    />
  );
}
