"use client";

import Image from "next/image";
import Link from "next/link";

import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronDown, SlidersHorizontal, X } from "lucide-react";
import { VehicleCard, type VehicleCardProps } from "./VehicleCard";
import { AdSlot, type AdData } from "./AdSlot";
import { BodySilhouette } from "./BodySilhouette";
import { SmartImage } from "./SmartImage";
import { getBikeStyleIcon, getBodyVisualMeta, getCarStyleIcon } from "@/lib/visual-filters";
import { useLocale } from "@/components/shell/LocaleContext";
import { translateBody, translateFuel } from "@/lib/i18n";
import { calculateEmi } from "@/lib/emi";
import { passesBudget, sortByPrice } from "@/lib/listing-filters";
import { BIKE_TRANSMISSIONS, matchesTransmissionFilter } from "@/lib/transmissions";
import { BIKE_BODY_STYLES, CAR_BODY_STYLES, matchesBodyAlias } from "@/lib/commercial-categories";

export interface ListingItem extends VehicleCardProps {
  brandId: string;
  transmission: string;
  transmissions?: string[];
  features?: string[];
  engineCc: number;
  gvwKg?: number;
  payloadKg?: number;
  axleConfig?: string;
  seating?: number;
  batteryKwh?: number;
  gcwKg?: number;
  deckLengthFt?: number;
  tyres?: number;
  createdAtMs: number;
  /** Every fuel the model comes in (variants, or the data source's list when unpriced). */
  fuels: string[];
  /** False when the model has no price yet ("Price coming soon"). */
  priced: boolean;
}

const CAR_FEATURE_FILTERS = [
  { key: "sunroof", label: "Sunroof" },
  { key: "adas", label: "ADAS" },
  { key: "sixAirbags", label: "6+ Airbags" },
  { key: "camera360", label: "360° Camera" },
  { key: "ventilatedSeats", label: "Ventilated Seats" },
  { key: "cruiseControl", label: "Cruise Control" },
];

const BIKE_FEATURE_FILTERS = [
  { key: "abs", label: "ABS" },
  { key: "tractionControl", label: "Traction Control" },
  { key: "ridingModes", label: "Riding Modes" },
  { key: "quickshifter", label: "Quickshifter" },
  { key: "tftDisplay", label: "TFT Display" },
  { key: "ledHeadlamps", label: "LED Headlamps" },
];

const CC_BANDS = [
  { id: "all", label: "All CC" },
  { id: "0-110", label: "≤ 110 cc" },
  { id: "110-160", label: "110 – 160 cc" },
  { id: "160-250", label: "160 – 250 cc" },
  { id: "250-500", label: "250 – 500 cc" },
  { id: "500+", label: "500+ cc" },
];

const GVW_BANDS = [
  { id: "all", label: "All Tonnage" },
  { id: "0-1000", label: "< 1T (3-Wheeler)" },
  { id: "1000-2000", label: "1T – 2T (Mini)" },
  { id: "2000-5000", label: "2T – 5T (Pickup/LCV)" },
  { id: "5000-16500", label: "5T – 16.5T (ICV)" },
  { id: "16500+", label: "16.5T+ (Heavy)" },
];

const PAYLOAD_BANDS = [
  { id: "all", label: "All Payloads" },
  { id: "0-750", label: "≤ 750 kg" },
  { id: "750-1500", label: "750 – 1,500 kg" },
  { id: "1500-5000", label: "1.5T – 5T" },
  { id: "5000+", label: "5T+" },
];

const CAR_SEATING_OPTIONS = [
  { id: "5", label: "5 Seater" },
  { id: "6", label: "6 Seater" },
  { id: "7", label: "7 Seater" },
  { id: "8", label: "8 Seater" },
] as const;

/** Fixed fuel chips for pickup / commercial truck listings. */
const TRUCK_FUEL_OPTIONS = ["Electric", "Petrol", "Diesel", "CNG"] as const;

type VehicleKind = "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS";
const KIND_LABEL: Record<VehicleKind, { en: string; hi: string }> = {
  CAR: { en: "Car", hi: "कार" },
  BIKE: { en: "Bike", hi: "बाइक" },
  AUTO: { en: "Auto", hi: "ऑटो" },
  TRUCK: { en: "Truck", hi: "ट्रक" },
  BUS: { en: "Bus", hi: "बस" },
};
/** Body types sold as EVs in India, shown on the electric page even before a model of that body exists. */
const EV_BODY_TYPES: Record<VehicleKind, string[]> = {
  CAR: ["Hatchback", "Compact SUV", "SUV", "Sedan", "MUV/MPV", "Coupe"],
  BIKE: ["Scooter", "Maxi Scooter", "Moped", "Commuter", "Street / Naked", "Sports"],
  AUTO: ["EV Auto Rickshaw", "E Rickshaw", "Auto Goods Carrier"],
  TRUCK: ["Mini Truck", "Pickup Truck", "Commercial Truck"],
  BUS: ["City Bus", "Staff Bus / Mini Bus", "School Bus", "Coach / Intercity Bus", "Bus Chassis"],
};

export function ListingClient({
  lead,
  title,
  subtitle,
  items: allItems,
  brands: allBrands,
  mode: baseMode,
  typeTabs,
  topAd = null,
  inlineAd,
  bottomAd = null,
  pagePath,
  citySlug,
  initialMaxBudget,
}: {
  /** Shown to the left of the heading, e.g. a brand logo. */
  lead?: React.ReactNode;
  title: string;
  subtitle: string;
  items: ListingItem[];
  brands: Array<{ id: string; name: string; logo?: string | null }>;
  mode: "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS" | "ALL";
  /** Electric page: vehicle-type tabs; body types and brands follow the chosen type, and only brands with listed models show. */
  typeTabs?: VehicleKind[];
  topAd?: AdData | null;
  inlineAd: AdData | null;
  bottomAd?: AdData | null;
  pagePath: string;
  citySlug: string;
  initialMaxBudget?: number;
}) {
  const { locale, t } = useLocale();
  // Deep-link filters (home search card): ?brand=Tata&body=SUV&fuel=Electric&trans=Automatic&cc=110-160&budget=500000-1000000
  // budget is an ex-showroom range — the same rule the home search card uses to count results.
  const params = useSearchParams();
  const [typeFilter, setTypeFilter] = useState<VehicleKind | "all">(() => {
    const t = params.get("type")?.toUpperCase() as VehicleKind | undefined;
    return t && typeTabs?.includes(t) ? t : "all";
  });
  // With tabs, a chosen type behaves exactly like that type's own listing page.
  const mode: "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS" | "ALL" = typeTabs && typeFilter !== "all" ? typeFilter : baseMode;
  const items = useMemo(
    () => (typeTabs && typeFilter !== "all" ? allItems.filter((i) => i.type === typeFilter) : allItems),
    [allItems, typeFilter, typeTabs]
  );
  const brands = useMemo(() => {
    if (!typeTabs) return allBrands;
    const n = new Map<string, number>();
    for (const i of items) n.set(i.brandId, (n.get(i.brandId) ?? 0) + 1);
    return allBrands.filter((b) => n.has(b.id)).map((b) => ({ ...b, count: n.get(b.id) }));
  }, [allBrands, items, typeTabs]);
  const typeCounts = useMemo(() => {
    const c: Partial<Record<VehicleKind, number>> = {};
    for (const i of allItems) c[i.type] = (c[i.type] ?? 0) + 1;
    return c;
  }, [allItems]);
  const [brandFilter, setBrandFilter] = useState(() => {
    const b = params.get("brand");
    if (!b) return "all";
    const found = brands.find((x) => x.id === b || x.name.toLowerCase() === b.toLowerCase());
    return found ? found.id : "all";
  });
  const [bodyFilter, setBodyFilter] = useState(() => params.get("body") || "all");
  const [fuelFilter, setFuelFilter] = useState(() => params.get("fuel") || "all");
  const [exRange, setExRange] = useState<[number, number] | null>(() => {
    const m = (params.get("budget") || "").match(/^(\d+)-(\d+)?$/);
    return m ? [Number(m[1]), m[2] ? Number(m[2]) : Number.MAX_SAFE_INTEGER] : null;
  });
  const [transFilter, setTransFilter] = useState(() => params.get("trans") || "all");
  const [ccFilter, setCcFilter] = useState(() => params.get("cc") || "all");
  const [gvwFilter, setGvwFilter] = useState("all");
  const [payloadFilter, setPayloadFilter] = useState("all");
  const [axleFilter, setAxleFilter] = useState("all");
  const [seatingFilter, setSeatingFilter] = useState(() => params.get("seating") || "all");
  const [featureFilters, setFeatureFilters] = useState<string[]>([]);
  const [maxMonthlyEmi, setMaxMonthlyEmi] = useState<number | null>(null);
  const sliderMin = mode === "BIKE" ? 75000 : mode === "AUTO" ? 100000 : mode === "BUS" ? 1500000 : mode === "TRUCK" ? 250000 : 500000;
  const sliderMax = mode === "BIKE" ? 1500000 : mode === "AUTO" ? 800000 : 8000000;
  const sliderStep = mode === "BIKE" || mode === "AUTO" ? 25000 : 100000;
  const [maxBudget, setMaxBudget] = useState(initialMaxBudget ?? sliderMax);
  const [sortBy, setSortBy] = useState<"popularity" | "price-asc" | "price-desc" | "mileage" | "newest">("popularity");
  const [visibleCount, setVisibleCount] = useState(12);
  const [activePopup, setActivePopup] = useState<"all" | "brand" | "body" | null>(null);
  useEffect(() => {
    if (!activePopup) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActivePopup(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [activePopup]);
  const selectedBrand = useMemo(() => brands.find((b) => b.id === brandFilter) ?? null, [brands, brandFilter]);

  const activeFilterCount =
    (brandFilter !== "all" ? 1 : 0) +
    (bodyFilter !== "all" ? 1 : 0) +
    (fuelFilter !== "all" ? 1 : 0) +
    (transFilter !== "all" ? 1 : 0) +
    (ccFilter !== "all" ? 1 : 0) +
    (gvwFilter !== "all" ? 1 : 0) +
    (payloadFilter !== "all" ? 1 : 0) +
    (axleFilter !== "all" ? 1 : 0) +
    (seatingFilter !== "all" ? 1 : 0) +
    featureFilters.length +
    (maxMonthlyEmi !== null ? 1 : 0) +
    (maxBudget < sliderMax ? 1 : 0) +
    (exRange ? 1 : 0);

  /** Electric page: every EV body type per vehicle type (merged with what is listed), grouped under "All". */
  const bodyGroups = useMemo((): Array<{ kind: VehicleKind; list: string[] }> | null => {
    if (!typeTabs) return null;
    const kinds = typeFilter === "all" ? typeTabs : [typeFilter];
    return kinds.map((kind) => {
      const list = [...EV_BODY_TYPES[kind]];
      for (const i of allItems) {
        if (i.type === kind && !list.some((b) => matchesBodyAlias(i.bodyType, b, i.fuels))) list.push(i.bodyType);
      }
      return { kind, list };
    });
  }, [allItems, typeFilter, typeTabs]);

  const bodyTypes = useMemo(() => {
    if (bodyGroups) return bodyGroups.flatMap((g) => g.list);
    const fromItems = items.map((i) => i.bodyType);
    if (mode === "BIKE") {
      const merged = new Set<string>([...BIKE_BODY_STYLES]);
      for (const bt of fromItems) {
        if (bt.toLowerCase() === "roadster") continue;
        merged.add(bt);
      }
      return Array.from(merged);
    }
    if (mode === "CAR") {
      const merged = new Set<string>([...CAR_BODY_STYLES]);
      for (const bt of fromItems) {
        if (![...merged].some((existing) => matchesBodyAlias(bt, existing))) {
          merged.add(bt);
        }
      }
      return Array.from(merged);
    }
    return Array.from(new Set(fromItems)).sort();
  }, [items, mode, bodyGroups]);
  const fuels = useMemo(() => {
    if (mode === "TRUCK") return [...TRUCK_FUEL_OPTIONS];
    return Array.from(new Set(items.flatMap((i) => i.fuels))).sort();
  }, [items, mode]);
  const axleOptions = useMemo(() => Array.from(new Set(items.map((i) => i.axleConfig).filter((x): x is string => Boolean(x)))).sort(), [items]);
  const seatingOptions = useMemo(() => Array.from(new Set(items.map((i) => i.seating).filter((x): x is number => Boolean(x && x > 0)))).sort((a, b) => a - b), [items]);
  const featureOptions = mode === "BIKE" ? BIKE_FEATURE_FILTERS : CAR_FEATURE_FILTERS;

  const toggleFeature = (key: string) =>
    setFeatureFilters((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));

  const filtered = useMemo(() => {
    let list = items.filter((item) => {
      if (brandFilter !== "all" && item.brandId !== brandFilter) return false;
      if (bodyFilter !== "all" && !matchesBodyAlias(item.bodyType, bodyFilter, item.fuels)) return false;
      if (fuelFilter !== "all" && !item.fuels.some((f) => f.toLowerCase() === fuelFilter.toLowerCase())) return false;
      if (transFilter !== "all") {
        const txList = item.transmissions?.length ? item.transmissions : [item.transmission];
        if (!matchesTransmissionFilter(txList, transFilter)) return false;
      }
      if (featureFilters.length > 0) {
        const itemFeats = item.features ?? [];
        if (!featureFilters.every((fk) => itemFeats.includes(fk))) return false;
      }
      // Slider at its maximum means "any budget"; a URL budget range takes precedence over the slider.
      if (!passesBudget(item, { maxBudget, sliderMax, exRange })) return false;
      if (ccFilter !== "all") {
        const cc = item.engineCc || 0;
        if (ccFilter === "0-110" && cc > 110) return false;
        if (ccFilter === "110-160" && (cc <= 110 || cc > 160)) return false;
        if (ccFilter === "160-250" && (cc <= 160 || cc > 250)) return false;
        if (ccFilter === "250-500" && (cc <= 250 || cc > 500)) return false;
        if (ccFilter === "500+" && cc <= 500) return false;
      }
      if (gvwFilter !== "all") {
        const gvw = item.gvwKg || 0;
        if (gvwFilter === "0-1000" && gvw > 1000) return false;
        if (gvwFilter === "1000-2000" && (gvw <= 1000 || gvw > 2000)) return false;
        if (gvwFilter === "2000-5000" && (gvw <= 2000 || gvw > 5000)) return false;
        if (gvwFilter === "5000-16500" && (gvw <= 5000 || gvw > 16500)) return false;
        if (gvwFilter === "16500+" && gvw <= 16500) return false;
      }
      if (payloadFilter !== "all") {
        const p = item.payloadKg || 0;
        if (payloadFilter === "0-750" && p > 750) return false;
        if (payloadFilter === "750-1500" && (p <= 750 || p > 1500)) return false;
        if (payloadFilter === "1500-5000" && (p <= 1500 || p > 5000)) return false;
        if (payloadFilter === "5000+" && p <= 5000) return false;
      }
      if (axleFilter !== "all" && item.axleConfig !== axleFilter) return false;
      if (seatingFilter !== "all" && String(item.seating || 0) !== seatingFilter) return false;
      if (maxMonthlyEmi !== null) {
        const price = item.onRoadMin > 0 ? item.onRoadMin : item.exMin;
        if (!price || price <= 0) return false;
        const emi = calculateEmi(price, Math.round(price * 0.2), 9.2, 60).monthlyEmi;
        if (emi > maxMonthlyEmi) return false;
      }
      return true;
    });

    if (sortBy === "price-asc") list = sortByPrice(list, "asc");
    if (sortBy === "price-desc") list = sortByPrice(list, "desc");
    if (sortBy === "mileage") list = [...list].sort((a, b) => (b.mileage ?? b.rangeKm ?? 0) - (a.mileage ?? a.rangeKm ?? 0));
    if (sortBy === "newest") list = [...list].sort((a, b) => b.createdAtMs - a.createdAtMs);
    return list;
  }, [items, brandFilter, bodyFilter, fuelFilter, transFilter, featureFilters, ccFilter, gvwFilter, payloadFilter, axleFilter, seatingFilter, maxMonthlyEmi, maxBudget, exRange, sliderMax, sortBy]);

  const visible = filtered.slice(0, visibleCount);

  const resetFilters = () => {
    setBrandFilter("all");
    setBodyFilter("all");
    setFuelFilter("all");
    setTransFilter("all");
    setFeatureFilters([]);
    setCcFilter("all");
    setGvwFilter("all");
    setPayloadFilter("all");
    setAxleFilter("all");
    setSeatingFilter("all");
    setMaxMonthlyEmi(null);
    setMaxBudget(sliderMax);
    setExRange(null);
  };

  /** Switch vehicle tab: filters that belong to another vehicle type no longer apply. */
  const selectType = (t: VehicleKind | "all") => {
    setTypeFilter(t);
    resetFilters();
    setMaxBudget(t === "BIKE" ? 1500000 : t === "AUTO" ? 800000 : 8000000);
    setVisibleCount(12);
  };

  const emiBuckets =
    mode === "BIKE"
      ? [2500, 5000, 8000, 12000]
      : mode === "AUTO"
        ? [5000, 7500, 10000, 15000]
        : [10000, 18000, 30000, 50000];

  const renderBodyStyleGrid = (expanded: boolean) =>
    bodyGroups && bodyGroups.length > 1 ? (
      <div className={`space-y-4 ${expanded ? "" : "max-h-96 overflow-y-auto pr-1"}`}>
        {bodyGroups.map((g) => (
          <div key={g.kind}>
            <div className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">
              {locale === "hi" ? KIND_LABEL[g.kind].hi : KIND_LABEL[g.kind].en} · {typeCounts[g.kind] ?? 0}
            </div>
            {renderBodyCards(g.list, g.kind, expanded, false)}
          </div>
        ))}
      </div>
    ) : (
      renderBodyCards(bodyTypes, mode, expanded, !expanded && bodyTypes.length > 6)
    );

  const renderBodyCards = (list: string[], kind: typeof mode, expanded: boolean, scroll: boolean) => (
    <div
      className={`grid gap-2.5 ${
        expanded ? "grid-cols-2 sm:grid-cols-3" : `grid-cols-2 ${scroll ? "max-h-80 overflow-y-auto pr-1" : ""}`
      }`}
    >
      {list.map((bt) => {
        const active = bodyFilter !== "all" && matchesBodyAlias(bt, bodyFilter);
        const meta = getBodyVisualMeta(bt, locale, kind);
        const bikeIcon = kind === "BIKE" ? getBikeStyleIcon(bt) : null;
        const carIcon = kind === "CAR" ? getCarStyleIcon(bt) : null;
        const truckIcon = kind === "TRUCK" || kind === "AUTO" || kind === "BUS" ? meta.image ?? null : null;
        const photoIcon = carIcon || truckIcon;
        const matchCount = (kind === "ALL" ? items : allItems.filter((i) => i.type === kind)).filter((i) =>
          matchesBodyAlias(i.bodyType, bt, i.fuels)
        ).length;
        return (
          <button
            key={`${kind}-${bt}`}
            type="button"
            aria-pressed={active}
            onClick={() => {
              // Picking a body type under "All" opens that vehicle's tab, so its other filters apply too.
              if (typeTabs && kind !== "ALL" && typeFilter !== kind && !active) selectType(kind);
              setBodyFilter(active ? "all" : bt);
            }}
            className={`relative flex flex-col items-center gap-1.5 rounded-[14px] px-2 pt-3 pb-2 text-center border transition ${
              active
                ? "border-accent bg-accent-soft ring-1 ring-accent/30"
                : matchCount === 0
                ? "border-border/70 bg-surface opacity-80 hover:opacity-100 hover:border-accent/50"
                : "border-border bg-surface hover:border-accent/50"
            }`}
          >
            {matchCount > 0 && (
              <span className="absolute top-1.5 right-1.5 z-[1] inline-flex items-center justify-center min-w-[20px] h-5 px-1 rounded-full bg-cobalt text-white text-xs font-bold shadow-sm">
                {matchCount}
              </span>
            )}
            <div className={`w-full flex items-center justify-center ${expanded ? "h-14 sm:h-16" : "h-11"}`}>
              {bikeIcon ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={bikeIcon} alt="" className={`${expanded ? "h-12 sm:h-14" : "h-9"} w-auto max-w-full object-contain dark:invert`} />
              ) : photoIcon ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photoIcon} alt="" className={`${expanded ? "h-12 sm:h-14" : "h-9"} w-auto max-w-full object-contain`} />
              ) : (
                <BodySilhouette
                  bodyType={bt}
                  type={kind === "ALL" ? undefined : kind}
                  className={`${expanded ? "w-20 h-10" : "w-14 h-8"} ${active ? "text-accent" : "text-foreground/80"}`}
                />
              )}
            </div>
            <span
              className={`w-full rounded-md px-1.5 py-1 text-xs font-bold leading-tight line-clamp-1 ${
                active ? "bg-accent/15 text-accent" : "bg-rose-500/10 text-cobalt dark:bg-white/10 dark:text-foreground"
              }`}
            >
              {translateBody(locale, bt)}
            </span>
            <span className="text-xs text-muted leading-tight line-clamp-1 min-h-[1.1em]">{meta.hint}</span>
          </button>
        );
      })}
    </div>
  );

  const renderBrandGrid = (expanded: boolean) => (
    <div
      className={`grid ${
        expanded
          ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
          : "grid-cols-1 gap-2 max-h-72 overflow-y-auto pr-0.5"
      }`}
    >
      {brands.map((b) => {
        const active = brandFilter === b.id;
        return (
          <button
            key={b.id}
            type="button"
            aria-pressed={active}
            onClick={() => setBrandFilter(active ? "all" : b.id)}
            className={`flex items-center rounded-[14px] text-left border transition ${
              expanded ? "gap-3 px-3 py-2.5" : "gap-2 px-2 py-1.5"
            } ${
              active ? "border-accent bg-accent-soft text-accent" : "border-border bg-surface-2/60 hover:border-accent/50"
            }`}
          >
            {b.logo ? (
              <span className="w-[3cm] h-[2cm] px-1.5 py-1 rounded-lg bg-white border border-border/60 shrink-0 flex items-center justify-center overflow-hidden">
                <SmartImage
                  logo
                  src={b.logo}
                  alt=""
                  width={113}
                  height={76}
                  className="max-w-full max-h-full w-auto h-auto object-contain"
                />
              </span>
            ) : (
              <span className="w-[3cm] h-[2cm] rounded-lg bg-surface border border-border shrink-0 flex items-center justify-center text-sm font-extrabold text-muted">
                {b.name.slice(0, 2).toUpperCase()}
              </span>
            )}
            <span className={`${expanded ? "text-sm" : "text-xs"} font-semibold truncate`}>{b.name}</span>
            {"count" in b && typeof b.count === "number" && (
              <span className="ml-auto shrink-0 rounded-full bg-cobalt/10 px-2 py-0.5 text-xs font-bold text-cobalt">{b.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );

  const FiltersPanel = (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="font-display font-bold text-base">{t("filters")}</h3>
        <button type="button" onClick={resetFilters} className="text-xs font-semibold text-coral hover:underline">
          {t("resetAll")}
        </button>
      </div>

      {exRange && (
        <button
          type="button"
          onClick={() => setExRange(null)}
          className="inline-flex items-center gap-1.5 rounded-full border border-accent bg-accent-soft text-accent px-3 py-1.5 text-xs font-semibold"
          aria-label="Remove budget filter"
        >
          {t("exShowroom")} ₹{(exRange[0] / 100000).toFixed(1)}
          {exRange[1] < Number.MAX_SAFE_INTEGER ? ` – ${(exRange[1] / 100000).toFixed(1)}` : "+"} Lakh <X className="w-3.5 h-3.5" />
        </button>
      )}

      <div>
        <label className="block text-xs font-bold uppercase text-muted mb-1.5">
          {t("maxOnRoadBudget")}: {maxBudget >= sliderMax ? t("any") : `₹${(maxBudget / 100000).toFixed(1)} Lakh`}
        </label>
        <input
          type="range"
          min={sliderMin}
          max={sliderMax}
          step={sliderStep}
          value={maxBudget}
          onChange={(e) => setMaxBudget(Number(e.target.value))}
          className="w-full accent-cobalt"
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs font-bold uppercase text-muted">{t("maxMonthlyEmi")}</span>
          {maxMonthlyEmi !== null && (
            <button type="button" onClick={() => setMaxMonthlyEmi(null)} className="text-xs font-semibold text-accent hover:underline">
              {t("any")}
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {emiBuckets.map((cap) => {
            const on = maxMonthlyEmi === cap;
            return (
              <button
                key={cap}
                type="button"
                aria-pressed={on}
                onClick={() => setMaxMonthlyEmi(on ? null : cap)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold border transition ${
                  on ? "bg-accent-soft text-accent border-accent" : "bg-surface-2 border-border hover:border-accent/50"
                }`}
              >
                ≤ ₹{(cap / 1000).toFixed(cap % 1000 === 0 ? 0 : 1)}k/{locale === "hi" ? "माह" : "mo"}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold uppercase text-muted">
            {mode === "BIKE" ? t("bodyStyle") : t("bodyType")}
          </span>
          {bodyFilter !== "all" && (
            <button type="button" onClick={() => setBodyFilter("all")} className="text-xs font-semibold text-accent hover:underline">
              {t("any")}
            </button>
          )}
        </div>
        {renderBodyStyleGrid(false)}
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold uppercase text-muted">{t("fuel")}</span>
          {fuelFilter !== "all" && (
            <button type="button" onClick={() => setFuelFilter("all")} className="text-xs font-semibold text-accent hover:underline">
              {t("any")}
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {fuels.map((f) => {
            const active = fuelFilter.toLowerCase() === f.toLowerCase();
            return (
              <button
                key={f}
                type="button"
                aria-pressed={active}
                onClick={() => setFuelFilter(active ? "all" : f)}
                className={`flex items-center justify-center rounded-lg px-3 py-2 text-center border transition ${
                  active ? "border-accent bg-accent-soft text-accent" : "border-border bg-surface-2/60 hover:border-accent/50"
                }`}
              >
                <span className="text-xs font-semibold truncate">{translateFuel(locale, f)}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold uppercase text-muted">{t("brandFilter")}</span>
          {brandFilter !== "all" && (
            <button type="button" onClick={() => setBrandFilter("all")} className="text-xs font-semibold text-accent hover:underline">
              {t("any")}
            </button>
          )}
        </div>
        {renderBrandGrid(false)}
      </div>

      <div>
        <label className="block text-xs font-bold uppercase text-muted mb-1.5">Transmission</label>
        <select
          value={transFilter}
          onChange={(e) => setTransFilter(e.target.value)}
          className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border text-xs"
        >
          <option value="all">All Transmissions</option>
          {mode === "BIKE" ? (
            BIKE_TRANSMISSIONS.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))
          ) : (
            <>
              <option value="Automatic">Automatic</option>
              <option value="Manual">Manual</option>
            </>
          )}
        </select>
      </div>

      {(mode === "CAR" || mode === "ALL") && (
        <div>
          <label className="block text-xs font-bold uppercase text-muted mb-1.5">{t("seatingCapacity")}</label>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSeatingFilter("all")}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold border transition ${
                seatingFilter === "all" ? "bg-accent text-white border-accent" : "bg-surface-2 border-border"
              }`}
            >
              Any
            </button>
            {CAR_SEATING_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSeatingFilter(seatingFilter === opt.id ? "all" : opt.id)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold border transition ${
                  seatingFilter === opt.id ? "bg-accent text-white border-accent" : "bg-surface-2 border-border hover:border-accent/50"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {mode === "TRUCK" || mode === "AUTO" || mode === "BUS" ? (
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase text-muted mb-1.5">GVW / Tonnage</label>
            <div className="flex flex-wrap gap-1.5">
              {GVW_BANDS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setGvwFilter(b.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold border transition ${
                    gvwFilter === b.id ? "bg-emerald-600 text-white border-emerald-600" : "bg-surface-2 border-border"
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-muted mb-1.5">Payload Capacity</label>
            <div className="flex flex-wrap gap-1.5">
              {PAYLOAD_BANDS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setPayloadFilter(b.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold border transition ${
                    payloadFilter === b.id ? "bg-cobalt text-white border-cobalt" : "bg-surface-2 border-border"
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          {axleOptions.length > 0 && (
            <div>
              <label className="block text-xs font-bold uppercase text-muted mb-1.5">Axle Configuration</label>
              <select
                value={axleFilter}
                onChange={(e) => setAxleFilter(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border text-xs"
              >
                <option value="all">All Axles</option>
                {axleOptions.map((ax) => (
                  <option key={ax} value={ax}>{ax}</option>
                ))}
              </select>
            </div>
          )}

          {seatingOptions.length > 0 && (
            <div>
              <label className="block text-xs font-bold uppercase text-muted mb-1.5">Seating Capacity</label>
              <select
                value={seatingFilter}
                onChange={(e) => setSeatingFilter(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border text-xs"
              >
                <option value="all">Any Seating</option>
                {seatingOptions.map((s) => (
                  <option key={s} value={String(s)}>{s} Seater</option>
                ))}
              </select>
            </div>
          )}
        </div>
      ) : (
        <div>
          <label className="block text-xs font-bold uppercase text-muted mb-1.5">Must-Have Features</label>
          <div className="flex flex-wrap gap-1.5">
            {featureOptions.map((feat) => {
              const active = featureFilters.includes(feat.key);
              return (
                <button
                  key={feat.key}
                  type="button"
                  onClick={() => toggleFeature(feat.key)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold border transition ${
                    active ? "bg-cobalt text-white border-cobalt" : "bg-surface-2 border-border hover:border-cobalt/50"
                  }`}
                >
                  {feat.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {mode === "BIKE" && (
        <div>
          <label className="block text-xs font-bold uppercase text-muted mb-1.5">Displacement (CC)</label>
          <div className="flex flex-wrap gap-1.5">
            {CC_BANDS.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setCcFilter(b.id)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold border transition ${
                  ccFilter === b.id ? "bg-coral text-white border-coral" : "bg-surface-2 border-border"
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-5">
        <div className="flex items-center gap-4 min-w-0">
          {lead}
          <div className="min-w-0">
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl">{title}</h1>
            <p className="text-sm text-muted mt-1">{subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setActivePopup("brand")}
            className={`inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg border text-xs font-semibold transition ${
              brandFilter !== "all"
                ? "border-accent bg-accent-soft text-accent"
                : "border-border bg-surface hover:border-accent/50"
            }`}
          >
            <span>{selectedBrand ? selectedBrand.name : t("brandFilter")}</span>
            <ChevronDown className="w-3.5 h-3.5 opacity-70" />
          </button>

          <button
            type="button"
            onClick={() => setActivePopup("body")}
            className={`inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg border text-xs font-semibold transition ${
              bodyFilter !== "all"
                ? "border-accent bg-accent-soft text-accent"
                : "border-border bg-surface hover:border-accent/50"
            }`}
          >
            <span>
              {bodyFilter !== "all"
                ? translateBody(locale, bodyFilter)
                : mode === "BIKE"
                ? t("bodyStyle")
                : t("bodyType")}
            </span>
            <ChevronDown className="w-3.5 h-3.5 opacity-70" />
          </button>

          <button
            type="button"
            onClick={() => setActivePopup("all")}
            className={`inline-flex items-center gap-2 h-10 px-4 rounded-lg border text-xs font-semibold transition ${
              activeFilterCount > 0
                ? "border-accent bg-accent-soft text-accent"
                : "border-border bg-surface hover:border-accent/50"
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>{t("filters")}</span>
            {activeFilterCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-accent text-white text-xs font-bold">
                {activeFilterCount}
              </span>
            )}
          </button>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            aria-label="Sort vehicles"
            className="h-10 px-3 rounded-lg bg-surface border border-border text-xs font-semibold"
          >
            <option value="popularity">{t("sortPopularity")}</option>
            <option value="price-asc">{t("sortPriceAsc")}</option>
            <option value="price-desc">{t("sortPriceDesc")}</option>
            <option value="mileage">{t("sortMileage")}</option>
            <option value="newest">{t("sortNewest")}</option>
          </select>
        </div>
      </div>

      {typeTabs && (
        <div role="tablist" aria-label="Vehicle type" className="flex flex-wrap gap-2">
          {(["all", ...typeTabs] as const).map((k) => {
            const on = typeFilter === k;
            const n = k === "all" ? allItems.length : (typeCounts[k] ?? 0);
            const label = k === "all" ? (locale === "hi" ? "सभी" : "All") : locale === "hi" ? KIND_LABEL[k].hi : KIND_LABEL[k].en;
            return (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => selectType(k)}
                className={`inline-flex items-center gap-2 h-10 px-5 rounded-full border text-sm font-bold transition ${
                  on ? "border-cobalt bg-cobalt text-white" : "border-border bg-surface hover:border-cobalt/50"
                }`}
              >
                {label}
                <span className={`rounded-full px-2 py-0.5 text-xs ${on ? "bg-white/20" : "bg-surface-2 text-muted"}`}>{n}</span>
              </button>
            );
          })}
        </div>
      )}

      {topAd && <AdSlot ad={topAd} page={pagePath} citySlug={citySlug} variant="banner" />}

      <div className="space-y-5">
        <div aria-live="polite" className="text-xs font-semibold text-muted">
          {t("showingModels")} {visible.length} {t("ofModels")} {filtered.length} {t("modelsSuffix")}
        </div>

        {allItems.length === 0 ? (
          <div className="rounded-[14px] border border-border bg-surface p-12 text-center space-y-3">
            {mode === "BUS" && (
              <Image src="/brand/vehicle-types/bus.png?v=2" alt="" width={640} height={352} unoptimized className="mx-auto w-full max-w-md h-auto" />
            )}
            <p className="font-display font-bold text-lg">
              {locale === "hi" ? "वाहन जल्द जोड़े जाएंगे" : "No models added here yet"}
            </p>
            <p className="text-sm text-muted">
              {locale === "hi" ? "तब तक दूसरे वाहन देखें।" : "We are still adding this range. Browse other vehicles in the meantime."}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Link href="/new-trucks" className="rounded-lg bg-cobalt text-white px-5 py-2.5 text-xs font-semibold">
                {locale === "hi" ? "ट्रक देखें" : "See trucks"}
              </Link>
              <Link href="/new-cars" className="rounded-lg border border-border px-5 py-2.5 text-xs font-semibold hover:border-accent">
                {locale === "hi" ? "कारें देखें" : "See cars"}
              </Link>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-[14px] border border-border bg-surface p-12 text-center space-y-3">
            <p className="font-display font-bold text-lg">{t("noVehiclesMatch")}</p>
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-lg bg-cobalt text-white px-5 py-2.5 text-xs font-semibold"
            >
              {t("resetFilters")}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {visible.map((item, idx) => (
              <React.Fragment key={item.id}>
                <VehicleCard {...item} />
                {inlineAd && (idx + 1) % 8 === 0 && (
                  <div className="sm:col-span-2 lg:col-span-3 xl:col-span-4">
                    <AdSlot ad={inlineAd} page={pagePath} citySlug={citySlug} />
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
        )}

        {inlineAd && visible.length > 0 && visible.length < 8 && (
          <AdSlot ad={inlineAd} page={pagePath} citySlug={citySlug} />
        )}

        {visibleCount < filtered.length && (
          <div className="text-center pt-4">
            <button
              type="button"
              onClick={() => setVisibleCount((c) => c + 12)}
              className="rounded-lg border border-border bg-surface hover:bg-surface-2 px-6 py-3 text-xs font-bold transition"
            >
              {t("loadMoreModels")} ({filtered.length - visibleCount} {t("remaining")})
            </button>
          </div>
        )}
      </div>

      {bottomAd && <AdSlot ad={bottomAd} page={pagePath} citySlug={citySlug} variant="banner" />}

      {activePopup && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActivePopup(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={
              activePopup === "brand"
                ? t("brandFilter")
                : activePopup === "body"
                ? mode === "BIKE"
                  ? t("bodyStyle")
                  : t("bodyType")
                : t("filters")
            }
            className={`w-full ${
              activePopup === "all" ? "max-w-lg" : activePopup === "brand" ? "max-w-4xl" : "max-w-2xl"
            } max-h-[88vh] bg-surface rounded-[14px] border border-border shadow-2xl flex flex-col overflow-hidden`}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-accent" />
                <h3 className="font-display font-bold text-base">
                  {activePopup === "brand"
                    ? t("brandFilter")
                    : activePopup === "body"
                    ? mode === "BIKE"
                      ? t("bodyStyle")
                      : t("bodyType")
                    : t("filters")}
                </h3>
              </div>
              <div className="flex items-center gap-3">
                {activePopup === "brand" && brandFilter !== "all" && (
                  <button type="button" onClick={() => setBrandFilter("all")} className="text-xs font-semibold text-coral hover:underline">
                    {t("any")}
                  </button>
                )}
                {activePopup === "body" && bodyFilter !== "all" && (
                  <button type="button" onClick={() => setBodyFilter("all")} className="text-xs font-semibold text-coral hover:underline">
                    {t("any")}
                  </button>
                )}
                {activePopup === "all" && activeFilterCount > 0 && (
                  <button type="button" onClick={resetFilters} className="text-xs font-semibold text-coral hover:underline">
                    {t("resetAll")}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActivePopup(null)}
                  className="p-1.5 rounded-lg hover:bg-surface-2 transition"
                  aria-label="Close filters"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              {activePopup === "brand"
                ? renderBrandGrid(true)
                : activePopup === "body"
                ? renderBodyStyleGrid(true)
                : FiltersPanel}
            </div>
            <div className="p-4 border-t border-border bg-surface flex items-center gap-3">
              <button
                type="button"
                onClick={() => setActivePopup(null)}
                className="w-full h-11 rounded-lg bg-cobalt text-white text-xs font-bold hover:opacity-95 transition"
              >
                {t("applyFilters")} ({filtered.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

