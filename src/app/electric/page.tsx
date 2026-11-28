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
        title={`Electric Cars, Bikes & Scooters in ${currentCity.name}`}
        subtitle="Zero-emission EVs with range, battery kWh, and state EV RTO subsidies."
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

