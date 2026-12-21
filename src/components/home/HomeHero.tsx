"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import type { HeroSlideView } from "@/lib/hero-slides";
import { CityLink } from "@/components/shell/CityPicker";
import { useLocale } from "@/components/shell/LocaleContext";
import { SearchAutocomplete } from "./SearchAutocomplete";
import { safeHref } from "@/lib/validation";

const AUTOPLAY_MS = 6500;

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return reduced;
}

/** Background video is ~6 MB: skipped when the user has asked to save data or is on a slow connection. */
const noopSubscribe = () => () => {};
function allowVideoNow() {
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  const slow = conn?.saveData || /(^|-)2g$|^3g$/.test(conn?.effectiveType ?? "");
  return !slow;
}
function useAllowVideo() {
  return useSyncExternalStore(noopSubscribe, allowVideoNow, () => false);
}

/** One banner: art-directed <picture> (mobile/desktop), optional muted loop video, text + CTA. */
function Slide({ slide, first, playVideo }: { slide: HeroSlideView; first: boolean; playVideo: boolean }) {
  const eager = first ? ({ loading: "eager", fetchPriority: "high" } as const) : ({ loading: "lazy" } as const);
  const allowVideo = useAllowVideo();
  const videoSrc = allowVideo ? slide.videoUrl : null;
  return (
    <>
      {slide.imageDesktop && (
        <picture>
          {slide.imageMobile && <source media="(max-width: 767px)" srcSet={slide.imageMobile} />}
          <img src={slide.imageDesktop} alt={slide.alt} decoding="async" {...eager} className="absolute inset-0 h-full w-full object-cover object-center" />
        </picture>
      )}
      {videoSrc && playVideo && (
        <video
          className="absolute inset-0 h-full w-full object-cover object-center pointer-events-none"
          src={videoSrc}
          poster={slide.imageDesktop || undefined}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
        />
      )}
      {(slide.headline || slide.ctaLabel) && (
        <div className="absolute inset-x-0 top-0 z-10 p-4 sm:p-6 md:p-12 bg-gradient-to-b from-[#050B1A]/70 via-[#050B1A]/25 to-transparent">
          <div className="max-w-xl space-y-2 sm:space-y-3 text-white">
            {slide.headline && <p className="font-display font-extrabold text-lg sm:text-2xl md:text-4xl leading-tight drop-shadow">{slide.headline}</p>}
            {slide.subheadline && <p className="text-xs sm:text-sm md:text-base text-white/85 line-clamp-2 sm:line-clamp-none">{slide.subheadline}</p>}
            {slide.ctaLabel && safeHref(slide.link) && (
              <Link
                href={safeHref(slide.link)!}
                className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full bg-cta px-3.5 py-1.5 sm:px-5 sm:py-2.5 text-xs sm:text-sm font-semibold text-white shadow transition hover:-translate-y-0.5"
              >
                {slide.ctaLabel} <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function HeroBanner({ slides }: { slides: HeroSlideView[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const reducedMotion = usePrefersReducedMotion();
  const n = slides.length;
  const go = (d: number) => setI((v) => (v + d + n) % n);

  useEffect(() => {
    if (n < 2 || paused || reducedMotion) return;
    const t = setTimeout(() => setI((v) => (v + 1) % n), AUTOPLAY_MS);
    return () => clearTimeout(t);
  }, [i, n, paused, reducedMotion]);

  // Mount a slide the first time it is shown (keeps later slides' images off the critical path),
  // then crossfade by opacity so the outgoing slide stays visible while the next one fades in.
  const [seen, setSeen] = useState<ReadonlySet<number>>(() => new Set([0]));
  if (!seen.has(i)) setSeen(new Set(seen).add(i));

  return (
    <div
      className="relative aspect-[16/9] sm:aspect-[16/8] md:aspect-auto md:h-[460px] lg:h-[520px] rounded-[14px] sm:rounded-[14px] overflow-hidden bg-[#0B1B4D] isolate"
      role={n > 1 ? "region" : undefined}
      aria-roledescription={n > 1 ? "carousel" : undefined}
      aria-label={n > 1 ? "Featured" : undefined}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {slides.map((slide, k) =>
        seen.has(k) ? (
          <div
            key={slide.id}
            className={`absolute inset-0 transition-opacity duration-700 ease-out ${k === i ? "opacity-100" : "opacity-0 pointer-events-none"}`}
            aria-hidden={k !== i}
            aria-roledescription={n > 1 ? "slide" : undefined}
            aria-label={n > 1 ? `${k + 1} of ${n}` : undefined}
            inert={k !== i}
          >
            <Slide slide={slide} first={k === 0} playVideo={k === i} />
          </div>
        ) : null,
      )}

      {/* Readability gradient under the overlapping search card */}
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#050B1A]/85 via-[#050B1A]/30 to-transparent pointer-events-none z-10" aria-hidden="true" />

      {n > 1 && (
        <>
          <div className="absolute right-4 top-4 z-20 flex items-center gap-1.5">
            {slides.map((s, k) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Show slide ${k + 1}`}
                aria-current={k === i}
                onClick={() => setI(k)}
                className={`h-2 rounded-full transition-all ${k === i ? "w-6 bg-white" : "w-2 bg-white/50 hover:bg-white/80"}`}
              />
            ))}
          </div>
          <button type="button" onClick={() => go(-1)} aria-label="Previous slide" className="hidden md:inline-flex absolute left-4 top-1/3 z-20 h-10 w-10 items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/60">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button type="button" onClick={() => go(1)} aria-label="Next slide" className="hidden md:inline-flex absolute right-4 top-1/3 z-20 h-10 w-10 items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/60">
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}
    </div>
  );
}

type VehicleCardOption = {
  id: string;
  label: string;
  category: "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS";
  href: string;
  body?: string;
  image: string;
  contain?: boolean;
  /** Extra zoom for wide studio shots so they fill the tall tile without looking tiny. */
  zoom?: number;
};

const VEHICLE_CARDS: Array<VehicleCardOption & { labelKey: string }> = [
  { id: "bikes", label: "Bikes", labelKey: "bikes", category: "BIKE", href: "/new-bikes", image: "/brand/vehicle-types/bikes.png?v=2", contain: true, zoom: 1.08 },
  { id: "cars", label: "Cars", labelKey: "cars", category: "CAR", href: "/new-cars", image: "/brand/vehicle-types/cars.png?v=2", contain: true, zoom: 1.12 },
  { id: "pickup", label: "Pickup", labelKey: "pickup", category: "TRUCK", href: "/new-trucks/pickup", body: "Pickup", image: "/brand/vehicle-types/pickup.png?v=2", contain: true, zoom: 1.18 },
  { id: "mini-truck", label: "Mini Truck", labelKey: "miniTruckLabel", category: "TRUCK", href: "/new-trucks/mini-trucks", body: "Mini Truck", image: "/brand/vehicle-types/mini-truck.png?v=2", contain: true, zoom: 1.12 },
  { id: "trucks", label: "Trucks", labelKey: "trucks", category: "TRUCK", href: "/new-trucks", image: "/brand/vehicle-types/trucks.png?v=2", contain: true, zoom: 1.18 },
  { id: "tipper", label: "Tipper", labelKey: "tipper", category: "TRUCK", href: "/new-trucks/tipper", body: "Tipper", image: "/brand/vehicle-types/tipper.png?v=2", contain: true, zoom: 1.1 },
  { id: "trailer", label: "Trailer", labelKey: "trailerLabel", category: "TRUCK", href: "/new-trucks/trailers", body: "Trailer", image: "/brand/vehicle-types/trailer.png?v=2", contain: true, zoom: 1.18 },
  { id: "bus", label: "Bus", labelKey: "buses", category: "BUS", href: "/new-buses", image: "/brand/vehicle-types/bus.png?v=2", contain: true, zoom: 1.08 },
  { id: "three-wheeler", label: "Auto Goods Carrier", labelKey: "threeWheelers", category: "AUTO", href: "/new-autos/goods-carrier", body: "Auto Goods Carrier", image: "/brand/vehicle-types/auto-goods.png?v=2", contain: true, zoom: 1.1 },
  { id: "auto-rickshaw", label: "Auto Rickshaw", labelKey: "autoRickshaw", category: "AUTO", href: "/new-autos/passenger", body: "Auto Rickshaw", image: "/brand/vehicle-types/auto-rickshaw.png?v=2", contain: true, zoom: 1.1 },
  { id: "e-rickshaw", label: "EV Auto Rickshaw", labelKey: "eRickshaw", category: "AUTO", href: "/new-autos/electric", body: "EV Auto Rickshaw", image: "/brand/vehicle-types/ev-auto-rickshaw.png?v=2", contain: true, zoom: 1.1 },
];

export function HomeHero({ slides, title }: { slides: HeroSlideView[]; title: string }) {
  const { t } = useLocale();
  const [selectedId, setSelectedId] = useState<string>("cars");
  const selected = VEHICLE_CARDS.find((c) => c.id === selectedId) ?? VEHICLE_CARDS[0];
  const type = selected.category;

  return (
    <div className="container-sv pt-3 sm:pt-4 md:pt-6">
      <HeroBanner slides={slides} />

      {/* SEARCH CARD — overlaps the hero gently on mobile so artwork remains visible, and ~50% on desktop */}
      <section
        aria-labelledby="find-ride"
        className="relative z-20 mx-auto sm:mx-4 -mt-4 sm:-mt-12 md:-mt-[136px] rounded-[14px] sm:rounded-[14px] bg-surface border border-border shadow-[0_24px_60px_-24px_rgba(0,0,0,0.55)] p-3.5 sm:p-6 space-y-3.5 sm:space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <span className="w-1 h-9 sm:h-11 rounded-full bg-cta shrink-0" aria-hidden="true" />
            <div>
              <h1 id="find-ride" className="font-display font-extrabold text-lg sm:text-2xl leading-tight">
                {t("findRide") || title}
              </h1>
              <p className="text-xs sm:text-sm font-medium text-accent mt-0.5">
                {t("exploreByVehicleType")}
              </p>
            </div>
          </div>
          <CityLink />
        </div>

        {/* 11-card vehicle-type selector: one row on desktop, a swipeable row on phones and tablets */}
        <div className="relative">
        <div
          aria-label="Explore by Vehicle Type"
          className="flex lg:grid lg:grid-cols-11 gap-2 overflow-x-auto no-scrollbar px-1.5 py-1 pr-8 lg:pr-1.5 snap-x"
        >
          {VEHICLE_CARDS.map((card) => {
            const active = card.id === selectedId;
            return (
              <Link
                key={card.id}
                href={card.href}
                onMouseEnter={() => setSelectedId(card.id)}
                onFocus={() => setSelectedId(card.id)}
                className={`group relative h-[112px] sm:h-[128px] w-[126px] sm:w-[136px] lg:w-auto shrink-0 snap-start rounded-[14px] overflow-hidden transition-all focus-visible:outline-2 focus-visible:outline-accent ${
                  active
                    ? "bg-cobalt shadow-lg ring-2 ring-cobalt/40"
                    : "bg-gradient-to-b from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 border border-border/60 hover:border-accent/50"
                }`}
              >
                <div className={`absolute inset-0 ${card.contain ? "px-1.5 pt-1.5 pb-7" : "scale-[1.18]"}`}>
                  <div
                    className="absolute inset-0 origin-center transition-transform duration-300 [transform:scale(var(--vt-zoom))] group-hover:[transform:scale(calc(var(--vt-zoom)*1.05))]"
                    style={{ ["--vt-zoom" as string]: String(card.zoom ?? 1) }}
                  >
                    <Image
                      src={card.image}
                      alt={card.label}
                      fill
                      sizes="(max-width: 1024px) 120px, 140px"
                      className={
                        card.contain
                          ? "object-contain object-center drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)]"
                          : "object-cover"
                      }
                    />
                  </div>
                </div>
                <div
                  className={`absolute inset-0 ${
                    active
                      ? "bg-gradient-to-t from-[#0B1B4D]/95 via-[#1B3FC4]/30 to-transparent"
                      : "bg-gradient-to-t from-black/85 via-black/25 to-transparent"
                  }`}
                  aria-hidden="true"
                />
                <span className="absolute inset-x-1.5 bottom-1.5 text-center text-xs sm:text-xs font-bold leading-tight text-white drop-shadow-sm">
                  {t(card.labelKey)}
                </span>
              </Link>
            );
          })}
        </div>
          {/* Fade at the right edge: shows there are more vehicle types to swipe to. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-surface to-transparent lg:hidden" />
        </div>

        {/* New / Used toggle + Search Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3">
          <div role="radiogroup" aria-label="Condition" className="inline-flex self-start sm:self-auto shrink-0 p-1 rounded-full bg-surface-2 border border-border">
            <button type="button" role="radio" aria-checked="true" className="rounded-full px-4 sm:px-5 py-2 text-xs sm:text-sm font-semibold bg-cta text-white shadow">
              {t("conditionNew")}
            </button>
            <button
              type="button"
              role="radio"
              aria-checked="false"
              aria-disabled="true"
              disabled
              title={t("soon")}
              className="rounded-full px-4 sm:px-5 py-2 text-xs sm:text-sm font-semibold text-muted opacity-65 cursor-not-allowed"
            >
              {t("conditionUsed")}
            </button>
          </div>
          <SearchAutocomplete category={type} />
        </div>
      </section>
    </div>
  );
}
