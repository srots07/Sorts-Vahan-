"use client";

import React, { useEffect, useRef, useState } from "react";
import { ExternalLink } from "lucide-react";
import { SmartImage } from "@/components/SmartImage";
import { safeHref } from "@/lib/validation";
import { hasCookieConsent } from "@/components/shell/CookieConsent";
import { GoogleAdUnit } from "@/components/GoogleAdsScripts";

export interface AdData {
  id: string;
  advertiser: string;
  title: string;
  text: string;
  cta: string;
  link: string;
  imageDesktop: string;
  imageMobile: string;
}

export function AdSlot({
  ad,
  page,
  citySlug,
  variant = "card",
}: {
  ad: AdData | null;
  page: string;
  citySlug?: string;
  /** Wide home / leaderboard banner vs compact sponsored card. */
  variant?: "card" | "banner" | "strip";
}) {
  const ref = useRef<HTMLDivElement>(null);
  const tracked = useRef(false);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    // The image can fail before React is listening for its error event.
    const img = ref.current?.querySelector("img");
    if (img?.complete && img.naturalWidth === 0) setImageFailed(true);
  }, []);

  useEffect(() => {
    if (!ad || !ref.current || tracked.current) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !tracked.current) {
          tracked.current = true;
          if (!hasCookieConsent("advertising")) return;
          fetch("/api/ads/event", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ adId: ad.id, kind: "IMPRESSION", page, city: citySlug }),
          }).catch(() => {});
        }
      },
      { threshold: 0.4 }
    );
    obs.observe(ref.current);
    return () => obs.disconnect();
  }, [ad, page, citySlug]);

  if (!ad) {
    return <GoogleAdUnit format={variant === "banner" ? "horizontal" : "auto"} />;
  }

  const handleClick = () => {
    if (!hasCookieConsent("advertising")) return;
    fetch("/api/ads/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ adId: ad.id, kind: "CLICK", page, city: citySlug }),
    }).catch(() => {});
  };

  if (variant === "strip") {
    return (
      <div ref={ref}>
        <a
          href={safeHref(ad.link) ?? "#"}
          target="_blank"
          rel="sponsored noopener noreferrer"
          onClick={handleClick}
          className="flex items-center gap-3 rounded-[14px] border border-border bg-surface p-2 pr-3 min-h-[64px]"
        >
          {!imageFailed && (
            <span className="relative block h-12 w-20 shrink-0 overflow-hidden rounded-lg">
              <SmartImage src={ad.imageDesktop} alt="" fill sizes="80px" onError={() => setImageFailed(true)} className="object-cover" />
            </span>
          )}
          <span className="min-w-0 flex-1">
            <span className="block text-xs text-muted">Sponsored · {ad.advertiser}</span>
            <span className="line-clamp-2 font-display font-bold text-sm text-foreground">{ad.title}</span>
          </span>
          <span className="shrink-0 rounded-lg bg-coral text-white text-xs font-semibold px-3 py-2">{ad.cta}</span>
        </a>
      </div>
    );
  }

  if (variant === "banner") {
    return (
      <div ref={ref} className="relative overflow-hidden rounded-[14px] border border-border bg-surface shadow-sm">
        <span className="absolute top-3 right-3 z-10 rounded bg-black/55 px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-white">
          Sponsored · Ad
        </span>
        <a
          href={safeHref(ad.link) ?? "#"}
          target="_blank"
          rel="sponsored noopener noreferrer"
          onClick={handleClick}
          className={`group grid min-h-[140px] sm:min-h-[168px] ${imageFailed ? "" : "sm:grid-cols-[1.4fr_1fr]"}`}
        >
          {!imageFailed && (
            <span className="relative block min-h-[140px] sm:min-h-full overflow-hidden">
              <SmartImage
                src={ad.imageDesktop}
                alt={ad.title}
                fill
                sizes="(min-width:640px) 60vw, 100vw"
                onError={() => setImageFailed(true)}
                className="object-cover transition duration-500 group-hover:scale-[1.03]"
              />
            </span>
          )}
          <span className="flex flex-col justify-center gap-2 p-5 sm:p-6 bg-surface">
            <span className="text-xs font-semibold text-muted">{ad.advertiser}</span>
            <span className="font-display font-bold text-lg sm:text-xl text-foreground leading-snug">{ad.title}</span>
            <span className="text-sm text-muted line-clamp-2">{ad.text}</span>
            <span className="mt-1 inline-flex items-center gap-1.5 self-start rounded-lg bg-coral group-hover:bg-coral-hover text-white text-xs font-semibold px-4 py-2.5 transition">
              {ad.cta} <ExternalLink className="w-3.5 h-3.5" />
            </span>
          </span>
        </a>
      </div>
    );
  }

  return (
    <div
      ref={ref}
      className="@container relative rounded-[14px] border border-border bg-surface p-4 shadow-sm"
    >
      <div className="flex flex-col @md:flex-row items-center gap-4">
      <span className="absolute top-2.5 right-2.5 z-10 rounded bg-surface-2 px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-muted">
        Sponsored · Ad
      </span>
      {!imageFailed && (
        <span className="relative block w-full @md:w-36 h-24 overflow-hidden rounded-lg shrink-0">
          <SmartImage src={ad.imageDesktop} alt={ad.title} fill sizes="(min-width:640px) 288px, 100vw" onError={() => setImageFailed(true)} className="object-cover" />
        </span>
      )}
      <div className="w-full min-w-0 @md:flex-1">
        <div className="text-xs font-semibold text-muted">{ad.advertiser}</div>
        <h4 className="font-display font-bold text-base text-foreground mt-0.5">{ad.title}</h4>
        <p className="text-xs text-muted mt-1 line-clamp-2">{ad.text}</p>
      </div>
      <a
        href={safeHref(ad.link) ?? "#"}
        target="_blank"
        rel="sponsored noopener noreferrer"
        onClick={handleClick}
        className="inline-flex w-full @md:w-auto items-center justify-center gap-1.5 rounded-lg bg-coral hover:bg-coral-hover text-white text-xs font-semibold px-4 py-2.5 shrink-0 transition"
      >
        {ad.cta} <ExternalLink className="w-3.5 h-3.5" />
      </a>
      </div>
    </div>
  );
}

