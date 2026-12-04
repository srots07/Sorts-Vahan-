import { getListingPageData } from "@/lib/listing-data";
import { ListingClient } from "@/components/ListingClient";
import { EvSavingsCalculator } from "@/components/EvSavingsCalculator";

export const revalidate = 60;

export default async function ElectricHubPage() {
  const { items, brands, inlineAd, currentCity } = await getListingPageData({
    onlyElectric: true,
    pagePath: "/electric",
  });

  return (
    <div>
      <div className="mx-auto max-w-7xl px-4 pt-8">
        <EvSavingsCalculator />
      </div>
      <ListingClient
        title={`Electric Vehicles in ${currentCity.name}`}
        subtitle="Zero-emission EV cars, bikes, scooters, commercial trucks, and EV 3-wheelers with range and state subsidies."
        items={items}
        brands={brands}
        mode="ALL"
        inlineAd={inlineAd}
        pagePath="/electric"
        citySlug={currentCity.slug}
      />
    </div>
  );
}

