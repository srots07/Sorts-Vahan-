import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { MapPin } from "lucide-react";
import { getListingPageData } from "@/lib/listing-data";
import { getSelectedLocale } from "@/lib/city";
import { ListingClient } from "@/components/ListingClient";
import { EvSubsidyChecker } from "@/components/EvSubsidyChecker";

export const revalidate = 60;

export const metadata: Metadata = pageMeta({
  title: "Electric Vehicles in India: EV Prices & Range",
  description: "Explore electric cars, scooters, bikes and commercial EVs in India with prices, range and charging details.",
  path: "/electric",
});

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
        typeTabs={items.some((i) => i.type === "BUS") ? ["CAR", "BIKE", "AUTO", "BUS"] : ["CAR", "BIKE", "AUTO"]}
        topAd={topAd}
      inlineAd={inlineAd}
      bottomAd={bottomAd}
        pagePath="/electric"
        citySlug={currentCity.slug}
      />
      <div className="mx-auto max-w-7xl px-4 pb-10 space-y-6">
        <section className="flex flex-col gap-4 rounded-[14px] border border-cobalt/30 bg-cobalt/5 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-cobalt" aria-hidden="true" />
            <div>
              <h2 className="font-display font-bold text-lg">Looking for an EV charging station?</h2>
              <p className="mt-1 text-sm text-muted">Open the charging-station finder and search by PIN code or your location.</p>
            </div>
          </div>
          <Link
            href="/charging-stations"
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-cobalt px-5 text-sm font-bold text-white transition hover:bg-cobalt-hover"
          >
            <MapPin className="h-4 w-4" aria-hidden="true" />
            Find nearby stations
          </Link>
        </section>
        <EvSubsidyChecker />
      </div>
    </div>
  );
}

