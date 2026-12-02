"use client";

import React, { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";
import { VehicleCard, type VehicleCardProps } from "./VehicleCard";
import { AdSlot, type AdData } from "./AdSlot";
import { passesBudget, sortByPrice } from "@/lib/listing-filters";
import { BIKE_TRANSMISSIONS, CAR_TRANSMISSIONS, matchesTransmissionFilter } from "@/lib/transmissions";

export interface ListingItem extends VehicleCardProps {
  brandId: string;
  transmission: string;
  transmissions?: string[];
  features?: string[];
  engineCc: number;
  gvwKg?: number;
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
  { id: "0-2000", label: "≤ 2T (Mini)" },
  { id: "2000-5000", label: "2T – 5T (Pickup/LCV)" },
  { id: "5000-16500", label: "5T – 16.5T (ICV)" },
  { id: "16500+", label: "16.5T+ (Heavy)" },
];

export function ListingClient({
  title,
  subtitle,
  items,
  brands,
  mode,
  inlineAd,
  pagePath,
  citySlug,
  initialMaxBudget,
}: {
  title: string;
  subtitle: string;
  items: ListingItem[];
  brands: Array<{ id: string; name: string }>;
  mode: "CAR" | "BIKE" | "TRUCK" | "ALL";
  inlineAd: AdData | null;
  pagePath: string;
  citySlug: string;
  initialMaxBudget?: number;
}) {
  const [brandFilter, setBrandFilter] = useState("all");
  // Deep-link filters (home search card): ?body=SUV&fuel=Electric&trans=Automatic&cc=110-160&budget=500000-1000000
  // budget is an ex-showroom range — the same rule the home search card uses to count results.
  const params = useSearchParams();
  const [bodyFilter, setBodyFilter] = useState(() => params.get("body") || "all");
  const [fuelFilter, setFuelFilter] = useState(() => params.get("fuel") || "all");
  const [exRange, setExRange] = useState<[number, number] | null>(() => {
    const m = (params.get("budget") || "").match(/^(\d+)-(\d+)?$/);
    return m ? [Number(m[1]), m[2] ? Number(m[2]) : Number.MAX_SAFE_INTEGER] : null;
  });
  const [transFilter, setTransFilter] = useState(() => params.get("trans") || "all");
  const [ccFilter, setCcFilter] = useState(() => params.get("cc") || "all");
  const [gvwFilter, setGvwFilter] = useState("all");
  const [featureFilters, setFeatureFilters] = useState<string[]>([]);
  const sliderMax = mode === "BIKE" ? 1500000 : 8000000;
  const [maxBudget, setMaxBudget] = useState(initialMaxBudget ?? (mode === "BIKE" ? 1500000 : 8000000));
  const [sortBy, setSortBy] = useState<"popularity" | "price-asc" | "price-desc" | "mileage" | "newest">("popularity");
  const [visibleCount, setVisibleCount] = useState(12);
  const [mobileFilters, setMobileFilters] = useState(false);

  const bodyTypes = useMemo(() => Array.from(new Set(items.map((i) => i.bodyType))).sort(), [items]);
  const fuels = useMemo(() => Array.from(new Set(items.flatMap((i) => i.fuels))).sort(), [items]);
  const featureOptions = mode === "BIKE" ? BIKE_FEATURE_FILTERS : CAR_FEATURE_FILTERS;

  const toggleFeature = (key: string) =>
    setFeatureFilters((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));

  const filtered = useMemo(() => {
    let list = items.filter((item) => {
      if (brandFilter !== "all" && item.brandId !== brandFilter) return false;
      if (bodyFilter !== "all" && item.bodyType !== bodyFilter) return false;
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
        if (gvwFilter === "0-2000" && gvw > 2000) return false;
        if (gvwFilter === "2000-5000" && (gvw <= 2000 || gvw > 5000)) return false;
        if (gvwFilter === "5000-16500" && (gvw <= 5000 || gvw > 16500)) return false;
        if (gvwFilter === "16500+" && gvw <= 16500) return false;
      }
      return true;
    });

    if (sortBy === "price-asc") list = sortByPrice(list, "asc");
    if (sortBy === "price-desc") list = sortByPrice(list, "desc");
    if (sortBy === "mileage") list = [...list].sort((a, b) => (b.mileage ?? b.rangeKm ?? 0) - (a.mileage ?? a.rangeKm ?? 0));
    if (sortBy === "newest") list = [...list].sort((a, b) => b.createdAtMs - a.createdAtMs);
    return list;
  }, [items, brandFilter, bodyFilter, fuelFilter, transFilter, featureFilters, ccFilter, gvwFilter, maxBudget, exRange, sliderMax, sortBy]);

  const visible = filtered.slice(0, visibleCount);

  const resetFilters = () => {
    setBrandFilter("all");
    setBodyFilter("all");
    setFuelFilter("all");
    setTransFilter("all");
    setFeatureFilters([]);
    setCcFilter("all");
    setGvwFilter("all");
    setMaxBudget(mode === "BIKE" ? 1500000 : 8000000);
    setExRange(null);
  };

  const FiltersPanel = (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="font-display font-bold text-base">Filters</h3>
        <button type="button" onClick={resetFilters} className="text-xs font-semibold text-coral hover:underline">
          Reset all
        </button>
      </div>

      {exRange && (
        <button
          type="button"
          onClick={() => setExRange(null)}
          className="inline-flex items-center gap-1.5 rounded-full border border-accent bg-accent-soft text-accent px-3 py-1.5 text-xs font-semibold"
          aria-label="Remove budget filter"
        >
          Ex-showroom ₹{(exRange[0] / 100000).toFixed(1)}
          {exRange[1] < Number.MAX_SAFE_INTEGER ? ` – ${(exRange[1] / 100000).toFixed(1)}` : "+"} Lakh <X className="w-3.5 h-3.5" />
        </button>
      )}

      <div>
        <label className="block text-xs font-bold uppercase text-muted mb-1.5">
          Max on-road budget: {maxBudget >= sliderMax ? "Any" : `₹${(maxBudget / 100000).toFixed(1)} Lakh`}
        </label>
        <input
          type="range"
          min={mode === "BIKE" ? 75000 : 500000}
          max={mode === "BIKE" ? 1500000 : 8000000}
          step={mode === "BIKE" ? 25000 : 100000}
          value={maxBudget}
          onChange={(e) => setMaxBudget(Number(e.target.value))}
          className="w-full accent-cobalt"
        />
      </div>

      <div>
        <label className="block text-xs font-bold uppercase text-muted mb-1.5">Brand</label>
        <select
          value={brandFilter}
          onChange={(e) => setBrandFilter(e.target.value)}
          className="w-full h-10 px-3 rounded-[10px] bg-surface-2 border border-border text-xs"
        >
          <option value="all">All Brands</option>
          {brands.map((b) => (
            <option key={b.id} value={b.id}>{b.name}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-bold uppercase text-muted mb-1.5">
          {mode === "BIKE" ? "Body Style" : "Body Type"}
        </label>
        <select
          value={bodyFilter}
          onChange={(e) => setBodyFilter(e.target.value)}
          className="w-full h-10 px-3 rounded-[10px] bg-surface-2 border border-border text-xs"
        >
          <option value="all">All Styles</option>
          {bodyTypes.map((bt) => (
            <option key={bt} value={bt}>{bt}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-bold uppercase text-muted mb-1.5">Fuel</label>
        <select
          value={fuelFilter}
          onChange={(e) => setFuelFilter(e.target.value)}
          className="w-full h-10 px-3 rounded-[10px] bg-surface-2 border border-border text-xs"
        >
          <option value="all">All Fuel Types</option>
          {fuels.map((f) => (
            <option key={f} value={f}>{f}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-bold uppercase text-muted mb-1.5">Transmission</label>
        <select
          value={transFilter}
          onChange={(e) => setTransFilter(e.target.value)}
          className="w-full h-10 px-3 rounded-[10px] bg-surface-2 border border-border text-xs"
        >
          <option value="all">All Transmissions</option>
          {mode === "BIKE" ? (
            BIKE_TRANSMISSIONS.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))
          ) : (
            <>
              <option value="All Automatics">All Automatics (AMT / AT / CVT / DCT / EV)</option>
              {CAR_TRANSMISSIONS.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </>
          )}
        </select>
      </div>

      {mode === "TRUCK" ? (
        <div>
          <label className="block text-xs font-bold uppercase text-muted mb-1.5">GVW / Tonnage</label>
          <div className="flex flex-wrap gap-1.5">
            {GVW_BANDS.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setGvwFilter(b.id)}
                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold border transition ${
                  gvwFilter === b.id ? "bg-emerald-600 text-white border-emerald-600" : "bg-surface-2 border-border"
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>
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
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold border transition ${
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
                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold border transition ${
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
        <div>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl">{title}</h1>
          <p className="text-sm text-muted mt-1">{subtitle}</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFilters(true)}
            className="lg:hidden inline-flex items-center gap-1.5 h-10 px-3.5 rounded-[10px] border border-border bg-surface text-xs font-semibold"
          >
            <SlidersHorizontal className="w-4 h-4" /> Filters
          </button>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            aria-label="Sort vehicles"
            className="h-10 px-3 rounded-[10px] bg-surface border border-border text-xs font-semibold"
          >
            <option value="popularity">Sort: Popularity</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="mileage">Best Mileage / Range</option>
            <option value="newest">Newest First</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <aside className="hidden lg:block rounded-[14px] border border-border bg-surface p-5 h-fit sticky top-28">
          {FiltersPanel}
        </aside>

        <div className="lg:col-span-3 space-y-5">
          <div aria-live="polite" className="text-xs font-semibold text-muted">
            Showing {visible.length} of {filtered.length} models
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-[14px] border border-border bg-surface p-12 text-center space-y-3">
              <p className="font-display font-bold text-lg">No vehicles match your filters</p>
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-[10px] bg-cobalt text-white px-5 py-2.5 text-xs font-semibold"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {visible.map((item, idx) => (
                <React.Fragment key={item.id}>
                  <VehicleCard {...item} />
                  {inlineAd && (idx + 1) % 8 === 0 && (
                    <div className="sm:col-span-2 xl:col-span-3">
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
                className="rounded-[10px] border border-border bg-surface hover:bg-surface-2 px-6 py-3 text-xs font-bold transition"
              >
                Load More Models ({filtered.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </div>
      </div>

      {mobileFilters && (
        <div className="fixed inset-0 z-50 bg-black/60 flex justify-end lg:hidden">
          <div className="w-80 bg-surface h-full p-5 overflow-y-auto space-y-4">
            <div className="flex justify-end">
              <button onClick={() => setMobileFilters(false)} className="p-2" aria-label="Close filters">
                <X className="w-5 h-5" />
              </button>
            </div>
            {FiltersPanel}
            <button
              onClick={() => setMobileFilters(false)}
              className="w-full h-11 rounded-[10px] bg-cobalt text-white text-xs font-bold"
            >
              Apply Filters ({filtered.length})
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

