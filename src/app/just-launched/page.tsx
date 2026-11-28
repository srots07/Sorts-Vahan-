import { getListingPageData } from "@/lib/listing-data";
import { ListingClient } from "@/components/ListingClient";

export const revalidate = 60;

export default async function JustLaunchedPage() {
  const { items, brands, inlineAd, currentCity } = await getListingPageData({
    status: "LAUNCHED",
    pagePath: "/just-launched",
  });

  const sorted = [...items].sort((a, b) => b.createdAtMs - a.createdAtMs);

  return (
    <ListingClient
      title="Just Launched Cars & Bikes"
      subtitle="The newest launches across India with live on-road pricing."
      items={sorted}
      brands={brands}
      mode="ALL"
      inlineAd={inlineAd}
      pagePath="/just-launched"
      citySlug={currentCity.slug}
    />
  );
}

