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
  type?: "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS";
  brandId?: string;
  variant?: "card" | "banner";
}) {
  const ad = await getTargetedAd(placement, { type, citySlug, brandId });
  // With no campaign AdSlot falls back to an AdSense unit (nothing when AdSense is not configured).
  return <AdSlot ad={ad} page={page} citySlug={citySlug} variant={variant} />;
}
