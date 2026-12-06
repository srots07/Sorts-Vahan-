import type { AdPlacement } from "@prisma/client";
import { getTargetedAd } from "@/lib/queries";
import { AdSlot } from "@/components/AdSlot";

/** Server helper: resolve + render one placement as a card or wide banner. */
export async function PageAdBanner({
  placement,
  page,
  citySlug,
  type,
  brandId,
  variant = "banner",
}: {
  placement: AdPlacement;
  page: string;
  citySlug?: string;
  type?: "CAR" | "BIKE" | "TRUCK" | "AUTO";
  brandId?: string;
  variant?: "card" | "banner";
}) {
  const ad = await getTargetedAd(placement, { type, citySlug, brandId });
  if (!ad) return null;
  return <AdSlot ad={ad} page={page} citySlug={citySlug} variant={variant} />;
}
