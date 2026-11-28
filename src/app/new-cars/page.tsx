import { getListingPageData } from "@/lib/listing-data";
import { ListingClient } from "@/components/ListingClient";

export const revalidate = 60;

export default async function NewCarsPage() {
  const { items, brands, inlineAd, currentCity } = await getListingPageData({
    type: "CAR",
    status: "LAUNCHED",
    pagePath: "/new-cars",
  });

  return (
    <ListingClient
      title={`New Cars in ${currentCity.name}`}
      subtitle={`Compare ${items.length} new cars with live on-road prices in ${currentCity.name}.`}
      items={items}
      brands={brands}
      mode="CAR"
      inlineAd={inlineAd}
      pagePath="/new-cars"
      citySlug={currentCity.slug}
    />
  );
}

