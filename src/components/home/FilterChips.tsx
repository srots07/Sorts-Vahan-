"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, Cog, Fuel, Gauge, Bike, CarFront, Truck, SlidersHorizontal, Tag, Wallet, X } from "lucide-react";
import type { Facet } from "@/lib/home-data";
import { BodySilhouette } from "@/components/BodySilhouette";
import { getBodyVisualMeta, getCarStyleIcon, getFuelVisualMeta } from "@/lib/visual-filters";
import { matchesBodyAlias } from "@/lib/commercial-categories";
import { useLocale } from "@/components/shell/LocaleContext";
import { translateBody, translateFuel } from "@/lib/i18n";
import { SmartImage } from "@/components/SmartImage";
import { matchesTransmissionFilter } from "@/lib/transmissions";

type Range = { label: string; min: number; max: number | null };

const BUDGETS: Record<"CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS", Range[]> = {
  CAR: [
    { label: "Under ₹5 Lakh", min: 0, max: 500_000 },
    { label: "₹5–10 Lakh", min: 500_000, max: 1_000_000 },
    { label: "₹10–15 Lakh", min: 1_000_000, max: 1_500_000 },
    { label: "₹15–20 Lakh", min: 1_500_000, max: 2_000_000 },
    { label: "₹20–35 Lakh", min: 2_000_000, max: 3_500_000 },
    { label: "Above ₹35 Lakh", min: 3_500_000, max: null },
  ],
  BIKE: [
    { label: "Under ₹1 Lakh", min: 0, max: 100_000 },
    { label: "₹1–1.5 Lakh", min: 100_000, max: 150_000 },
    { label: "₹1.5–2.5 Lakh", min: 150_000, max: 250_000 },
    { label: "₹2.5–5 Lakh", min: 250_000, max: 500_000 },
    { label: "Above ₹5 Lakh", min: 500_000, max: null },
  ],
  TRUCK: [
    { label: "Under ₹8 Lakh", min: 0, max: 800_000 },
    { label: "₹8–15 Lakh", min: 800_000, max: 1_500_000 },
    { label: "₹15–25 Lakh", min: 1_500_000, max: 2_500_000 },
    { label: "Above ₹25 Lakh", min: 2_500_000, max: null },
  ],
  AUTO: [
    { label: "Under ₹2.5 Lakh", min: 0, max: 250_000 },
    { label: "₹2.5–3.5 Lakh", min: 250_000, max: 350_000 },
    { label: "₹3.5–4.5 Lakh", min: 350_000, max: 450_000 },
    { label: "Above ₹4.5 Lakh", min: 450_000, max: null },
  ],
  BUS: [
    { label: "Under ₹25 Lakh", min: 0, max: 2_500_000 },
    { label: "₹25–50 Lakh", min: 2_500_000, max: 5_000_000 },
    { label: "₹50 Lakh–1 Crore", min: 5_000_000, max: 10_000_000 },
    { label: "Above ₹1 Crore", min: 10_000_000, max: null },
  ],
};

/** Same buckets as the listing page's cc filter (ids are passed through the URL). */
const CC_BUCKETS = [
  { id: "0-110", label: "Up to 110cc", test: (cc: number) => cc <= 110 },
  { id: "110-160", label: "110–160cc", test: (cc: number) => cc > 110 && cc <= 160 },
  { id: "160-250", label: "160–250cc", test: (cc: number) => cc > 160 && cc <= 250 },
  { id: "250-500", label: "250–500cc", test: (cc: number) => cc > 250 && cc <= 500 },
  { id: "500+", label: "500cc +", test: (cc: number) => cc > 500 },
];

type Sel = { budget?: number; body?: string; fuel?: string; trans?: string; cc?: string; brand?: string };
type ChipKey = "budget" | "body" | "fuel" | "trans" | "cc" | "brand";

function matches(f: Facet, s: Sel, type: "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS") {
  if (f.t !== type) return false;
  if (s.budget !== undefined) {
    const r = BUDGETS[type][s.budget];
    if (f.p < r.min || (r.max !== null && f.p > r.max)) return false;
  }
  if (s.body && !matchesBodyAlias(f.b, s.body, f.f)) return false;
  if (s.fuel && !f.f.includes(s.fuel)) return false;
  if (s.trans && !matchesTransmissionFilter(f.tr, s.trans)) return false;
  if (s.cc) {
    const b = CC_BUCKETS.find((x) => x.id === s.cc);
    if (b && !b.test(f.cc)) return false;
  }
  if (s.brand && f.br !== s.brand) return false;
  return true;
}

function listingUrl(type: "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS", s: Sel) {
  const p = new URLSearchParams();
  if (s.budget !== undefined) {
    const r = BUDGETS[type][s.budget];
    p.set("budget", `${r.min}-${r.max ?? ""}`);
  }
  if (s.body) p.set("body", s.body);
  if (s.fuel) p.set("fuel", s.fuel);
  if (s.trans) p.set("trans", s.trans);
  if (s.cc) p.set("cc", s.cc);
  if (s.brand) p.set("brand", s.brand);
  const qs = p.toString();
  const base = type === "CAR" ? "/new-cars" : type === "TRUCK" ? "/new-trucks" : type === "AUTO" ? "/new-autos" : type === "BUS" ? "/new-buses" : "/new-bikes";
  return `${base}${qs ? `?${qs}` : ""}`;
}

export function FilterChips({ type, facets, initialBody }: { type: "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS"; facets: Facet[]; initialBody?: string }) {
  const { locale, t } = useLocale();
  const [sel, setSel] = useState<Sel>(() => (initialBody ? { body: initialBody } : {}));
  const [open, setOpen] = useState<ChipKey | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const popId = useId();

  // Reset selections when switching vehicle type or body card.
  const [lastKey, setLastKey] = useState(`${type}:${initialBody ?? ""}`);
  const currentKey = `${type}:${initialBody ?? ""}`;
  if (lastKey !== currentKey) {
    setLastKey(currentKey);
    setSel(initialBody ? { body: initialBody } : {});
    setOpen(null);
  }

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => wrapRef.current && !wrapRef.current.contains(e.target as Node) && setOpen(null);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const typed = useMemo(() => facets.filter((f) => f.t === type), [facets, type]);
  const uniq = (vals: string[]) => [...new Set(vals)].sort();
  const options: Record<ChipKey, Array<{ value: string; label: string }>> = useMemo(
    () => ({
      budget: BUDGETS[type].map((r, i) => ({ value: String(i), label: r.label })),
      body: uniq(typed.map((f) => f.b)).map((v) => ({ value: v, label: v })),
      fuel: uniq(typed.flatMap((f) => f.f)).map((v) => ({ value: v, label: v })),
      trans:
        type === "BIKE"
          ? uniq(typed.flatMap((f) => f.tr)).map((v) => ({ value: v, label: v }))
          : [
              { value: "Automatic", label: "Automatic" },
              { value: "Manual", label: "Manual" },
            ],
      cc: CC_BUCKETS.map((b) => ({ value: b.id, label: b.label })),
      brand: uniq(typed.map((f) => f.br).filter(Boolean)).map((v) => ({ value: v, label: v })),
    }),
    [typed, type]
  );

  const count = useMemo(() => facets.filter((f) => matches(f, sel, type)).length, [facets, sel, type]);

  const chips: Array<{ key: ChipKey; label: string; Icon: React.ComponentType<{ className?: string }> }> =
    type === "CAR"
      ? [
          { key: "budget", label: t("budget"), Icon: Wallet },
          { key: "body", label: t("bodyType"), Icon: CarFront },
          { key: "fuel", label: t("fuelType"), Icon: Fuel },
          { key: "trans", label: t("transmission"), Icon: Cog },
          { key: "brand", label: t("brandFilter"), Icon: Tag },
        ]
      : type === "TRUCK" || type === "AUTO" || type === "BUS"
        ? [
            { key: "budget", label: t("budget"), Icon: Wallet },
            { key: "body", label: t("bodyType"), Icon: Truck },
            { key: "fuel", label: t("fuelType"), Icon: Fuel },
            { key: "trans", label: t("transmission"), Icon: Cog },
            { key: "brand", label: t("brandFilter"), Icon: Tag },
          ]
        : [
            { key: "budget", label: t("budget"), Icon: Wallet },
            { key: "cc", label: t("engineCc"), Icon: Gauge },
            { key: "body", label: t("style"), Icon: Bike },
            { key: "fuel", label: t("fuelType"), Icon: Fuel },
            { key: "brand", label: t("brandFilter"), Icon: Tag },
          ];

  const valueLabel = (key: ChipKey) => {
    const v = key === "budget" ? (sel.budget !== undefined ? String(sel.budget) : undefined) : sel[key];
    return v === undefined ? null : options[key].find((o) => o.value === v)?.label ?? null;
  };

  const setValue = (key: ChipKey, value: string | undefined) =>
    setSel((s) => ({ ...s, [key]: key === "budget" ? (value === undefined ? undefined : Number(value)) : value }));

  return (
    <div ref={wrapRef} className="relative">
      <ul className="flex flex-wrap gap-2" aria-label="Filters">
        {chips.map(({ key, label, Icon }) => {
          const v = valueLabel(key);
          return (
            <li key={key}>
              <button
                type="button"
                aria-expanded={open === key}
                aria-controls={open === key ? popId : undefined}
                onClick={() => setOpen(open === key ? null : key)}
                className={`inline-flex items-center gap-1.5 h-9 sm:h-10 px-3 sm:px-3.5 rounded-full border text-xs sm:text-sm font-semibold transition ${
                  v ? "border-accent bg-accent-soft text-accent" : "border-border hover:border-accent/60"
                }`}
              >
                <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                <span className="max-w-[120px] sm:max-w-[140px] truncate">{v ?? label}</span>
                <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition ${open === key ? "rotate-180" : ""}`} aria-hidden="true" />
              </button>
            </li>
          );
        })}
        <li>
          <Link
            href={listingUrl(type, sel)}
            className="inline-flex items-center gap-1.5 h-9 sm:h-10 px-3.5 sm:px-4 rounded-full bg-accent-soft text-accent border border-accent/20 text-xs sm:text-sm font-bold hover:border-accent/50 transition"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" /> {t("allFilters")}
          </Link>
        </li>
      </ul>

      {open && (
        <div
          id={popId}
          role="dialog"
          aria-label={chips.find((c) => c.key === open)?.label}
          className={`absolute left-0 right-0 sm:right-auto top-[calc(100%+8px)] z-40 max-w-full max-h-[70vh] overflow-y-auto rounded-[14px] bg-surface border border-border shadow-2xl p-4 ${
            open === "body" ? "sm:w-[560px]" : open === "fuel" ? "sm:w-[480px]" : "sm:w-[420px]"
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-accent" aria-hidden="true" />
              <span className="text-sm font-bold text-cobalt dark:text-foreground">{chips.find((c) => c.key === open)?.label}</span>
            </div>
            <button type="button" onClick={() => setOpen(null)} className="p-1.5 rounded-full hover:bg-surface-2" aria-label="Close">
              <X className="w-4 h-4" />
            </button>
          </div>

          {open === "body" ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5" role="group">
              {options.body.map((o) => {
                const on = sel.body === o.value;
                const meta = getBodyVisualMeta(o.label, locale, type);
                const carIcon = type === "CAR" ? getCarStyleIcon(o.label) : null;
                const truckIcon = type === "TRUCK" || type === "AUTO" || type === "BUS" ? meta.image ?? null : null;
                const photoIcon = carIcon || truckIcon;
                const optCount = facets.filter((f) => matches(f, { ...sel, body: o.value }, type)).length;
                return (
                  <button
                    key={o.value}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setValue("body", on ? undefined : o.value)}
                    className={`relative flex flex-col items-center gap-1.5 rounded-[14px] px-2 pt-3 pb-2 text-center border transition ${
                      on ? "border-accent bg-accent-soft ring-1 ring-accent/30" : "border-border hover:border-accent/60 bg-surface"
                    }`}
                  >
                    {optCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 z-[1] inline-flex items-center justify-center min-w-[20px] h-5 px-1 rounded-full bg-cobalt text-white text-xs font-bold shadow-sm">
                        {optCount}
                      </span>
                    )}
                    <div className="w-full h-12 sm:h-14 flex items-center justify-center">
                      {photoIcon ? (
                        <SmartImage src={photoIcon} alt="" width={120} height={56} className="h-12 sm:h-14 w-auto max-w-full object-contain" />
                      ) : (
                        <BodySilhouette
                          bodyType={o.label}
                          type={type}
                          className={`w-16 h-9 ${on ? "text-accent" : "text-foreground/80"}`}
                        />
                      )}
                    </div>
                    <span
                      className={`w-full rounded-md px-1.5 py-1 text-xs font-bold leading-tight line-clamp-1 ${
                        on ? "bg-accent/15 text-accent" : "bg-rose-500/10 text-cobalt dark:bg-white/10 dark:text-foreground"
                      }`}
                    >
                      {translateBody(locale, o.label)}
                    </span>
                    <p className="text-xs text-muted leading-tight line-clamp-1 min-h-[1.1em]">{meta.hint}</p>
                  </button>
                );
              })}
            </div>
          ) : open === "fuel" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" role="group">
              {options.fuel.map((o) => {
                const on = sel.fuel === o.value;
                const meta = getFuelVisualMeta(o.label, locale);
                const optCount = facets.filter((f) => matches(f, { ...sel, fuel: o.value }, type)).length;
                return (
                  <button
                    key={o.value}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setValue("fuel", on ? undefined : o.value)}
                    className={`flex items-center gap-2.5 rounded-[14px] p-2.5 text-left border transition ${
                      on ? "border-accent bg-accent-soft text-accent" : "border-border hover:border-accent/60 bg-surface-2/40"
                    }`}
                  >
                    <span className={`shrink-0 rounded-lg border px-2 py-1 text-xs font-extrabold ${meta.accentClass}`}>
                      {meta.short}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold truncate">{translateFuel(locale, o.label)}</span>
                        <span className="text-xs font-semibold text-muted shrink-0">({optCount})</span>
                      </div>
                      <p className="text-xs text-muted truncate mt-0.5">{meta.hint}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-wrap gap-2" role="group">
              {options[open].map((o) => {
                const current = open === "budget" ? (sel.budget !== undefined ? String(sel.budget) : undefined) : sel[open];
                const on = current === o.value;
                return (
                  <button
                    key={o.value}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setValue(open, on ? undefined : o.value)}
                    className={`rounded-full px-3.5 py-2 text-sm font-semibold border transition ${
                      on ? "border-accent bg-accent-soft text-accent" : "border-border hover:border-accent/60"
                    }`}
                  >
                    {o.label}
                  </button>
                );
              })}
            </div>
          )}
          <div className={`mt-4 flex items-center gap-3 ${open === "body" ? "" : "justify-between"}`}>
            {open !== "body" && (
              <button type="button" onClick={() => setValue(open, undefined)} className="text-sm font-semibold text-muted hover:text-foreground">
                {t("clear")}
              </button>
            )}
            <Link
              href={listingUrl(type, sel)}
              aria-disabled={count === 0}
              className={`inline-flex h-11 items-center justify-center px-5 text-sm font-bold text-white hover:brightness-110 ${
                open === "body"
                  ? "w-full rounded-lg bg-cobalt"
                  : "rounded-full bg-cta"
              } ${count === 0 ? "opacity-50 pointer-events-none" : ""}`}
            >
              {open === "body"
                ? `${t("applyFilters")} (${count})`
                : `${t("showResults")} ${count} ${count === 1 ? t("resultSingular") : t("resultPlural")}`}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
