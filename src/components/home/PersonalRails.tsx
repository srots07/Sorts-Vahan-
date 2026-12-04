"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Clock, Sparkles } from "lucide-react";
import type { HomeCard } from "@/lib/home-data";
import { CityLink, useCityPicker } from "@/components/shell/CityPicker";
import { useLocale } from "@/components/shell/LocaleContext";
import { SmartImage } from "@/components/SmartImage";
import { ModelThumb } from "@/components/ModelThumb";
import { formatPriceRange } from "@/lib/utils";
import { RECENT_KEY } from "@/lib/recent";
import { Rail } from "./Rail";
import { TiltCard } from "./TiltCard";
import { BreakupButton } from "./widgets";
import { CardRailSkeleton, GroupTitle } from "./primitives";


/** Read recently viewed model ids (most recent first). */
function readRecent(): string {
  try {
    return localStorage.getItem(RECENT_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}
function subscribeRecent(cb: () => void) {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
}

type Personal = { recent: Array<{ id: string; name: string; href: string; image: string }>; recommended: HomeCard[] };

export function PersonalRails() {
  const { city } = useCityPicker();
  const { t } = useLocale();
  const raw = useSyncExternalStore(subscribeRecent, readRecent, () => "[]");
  const [data, setData] = useState<Personal | null>(null);

  // Refetch when history or city changes (prices are city-specific).
  useEffect(() => {
    let ids: string[] = [];
    try {
      ids = (JSON.parse(raw) as string[]).filter((x) => typeof x === "string").slice(0, 12);
    } catch {
      ids = [];
    }
    const ctrl = new AbortController();
    fetch(`/api/personal?ids=${encodeURIComponent(ids.join(","))}`, { signal: ctrl.signal, cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setData(d))
      .catch(() => {});
    return () => ctrl.abort();
  }, [raw, city.slug]);

  const hasHistory = raw !== "[]";

  return (
    <div className="space-y-6">
      {/* Recently viewed — hidden when empty */}
      {hasHistory && (data === null || data.recent.length > 0) && (
        <div className="space-y-2">
          <h3 className="flex items-center gap-2 text-sm font-bold text-muted">
            <Clock className="w-4 h-4" aria-hidden="true" /> {t("recentlyViewed")}
          </h3>
          {data ? (
            <Rail label="Recently viewed" itemGap="gap-2">
              {data.recent.map((r) => (
                <Link
                  key={r.id}
                  href={r.href}
                  className="snap-start shrink-0 inline-flex items-center gap-2 h-11 pl-1.5 pr-4 rounded-full border border-border bg-surface-2/60 hover:border-accent/60 text-sm font-semibold whitespace-nowrap"
                >
                  <span className="relative h-8 w-8 rounded-full overflow-hidden bg-surface-2 shrink-0">
                    <SmartImage src={r.image} alt="" width={64} height={64} className="w-full h-full object-cover" />
                  </span>
                  {r.name}
                </Link>
              ))}
            </Rail>
          ) : (
            <div className="h-[60px]" aria-hidden="true" />
          )}
        </div>
      )}

      {/* Recommended */}
      <div className="space-y-3">
        <GroupTitle icon={<Sparkles className="w-4 h-4 text-accent" aria-hidden="true" />}>{t("recommended")}</GroupTitle>
        {data ? (
          <Rail label="Recommended for you">
            {data.recommended.map((c) => (
              <div key={c.id} className="snap-start shrink-0 w-[78vw] sm:w-[280px]">
                <TiltCard className="h-full rounded-[18px] border border-border bg-surface-2/60 overflow-hidden flex flex-col">
                  <Link href={c.href} className="block">
                    <div className="card-media relative aspect-[16/10] overflow-hidden">
                      <ModelThumb image={c.image} brandLogo={c.brandLogo} brandName={c.brandName} alt={`${c.brandName} ${c.name}`} sizes="(min-width:640px) 280px, 78vw" />
                    </div>
                    <div className="px-4 pt-3">
                      <div className="text-[11px] font-semibold text-muted">{c.brandName}</div>
                      <div className="font-display font-bold text-base truncate">{c.name}</div>
                      <div className="mt-1 font-semibold text-sm tabular-nums">
                        {c.priceBasis === "NONE" ? t("priceComingSoon") : formatPriceRange(c.priceMin, c.priceMax)}
                        {c.priceBasis === "EX_SHOWROOM" && <span className="ml-1 text-[11px] font-medium text-muted">{t("exShowroomLower")}</span>}
                      </div>
                      {c.priceNote && <div className="text-[11px] text-warning font-medium">{c.priceNote}</div>}
                    </div>
                  </Link>
                  <div className="px-4 pb-4 pt-2">
                    <BreakupButton title={`${c.brandName} ${c.name}`} breakup={c.breakup} variantId={c.variantId} />
                  </div>
                </TiltCard>
              </div>
            ))}
          </Rail>
        ) : (
          <CardRailSkeleton title={false} />
        )}
        <p className="text-xs text-muted flex items-center gap-1">
          {t("showingOnRoad")} <CityLink variant="pencil" />
        </p>
      </div>
    </div>
  );
}
