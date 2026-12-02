"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import type { Facet } from "@/lib/home-data";
import type { HeroSlideView } from "@/lib/hero-slides";
import { CityLink } from "@/components/shell/CityPicker";
import { SearchAutocomplete } from "./SearchAutocomplete";
import { FilterChips } from "./FilterChips";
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

/** One banner: art-directed <picture> (mobile/desktop), optional muted loop video, text + CTA. */
function Slide({ slide, first, playVideo }: { slide: HeroSlideView; first: boolean; playVideo: boolean }) {
  const eager = first ? ({ loading: "eager", fetchPriority: "high" } as const) : ({ loading: "lazy" } as const);
  return (
    <>
      <picture>
        {slide.imageMobile && <source media="(max-width: 767px)" srcSet={slide.imageMobile} />}
        <img src={slide.imageDesktop} alt={slide.alt} decoding="async" {...eager} className="absolute inset-0 h-full w-full object-cover object-center" />
      </picture>
      {slide.videoUrl && playVideo && (
        <video
          className="absolute inset-0 h-full w-full object-cover hidden md:block"
          src={slide.videoUrl}
          poster={slide.imageDesktop}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
        />
      )}
      {(slide.headline || slide.ctaLabel) && (
        <div className="absolute inset-x-0 top-0 z-10 p-6 md:p-12 bg-gradient-to-b from-[#050B1A]/70 via-[#050B1A]/25 to-transparent">
          <div className="max-w-xl space-y-3 text-white">
            {slide.headline && <p className="font-display font-extrabold text-2xl md:text-4xl leading-tight drop-shadow">{slide.headline}</p>}
            {slide.subheadline && <p className="text-sm md:text-base text-white/85">{slide.subheadline}</p>}
            {slide.ctaLabel && safeHref(slide.link) && (
              <Link
                href={safeHref(slide.link)!}
                className="inline-flex items-center gap-2 rounded-full bg-cta px-5 py-2.5 text-sm font-semibold text-white shadow transition hover:-translate-y-0.5"
              >
                {slide.ctaLabel} <ArrowRight className="w-4 h-4" aria-hidden="true" />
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
      className="relative h-[360px] md:h-[520px] rounded-[24px] overflow-hidden bg-[#0B1B4D] isolate"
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
            <Slide slide={slide} first={k === 0} playVideo={k === i && !reducedMotion} />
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

export function HomeHero({ slides, facets, title }: { slides: HeroSlideView[]; facets: Facet[]; title: string }) {
  const [type, setType] = useState<"CAR" | "BIKE" | "TRUCK">("CAR");

  return (
    <div className="container-sv pt-4 md:pt-6">
      <HeroBanner slides={slides} />

      {/* SEARCH CARD — overlaps the hero's bottom edge by ~50% of its height */}
      <section
        aria-labelledby="find-ride"
        className="relative z-20 mx-auto max-w-[1080px] -mt-[170px] md:-mt-[136px] rounded-[24px] bg-surface border border-border shadow-[0_24px_60px_-24px_rgba(0,0,0,0.55)] p-4 sm:p-6 space-y-4"
      >
        <div className="flex items-center justify-between gap-3">
          <h1 id="find-ride" className="font-display font-extrabold text-xl sm:text-2xl">
            {title}
          </h1>
          <CityLink />
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div role="radiogroup" aria-label="Vehicle type" className="inline-flex p-1 rounded-full bg-surface-2 border border-border">
            {(["CAR", "BIKE", "TRUCK"] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={type === t}
                onClick={() => setType(t)}
                className={`rounded-full px-4 sm:px-5 py-2 text-sm font-semibold transition ${
                  type === t ? "bg-cta text-white shadow" : "text-muted hover:text-foreground"
                }`}
              >
                {t === "CAR" ? "Cars" : t === "BIKE" ? "Bikes" : "Trucks"}
              </button>
            ))}
          </div>
          <div role="radiogroup" aria-label="Condition" className="inline-flex p-1 rounded-full bg-surface-2 border border-border">
            <button type="button" role="radio" aria-checked="true" className="rounded-full px-4 sm:px-5 py-2 text-sm font-semibold bg-accent-soft text-accent">
              New
            </button>
            <button
              type="button"
              role="radio"
              aria-checked="false"
              aria-disabled="true"
              disabled
              title="Used vehicles — coming soon"
              className="rounded-full px-4 sm:px-5 py-2 text-sm font-semibold text-muted opacity-60 cursor-not-allowed"
            >
              Used <span className="text-[10px] font-bold uppercase">soon</span>
            </button>
          </div>
        </div>

        <SearchAutocomplete category={type} />
        <FilterChips type={type} facets={facets} />
      </section>
    </div>
  );
}
