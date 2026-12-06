import { getListingPageData } from "@/lib/listing-data";
import { getSelectedLocale } from "@/lib/city";
import { ListingClient } from "@/components/ListingClient";
import { EvSavingsCalculator } from "@/components/EvSavingsCalculator";
import { EvSubsidyChecker } from "@/components/EvSubsidyChecker";

export const revalidate = 60;

export default async function ElectricHubPage() {
  const [{ items, brands, topAd, inlineAd, bottomAd, currentCity }, locale] = await Promise.all([
    getListingPageData({
      onlyElectric: true,
      pagePath: "/electric",
    }),
    getSelectedLocale(),
  ]);

  return (
    <div>
      <div className="mx-auto max-w-7xl px-4 pt-8 space-y-6">
        <EvSubsidyChecker />
        <EvSavingsCalculator />
      </div>
      <ListingClient
        title={locale === "hi" ? `${currentCity.name} में इलेक्ट्रिक वाहन (EV)` : `Electric Vehicles in ${currentCity.name}`}
        subtitle={
          locale === "hi"
            ? "रेंज और राज्य सब्सिडी के साथ ज़ीरो-उत्सर्जन ईवी कारें, बाइक्स, स्कूटर, ट्रक और 3-व्हीलर।"
            : "Zero-emission EV cars, bikes, scooters, commercial trucks, and EV 3-wheelers with range and state subsidies."
        }
        items={items}
        brands={brands}
        mode="ALL"
        topAd={topAd}
      inlineAd={inlineAd}
      bottomAd={bottomAd}
        pagePath="/electric"
        citySlug={currentCity.slug}
      />
    </div>
  );
}

