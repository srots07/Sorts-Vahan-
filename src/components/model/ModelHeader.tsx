"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, Info, Scale, Share2, Star } from "lucide-react";
import type { OnRoadBreakup } from "@/lib/onroad";
import { calculateEmi } from "@/lib/emi";
import { formatINR, formatPriceRange, vehicleName } from "@/lib/utils";
import { CityLink, useCityPicker } from "@/components/shell/CityPicker";
import { useLocale } from "@/components/shell/LocaleContext";
import dynamic from "next/dynamic";
import { BreakupSheet, LeadCta } from "@/components/home/widgets";
import { RECENT_KEY } from "@/lib/recent";
import { MediaViewer } from "./MediaViewer";

const PriceBreakdownSheet = dynamic(() => import("@/components/pricing/PriceBreakdown").then((m) => m.PriceBreakdownSheet), { ssr: false });

const PRIMARY_TABS = [
  { id: "overview", key: "tabOverview" },
  { id: "studio", key: "tabPhotosColours" },
  { id: "variants", key: "tabVariants" },
  { id: "offers", key: "tabOffers" },
  { id: "expert", key: "tabExpert" },
  { id: "similar", key: "tabSimilar" },
  { id: "colours", key: "tabColours" },
  { id: "brochure", key: "tabBrochure" },
];
const MORE_TABS = [
  { id: "price", key: "tabPriceBreakup" },
  { id: "gallery", key: "tabGallery" },
  { id: "specs", key: "tabSpecsMileage" },
  { id: "reviews", key: "tabUserReviews" },
  { id: "emi", key: "tabEmiCalculator" },
  { id: "faqs", key: "tabFaqs" },
];
const ALL_TAB_IDS = [...PRIMARY_TABS, ...MORE_TABS].map((t) => t.id);

/** EMI assumptions — same defaults as the EMI calculator section. */
const EMI = { downPct: 0.2, rate: 9.2, months: 60 };

const offerMonth = () => new Intl.DateTimeFormat("en-IN", { month: "long", timeZone: "Asia/Kolkata" }).format(new Date());

function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return false;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const y = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 72 - 52 - 8); // header + tab bar
  window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
  return true;
}

function useScrollSpy(ids: string[]) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    const els = ids.map((id) => document.getElementById(id)).filter((e): e is HTMLElement => !!e);
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-130px 0px -60% 0px" }
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [ids]);
  return { active, setActive };
}

export function ModelHeader({
  model,
  priceMin,
  priceMax,
  priceNote = null,
  priceComingSoon = false,
  baseVariantId = null,
  breakup,
  expertScore,
  userRating,
  userRatingCount,
  media,
  colours,
  spin360Frames,
  variants,
  compare,
}: {
  model: { id: string; name: string; brandName: string; type: "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS"; summary: string };
  priceMin: number;
  priceMax: number;
  /** Set when the on-road price is unavailable and the range shown is ex-showroom. */
  priceNote?: string | null;
  /** Published without variants or an expected price yet: say so instead of showing a price or breakup. */
  priceComingSoon?: boolean;
  baseVariantId?: string | null;
  breakup: OnRoadBreakup | null;
  expertScore: number | null;
  userRating: number | null;
  userRatingCount: number;
  media: Array<{ id: string; kind: string; url: string; alt: string; colourId: string | null }>;
  colours: Array<{ id: string; name: string; hex: string; hex2: string | null; priceDelta: number; imageUrl: string | null }>;
  spin360Frames: string[];
  variants: Array<{ id: string; name: string }>;
  compare: { added: boolean; onAdd: () => void };
}) {
  const fullName = vehicleName(model.brandName, model.name);
  const { locale, t } = useLocale();
  const { city } = useCityPicker();
  const [expanded, setExpanded] = useState(false);
  const [breakupOpen, setBreakupOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [quoteCopied, setQuoteCopied] = useState(false);
  const moreId = useId();
  const moreRef = useRef<HTMLDivElement>(null);
  const { active, setActive } = useScrollSpy(ALL_TAB_IDS);
  const month = offerMonth();
  const emi = priceMin ? calculateEmi(priceMin, Math.round(priceMin * EMI.downPct), EMI.rate, EMI.months).monthlyEmi : 0;

  const shareQuote = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    const priceText = priceMin > 0 ? formatPriceRange(priceMin, priceMax) : t("priceComingSoon");
    const lines = [
      `${fullName} (${city.name})`,
      `${priceNote ? t("exShowroom") : t("onRoadIn") + " " + city.name}: ${priceText}`,
      emi > 0 ? `${t("estimatedMonthlyEmi")}: ${formatINR(emi, false)}/${locale === "hi" ? "माह" : "mo"}` : "",
      url,
    ]
      .filter(Boolean)
      .join("\n");
    try {
      await navigator.clipboard?.writeText(lines);
      setQuoteCopied(true);
      setTimeout(() => setQuoteCopied(false), 2000);
    } catch {
      /* ignore */
    }
    if (typeof window !== "undefined" && typeof navigator.share === "function") {
      navigator.share({ title: fullName, text: lines, url }).catch(() => {});
    }
  };

  // Count the view once per session and remember it for "Recently viewed".
  useEffect(() => {
    try {
      const seen = `sv_viewed_${model.id}`;
      if (!sessionStorage.getItem(seen)) {
        sessionStorage.setItem(seen, "1");
        fetch("/api/views", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ modelId: model.id }), keepalive: true }).catch(() => {});
      }
      const prev = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]") as string[];
      localStorage.setItem(RECENT_KEY, JSON.stringify([model.id, ...prev.filter((x) => x !== model.id)].slice(0, 12)));
    } catch {
      /* storage blocked */
    }
  }, [model.id]);

  useEffect(() => {
    if (!moreOpen) return;
    const onDown = (e: MouseEvent) => moreRef.current && !moreRef.current.contains(e.target as Node) && setMoreOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMoreOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [moreOpen]);

  const moreActive = MORE_TABS.some((t) => t.id === active);

  return (
    <>
      {/* Title row */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div className="min-w-0 space-y-2">
          <h1 className="font-display font-extrabold text-[28px] sm:text-[36px] leading-tight">{fullName}</h1>
          <p className={`text-sm text-muted max-w-3xl ${expanded ? "" : "line-clamp-2"}`}>{model.summary}</p>
          {model.summary.length > 140 && (
            <button type="button" onClick={() => setExpanded((v) => !v)} aria-expanded={expanded} className="text-sm font-semibold text-accent">
              {expanded ? "less" : "more"}
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <div className="inline-flex flex-wrap sm:flex-nowrap items-stretch rounded-[14px] sm:rounded-full border border-border bg-surface overflow-hidden text-xs sm:text-sm max-w-full">
            {expertScore !== null && (
              <>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2">
                  <Star className="w-4 h-4 fill-warning text-warning shrink-0" aria-hidden="true" />
                  <strong>{(expertScore / 2).toFixed(1)}</strong>
                  <span className="text-muted">{t("expertRating")}</span>
                </span>
                <span className="hidden sm:block w-px bg-border" aria-hidden="true" />
              </>
            )}
            <span className="inline-flex flex-wrap items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2">
              {userRating !== null ? (
                <>
                  <strong>{userRating.toFixed(1)}</strong>
                  <span className="text-muted">{t("userRating")} ({userRatingCount})</span>
                </>
              ) : (
                <span className="text-muted">{t("noUserRatingsYet")}</span>
              )}
              <span className="text-muted" aria-hidden="true">·</span>
              <a
                href="#reviews"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToId("reviews");
                }}
                className="font-semibold text-accent"
              >
                {t("rateAndWin")}
              </a>
            </span>
          </div>
          <button
            type="button"
            onClick={compare.onAdd}
            aria-pressed={compare.added}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs sm:text-sm font-semibold ${compare.added ? "border-accent text-accent bg-accent-soft" : "border-border hover:border-accent"}`}
          >
            <Scale className="w-4 h-4" aria-hidden="true" /> {compare.added ? t("added") : t("compare")}
          </button>
          <button
            type="button"
            onClick={() => void shareQuote()}
            className="inline-flex items-center gap-1.5 rounded-full border border-border hover:border-accent px-3.5 py-2 text-xs sm:text-sm font-semibold"
          >
            {quoteCopied ? <Check className="w-4 h-4 text-success" aria-hidden="true" /> : <Share2 className="w-4 h-4 text-accent" aria-hidden="true" />}
            {quoteCopied ? t("quoteCopied") : t("shareWhatsapp")}
          </button>
        </div>
      </div>

      {/* Sticky tab bar with scroll-spy */}
      <nav aria-label={`${fullName} sections`} className="sticky top-16 md:top-[72px] z-30 -mx-4 px-4 md:mx-0 md:px-0 bg-background border-b border-border">
        <div className="flex items-center justify-between gap-1">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar [touch-action:pan-x_pan-y] min-w-0">
            {PRIMARY_TABS.map((tab) => (
              <a
                key={tab.id}
                href={`#${tab.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  setMoreOpen(false);
                  if (scrollToId(tab.id)) setActive(tab.id);
                }}
                aria-current={active === tab.id ? "location" : undefined}
                className={`relative shrink-0 px-3 h-[52px] inline-flex items-center text-sm font-semibold whitespace-nowrap ${
                  active === tab.id ? "text-accent" : "text-muted hover:text-foreground"
                }`}
              >
                {t(tab.key)}
                {active === tab.id && <span className="absolute inset-x-2 bottom-0 h-[3px] rounded-full bg-cyan" aria-hidden="true" />}
              </a>
            ))}
          </div>

          <div ref={moreRef} className="relative shrink-0">
            <button
              type="button"
              aria-expanded={moreOpen}
              aria-controls={moreId}
              onClick={() => setMoreOpen((v) => !v)}
              className={`relative px-3 h-[52px] inline-flex items-center gap-1 text-sm font-semibold whitespace-nowrap ${moreActive ? "text-accent" : "text-muted hover:text-foreground"}`}
            >
              {t("more")} <ChevronDown className={`w-4 h-4 transition-transform ${moreOpen ? "rotate-180" : ""}`} aria-hidden="true" />
              {moreActive && <span className="absolute inset-x-2 bottom-0 h-[3px] rounded-full bg-cyan" aria-hidden="true" />}
            </button>

            {moreOpen && (
              <ul id={moreId} className="absolute right-0 top-full mt-1 z-40 w-56 rounded-[14px] bg-surface border border-border shadow-2xl py-2">
                {MORE_TABS.map((tab) => (
                  <li key={tab.id}>
                    <a
                      href={`#${tab.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        setMoreOpen(false);
                        if (scrollToId(tab.id)) setActive(tab.id);
                      }}
                      className={`block px-4 py-2 text-sm ${active === tab.id ? "text-accent font-semibold bg-accent-soft/40" : "hover:bg-surface-2"}`}
                    >
                      {t(tab.key)}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </nav>

      {/* Hero panel */}
      <section id="overview" aria-label={`${fullName} overview`} className="scroll-mt-32 rounded-[14px] bg-surface border border-border p-4 sm:p-6 grid gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <div id="studio" className="scroll-mt-32 min-w-0">
          <MediaViewer type={model.type} modelName={fullName} media={media} colours={colours} spin360Frames={spin360Frames} />
        </div>

        <div className="space-y-5 min-w-0">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-muted">{model.name} price</h2>
            {priceComingSoon ? (
              <>
                <div className="font-display font-extrabold text-2xl sm:text-3xl">{t("priceComingSoon")}</div>
                <p className="text-sm text-muted">We&apos;re confirming variants and prices. Ask for an offer and a dealer will share the current price.</p>
              </>
            ) : (
              <>
                <div className="font-display font-extrabold text-3xl sm:text-4xl tabular-nums">{formatPriceRange(priceMin, priceMax)}</div>
                {priceNote && <p className="text-xs font-medium text-warning">{priceNote}</p>}
                {(breakup || baseVariantId) && (
                  <button type="button" onClick={() => setBreakupOpen(true)} className="text-sm font-semibold text-accent hover:underline underline-offset-4">
                    {t("viewBreakup")}
                  </button>
                )}
                <p className="text-sm text-muted flex items-center gap-1">
                  {t("showingOnRoad")} <CityLink variant="pencil" />
                </p>
              </>
            )}
          </div>

          {emi > 0 && (
            <div className="rounded-[14px] bg-surface-2 border border-border p-4 space-y-3">
              <div className="flex items-center gap-1.5 text-sm">
                <span>
                  EMI <strong className="font-display text-lg tabular-nums">{formatINR(emi, false)}</strong> / {locale === "hi" ? "माह (5 वर्ष)" : "for 5 years"}
                </span>
                <span className="relative group inline-flex">
                  <button type="button" aria-label="How EMI is calculated" className="text-muted hover:text-foreground">
                    <Info className="w-4 h-4" />
                  </button>
                  <span role="tooltip" className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-6 w-56 rounded-[14px] bg-surface border border-border p-2.5 text-xs text-muted shadow-xl opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition">
                    20% down payment, {EMI.rate}% interest, {EMI.months} months on the lowest on-road price. Actual offers vary by lender.
                  </span>
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <a
                  href="#emi"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToId("emi");
                  }}
                  className="text-sm font-semibold text-accent"
                >
                  {t("emiCalculator")}
                </a>
                <LeadCta modelId={model.id} modelName={fullName} kind="LOAN" variants={variants} source="model-emi" className="h-10 px-4 rounded-full border border-accent text-accent text-sm font-semibold hover:bg-accent-soft">
                  {t("getBestOffer")}
                </LeadCta>
              </div>
            </div>
          )}

          <LeadCta
            modelId={model.id}
            modelName={fullName}
            kind="OFFER"
            variants={variants}
            title={`Get ${month} offers`}
            source="model-hero"
            className="w-full h-12 rounded-full bg-cta text-white font-bold text-base hover:brightness-110 shadow-lg"
          >
            Get {month} offers
          </LeadCta>
        </div>
      </section>

      {priceComingSoon ? null : breakupOpen && baseVariantId ? (
        <PriceBreakdownSheet variantId={baseVariantId} title={fullName} onClose={() => setBreakupOpen(false)} />
      ) : (
        breakup && <BreakupSheet open={breakupOpen} onClose={() => setBreakupOpen(false)} title={fullName} breakup={breakup} />
      )}

      {/* Mobile sticky price bar */}
      <div className="lg:hidden fixed inset-x-0 bottom-0 z-40 bg-surface border-t border-border px-4 py-3 flex items-center justify-between gap-3 shadow-[0_-12px_30px_-18px_rgba(0,0,0,0.6)]">
        <div className="min-w-0">
          <div className="text-xs text-muted truncate">{fullName}</div>
          <div className="font-display font-extrabold text-base tabular-nums truncate">{priceComingSoon ? "Price coming soon" : formatPriceRange(priceMin, priceMax)}</div>
        </div>
        <LeadCta modelId={model.id} modelName={fullName} kind="OFFER" variants={variants} title={`Get ${month} offers`} source="model-sticky" className="h-11 px-5 rounded-full bg-cta text-white text-sm font-bold shrink-0">
          Get offers
        </LeadCta>
      </div>
    </>
  );
}
