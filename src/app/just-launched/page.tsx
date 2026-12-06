import { getListingPageData } from "@/lib/listing-data";
import { ListingClient } from "@/components/ListingClient";

export const revalidate = 60;

export default async function JustLaunchedPage() {
  const { items, brands, topAd, inlineAd, bottomAd, currentCity } = await getListingPageData({
    status: "LAUNCHED",
    pagePath: "/just-launched",
  });

  const sorted = [...items].sort((a, b) => b.createdAtMs - a.createdAtMs);

  return (
    <ListingClient
      title="Just Launched Vehicles"
      subtitle="The newest cars, bikes, commercial trucks, and 3-wheelers across India with live on-road pricing."
      items={sorted}
      brands={brands}
      mode="ALL"
      topAd={topAd}
      inlineAd={inlineAd}
      bottomAd={bottomAd}
      pagePath="/just-launched"
      citySlug={currentCity.slug}
    />
  );
}

