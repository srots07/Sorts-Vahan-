import { getListingPageData } from "@/lib/listing-data";
import { ListingClient } from "@/components/ListingClient";

export const revalidate = 60;

export default async function NewBikesPage() {
  const { items, brands, inlineAd, currentCity } = await getListingPageData({
    type: "BIKE",
    status: "LAUNCHED",
    pagePath: "/new-bikes",
  });

  return (
    <ListingClient
      title={`New Bikes & Scooters in ${currentCity.name}`}
      subtitle={`Filter by displacement (cc), body style, mileage, and on-road price in ${currentCity.name}.`}
      items={items}
      brands={brands}
      mode="BIKE"
      inlineAd={inlineAd}
      pagePath="/new-bikes"
      citySlug={currentCity.slug}
    />
  );
}

