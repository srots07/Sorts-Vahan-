"use client";

import React, { useEffect, useRef } from "react";
import { SmartImage } from "@/components/SmartImage";
import { safeHref } from "@/lib/validation";

/** Trending-row sponsored pill (Ad placement HOME_RAIL). Neutral "Ad" badge; impressions/clicks tracked. */
export function SponsoredPill({
  ad,
  citySlug,
}: {
  ad: { id: string; title: string; link: string; imageMobile: string; advertiser: string };
  citySlug: string;
}) {
  const ref = useRef<HTMLAnchorElement>(null);
  const tracked = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !tracked.current) {
          tracked.current = true;
          navigator.sendBeacon?.("/api/ads/event", new Blob([JSON.stringify({ adId: ad.id, kind: "IMPRESSION", page: "/", city: citySlug })], { type: "application/json" }));
        }
      },
      { threshold: 0.5 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ad.id, citySlug]);

  return (
    <a
      ref={ref}
      href={safeHref(ad.link) ?? "#"}
      target="_blank"
      rel="sponsored noopener noreferrer"
      onClick={() =>
        navigator.sendBeacon?.("/api/ads/event", new Blob([JSON.stringify({ adId: ad.id, kind: "CLICK", page: "/", city: citySlug })], { type: "application/json" }))
      }
      className="snap-start shrink-0 inline-flex items-center gap-2 h-11 pl-1.5 pr-3 rounded-full border border-border bg-surface-2/60 hover:border-accent/60 text-sm font-semibold whitespace-nowrap"
      aria-label={`Sponsored: ${ad.title} by ${ad.advertiser}`}
    >
      <span className="relative h-8 w-8 rounded-full overflow-hidden bg-surface-2 shrink-0">
        <SmartImage src={ad.imageMobile} alt="" width={64} height={64} className="w-full h-full object-cover" />
      </span>
      {ad.title}
      <span className="rounded-md bg-surface border border-border px-1.5 py-px text-[10px] font-bold uppercase tracking-wide text-muted">Ad</span>
    </a>
  );
}
