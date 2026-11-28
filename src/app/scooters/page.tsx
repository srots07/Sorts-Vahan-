import { getListingPageData } from "@/lib/listing-data";
import { ListingClient } from "@/components/ListingClient";

export const revalidate = 60;

export default async function ScootersPage() {
  const { items, brands, inlineAd, currentCity } = await getListingPageData({
    type: "BIKE",
    onlyScooters: true,
    pagePath: "/scooters",
  });

  return (
    <ListingClient
      title={`Scooters & Maxi-Scooters in ${currentCity.name}`}
      subtitle="Petrol and electric scooters with city-wise on-road pricing."
      items={items}
      brands={brands}
      mode="BIKE"
      inlineAd={inlineAd}
      pagePath="/scooters"
      citySlug={currentCity.slug}
    />
  );
}

