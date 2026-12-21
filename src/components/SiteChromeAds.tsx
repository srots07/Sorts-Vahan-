"use client";

import { usePathname } from "next/navigation";
import { AdSlot, type AdData } from "@/components/AdSlot";

const HIDDEN = [/^\/admin/, /^\/login/, /^\/register/, /^\/forgot-password/, /^\/account/];

/** Header / footer banners — hidden on admin and auth screens. */
export function SiteChromeAds({
  slot,
  ad,
  citySlug,
}: {
  slot: "header" | "footer";
  ad: AdData | null;
  citySlug: string;
}) {
  const path = usePathname() || "/";
  if (!ad || HIDDEN.some((re) => re.test(path))) return null;
  return (
    <div className={slot === "header" ? "border-b border-border bg-surface-2/40" : "border-t border-border bg-surface-2/40"}>
      <div className={slot === "header" ? "container-sv py-2" : "container-sv py-3"}>
        <AdSlot ad={ad} page={path} citySlug={citySlug} variant={slot === "header" ? "strip" : "banner"} />
      </div>
    </div>
  );
}
