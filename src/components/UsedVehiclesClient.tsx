"use client";

import React, { useMemo, useState } from "react";
import { BadgeCheck, MapPin, Plus, Search, ShieldCheck, SlidersHorizontal, Store, X } from "lucide-react";
import { formatINR } from "@/lib/utils";

type VType = "CAR" | "BIKE" | "TRUCK" | "AUTO";

export type UsedListingView = {
  id: string;
  type: VType;
  sellerType?: "INDIVIDUAL" | "DEALER";
  sellerVerified?: boolean;
  brandName: string;
  modelName: string;
  bodyType: string;
  year: number;
  price: number;
  kmDriven: number;
  owners: number;
  fuel: string;
  transmission: string;
  city: string;
  state: string;
  description: string | null;
  images?: string[];
  createdAtMs?: number;
};

/** Every brand, body type and location for the vehicle type, not only those with listings today. */
export type UsedFilterOptions = {
  brands: string[];
  bodyTypes: string[];
  locations: Array<{ state: string; cities: string[] }>;
};

const SAMPLE_LISTINGS: UsedListingView[] = [
  { id: "sample-car", type: "CAR", brandName: "Sample", modelName: "Family SUV (Example)", bodyType: "SUV", year: 2023, price: 1450000, kmDriven: 18000, owners: 1, fuel: "Petrol", transmission: "Automatic", city: "New Delhi", state: "Delhi", description: "Example listing — not available for purchase." },
  { id: "sample-bike", type: "BIKE", brandName: "Sample", modelName: "Premium Commuter", bodyType: "Commuter", year: 2024, price: 145000, kmDriven: 8200, owners: 1, fuel: "Petrol", transmission: "Manual", city: "Pune", state: "Maharashtra", description: "Example listing — not available for purchase." },
  { id: "sample-truck", type: "TRUCK", brandName: "Sample", modelName: "Light Commercial Truck", bodyType: "Mini Truck", year: 2022, price: 780000, kmDriven: 62000, owners: 1, fuel: "Diesel", transmission: "Manual", city: "Ahmedabad", state: "Gujarat", description: "Example listing — not available for purchase." },
  { id: "sample-auto", type: "AUTO", brandName: "Sample", modelName: "Electric Passenger 3-Wheeler", bodyType: "Auto Rickshaw", year: 2024, price: 260000, kmDriven: 11000, owners: 1, fuel: "Electric", transmission: "Automatic", city: "Bengaluru", state: "Karnataka", description: "Example listing — not available for purchase." },
];

const L = 100_000; // one lakh
type Range = { label: string; min: number | null; max: number | null };
const PRICE_RANGES: Record<VType, Range[]> = {
  BIKE: [
    { label: "Under ₹50,000", min: null, max: 50_000 },
    { label: "₹50,000 – ₹1 Lakh", min: 50_000, max: L },
    { label: "₹1 – 2 Lakh", min: L, max: 2 * L },
    { label: "₹2 – 5 Lakh", min: 2 * L, max: 5 * L },
    { label: "Above ₹5 Lakh", min: 5 * L, max: null },
  ],
  CAR: [
    { label: "Under ₹3 Lakh", min: null, max: 3 * L },
    { label: "₹3 – 5 Lakh", min: 3 * L, max: 5 * L },
    { label: "₹5 – 10 Lakh", min: 5 * L, max: 10 * L },
    { label: "₹10 – 20 Lakh", min: 10 * L, max: 20 * L },
    { label: "Above ₹20 Lakh", min: 20 * L, max: null },
  ],
  TRUCK: [
    { label: "Under ₹5 Lakh", min: null, max: 5 * L },
    { label: "₹5 – 10 Lakh", min: 5 * L, max: 10 * L },
    { label: "₹10 – 20 Lakh", min: 10 * L, max: 20 * L },
    { label: "₹20 – 40 Lakh", min: 20 * L, max: 40 * L },
    { label: "Above ₹40 Lakh", min: 40 * L, max: null },
  ],
  AUTO: [
    { label: "Under ₹1 Lakh", min: null, max: L },
    { label: "₹1 – 2 Lakh", min: L, max: 2 * L },
    { label: "₹2 – 3 Lakh", min: 2 * L, max: 3 * L },
    { label: "Above ₹3 Lakh", min: 3 * L, max: null },
  ],
};
const BASE_FUELS: Record<VType, string[]> = {
  CAR: ["Petrol", "Diesel", "CNG", "Electric", "Hybrid"],
  BIKE: ["Petrol", "Electric"],
  TRUCK: ["Diesel", "CNG", "Electric"],
  AUTO: ["CNG", "LPG", "Petrol", "Diesel", "Electric"],
};
const YEAR_OPTIONS = [2024, 2022, 2020, 2018, 2015];
const KM_OPTIONS = [10_000, 25_000, 50_000, 75_000, 100_000];
const OWNER_OPTIONS = [
  { value: "1", label: "1st owner" },
  { value: "2", label: "2nd owner" },
  { value: "3+", label: "3+ owners" },
];
const SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "km-asc", label: "Kilometres: low to high" },
  { value: "year-desc", label: "Year: newest model" },
] as const;
type SortKey = (typeof SORTS)[number]["value"];

const NOUN: Record<VType, { one: string; pitch: string }> = {
  CAR: { one: "Car", pitch: "car" },
  BIKE: { one: "Bike", pitch: "bike or scooter" },
  TRUCK: { one: "Truck", pitch: "truck, pickup or tipper" },
  AUTO: { one: "Auto (3-Wheeler)", pitch: "auto rickshaw or 3-wheeler" },
};

const DEFAULT_BODY: Record<VType, string> = { CAR: "Hatchback", BIKE: "Commuter", TRUCK: "Mini Truck", AUTO: "Auto Rickshaw" };

type Filters = {
  q: string;
  state: string;
  city: string;
  brands: string[];
  bodyTypes: string[];
  price: number | null; // index into PRICE_RANGES
  priceMin: string;
  priceMax: string;
  yearMin: number | null;
  kmMax: number | null;
  fuels: string[];
  transmissions: string[];
  owners: string[];
  sellerType: "all" | "INDIVIDUAL" | "DEALER";
};
const EMPTY: Filters = {
  q: "", state: "", city: "", brands: [], bodyTypes: [], price: null, priceMin: "", priceMax: "",
  yearMin: null, kmMax: null, fuels: [], transmissions: [], owners: [], sellerType: "all",
};

const lc = (s: string) => s.trim().toLowerCase();
const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
const ownerKey = (n: number) => (n >= 3 ? "3+" : String(n));

export function UsedVehiclesClient({
  title,
  subtitle,
  vehicleType,
  initialListings,
  filterOptions,
  defaultCity,
  defaultState,
  publicUploads = false,
  marketplaceEnabled = false,
}: {
  title: string;
  subtitle: string;
  vehicleType: VType;
  initialListings: UsedListingView[];
  filterOptions: UsedFilterOptions;
  defaultCity: string;
  defaultState: string;
  publicUploads?: boolean;
  marketplaceEnabled?: boolean;
}) {
  const [f, setF] = useState<Filters>(EMPTY);
  const [sort, setSort] = useState<SortKey>("newest");
  const [brandSearch, setBrandSearch] = useState("");
  const [showAllBrands, setShowAllBrands] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [openPost, setOpenPost] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => setF((prev) => ({ ...prev, [k]: v }));

  const [form, setForm] = useState({
    sellerType: "INDIVIDUAL" as "INDIVIDUAL" | "DEALER",
    brandName: "",
    modelName: "",
    bodyType: DEFAULT_BODY[vehicleType],
    year: 2022,
    price: vehicleType === "AUTO" ? 165000 : vehicleType === "BIKE" ? 75000 : 650000,
    kmDriven: 28000,
    owners: 1,
    fuel: BASE_FUELS[vehicleType][0],
    transmission: "Manual",
    city: defaultCity,
    state: defaultState,
    sellerName: "",
    sellerPhone: "",
    description: "",
  });

  const displayedListings = useMemo(
    () =>
      marketplaceEnabled
        ? initialListings
        : initialListings.length > 0
          ? initialListings
          : SAMPLE_LISTINGS.filter((listing) => listing.type === vehicleType),
    [initialListings, marketplaceEnabled, vehicleType]
  );

  const fuels = useMemo(() => uniq([...BASE_FUELS[vehicleType], ...displayedListings.map((l) => l.fuel)]), [displayedListings, vehicleType]);
  const transmissions = useMemo(() => uniq(["Manual", "Automatic", ...displayedListings.map((l) => l.transmission)]), [displayedListings]);
  const states = filterOptions.locations.map((l) => l.state);
  const cities = useMemo(
    () =>
      f.state
        ? (filterOptions.locations.find((l) => l.state === f.state)?.cities ?? [])
        : uniq(filterOptions.locations.flatMap((l) => l.cities)),
    [f.state, filterOptions.locations]
  );

  const filtered = useMemo(() => {
    const range = f.price !== null ? PRICE_RANGES[vehicleType][f.price] : null;
    const minP = Number(f.priceMin) || range?.min || null;
    const maxP = Number(f.priceMax) || range?.max || null;
    const q = lc(f.q);
    const brands = new Set(f.brands.map(lc));
    const bodies = new Set(f.bodyTypes.map(lc));
    const fuelSet = new Set(f.fuels.map(lc));
    const trans = new Set(f.transmissions.map(lc));
    const list = displayedListings.filter(
      (l) =>
        (!q || lc(`${l.brandName} ${l.modelName}`).includes(q)) &&
        (!f.state || lc(l.state) === lc(f.state)) &&
        (!f.city || lc(l.city) === lc(f.city)) &&
        (brands.size === 0 || brands.has(lc(l.brandName))) &&
        (bodies.size === 0 || bodies.has(lc(l.bodyType))) &&
        (minP === null || l.price >= minP) &&
        (maxP === null || l.price <= maxP) &&
        (f.yearMin === null || l.year >= f.yearMin) &&
        (f.kmMax === null || l.kmDriven <= f.kmMax) &&
        (fuelSet.size === 0 || fuelSet.has(lc(l.fuel))) &&
        (trans.size === 0 || trans.has(lc(l.transmission))) &&
        (f.owners.length === 0 || f.owners.includes(ownerKey(l.owners))) &&
        (f.sellerType === "all" || (l.sellerType ?? "INDIVIDUAL") === f.sellerType)
    );
    const by: Record<SortKey, (a: UsedListingView, b: UsedListingView) => number> = {
      newest: (a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0),
      "price-asc": (a, b) => a.price - b.price,
      "price-desc": (a, b) => b.price - a.price,
      "km-asc": (a, b) => a.kmDriven - b.kmDriven,
      "year-desc": (a, b) => b.year - a.year,
    };
    return [...list].sort(by[sort]);
  }, [displayedListings, f, sort, vehicleType]);

  const count = (pick: (l: UsedListingView) => string, value: string) =>
    displayedListings.filter((l) => lc(pick(l)) === lc(value)).length;

  const visibleBrands = useMemo(() => {
    const q = lc(brandSearch);
    const all = filterOptions.brands.filter((b) => !q || lc(b).includes(q));
    // Selected brands always stay visible, even when collapsed.
    return showAllBrands || q ? all : uniq([...f.brands, ...all.slice(0, 12)]);
  }, [brandSearch, filterOptions.brands, showAllBrands, f.brands]);

  const chips: Array<{ label: string; clear: () => void }> = [
    ...(f.q ? [{ label: `"${f.q}"`, clear: () => set("q", "") }] : []),
    ...(f.state ? [{ label: f.state, clear: () => setF((p) => ({ ...p, state: "", city: "" })) }] : []),
    ...(f.city ? [{ label: f.city, clear: () => set("city", "") }] : []),
    ...f.brands.map((b) => ({ label: b, clear: () => set("brands", f.brands.filter((x) => x !== b)) })),
    ...f.bodyTypes.map((b) => ({ label: b, clear: () => set("bodyTypes", f.bodyTypes.filter((x) => x !== b)) })),
    ...(f.price !== null ? [{ label: PRICE_RANGES[vehicleType][f.price].label, clear: () => set("price", null) }] : []),
    ...(f.priceMin ? [{ label: `Min ${formatINR(Number(f.priceMin))}`, clear: () => set("priceMin", "") }] : []),
    ...(f.priceMax ? [{ label: `Max ${formatINR(Number(f.priceMax))}`, clear: () => set("priceMax", "") }] : []),
    ...(f.yearMin !== null ? [{ label: `${f.yearMin} & newer`, clear: () => set("yearMin", null) }] : []),
    ...(f.kmMax !== null ? [{ label: `Under ${f.kmMax.toLocaleString("en-IN")} km`, clear: () => set("kmMax", null) }] : []),
    ...f.fuels.map((v) => ({ label: v, clear: () => set("fuels", f.fuels.filter((x) => x !== v)) })),
    ...f.transmissions.map((v) => ({ label: v, clear: () => set("transmissions", f.transmissions.filter((x) => x !== v)) })),
    ...f.owners.map((v) => ({ label: OWNER_OPTIONS.find((o) => o.value === v)?.label ?? v, clear: () => set("owners", f.owners.filter((x) => x !== v)) })),
    ...(f.sellerType !== "all" ? [{ label: f.sellerType === "DEALER" ? "Dealer" : "Individual", clear: () => set("sellerType", "all") }] : []),
  ];

  const submitListing = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage(null);
    try {
      const res = await fetch("/api/used-vehicles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, type: vehicleType }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || "Please check all fields and try again.");
      } else {
        setMessage("Your used vehicle listing has been submitted for admin verification.");
        setOpenPost(false);
      }
    } catch {
      setMessage("Network error while submitting listing.");
    } finally {
      setSubmitting(false);
    }
  };

  const panel = (
    <div className="space-y-5 text-sm">
      <Section title="Search">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
          <input
            value={f.q}
            onChange={(e) => set("q", e.target.value)}
            placeholder="Brand or model"
            className="h-10 w-full pl-9 pr-3 rounded-[10px] bg-surface-2 border border-border text-sm"
          />
        </div>
      </Section>

      <Section title="Location">
        <select value={f.state} onChange={(e) => setF((p) => ({ ...p, state: e.target.value, city: "" }))} className={selectCls}>
          <option value="">All states</option>
          {states.map((s) => (
            <option key={s} value={s}>{s} ({displayedListings.filter((l) => lc(l.state) === lc(s)).length})</option>
          ))}
        </select>
        <select value={f.city} onChange={(e) => set("city", e.target.value)} className={`${selectCls} mt-2`}>
          <option value="">All cities</option>
          {cities.map((c) => (
            <option key={c} value={c}>{c} ({count((l) => l.city, c)})</option>
          ))}
        </select>
        {defaultCity && f.city !== defaultCity && (
          <button
            type="button"
            onClick={() => setF((p) => ({ ...p, state: defaultState, city: defaultCity }))}
            className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
          >
            <MapPin className="w-3.5 h-3.5" /> Near me: {defaultCity}
          </button>
        )}
      </Section>

      <Section title={`Brand (${filterOptions.brands.length})`}>
        {filterOptions.brands.length > 12 && (
          <input
            value={brandSearch}
            onChange={(e) => setBrandSearch(e.target.value)}
            placeholder="Find a brand"
            className="h-9 w-full mb-2 px-3 rounded-[10px] bg-surface-2 border border-border text-xs"
          />
        )}
        <div className="max-h-64 overflow-y-auto space-y-1 pr-1">
          {visibleBrands.map((b) => (
            <Check key={b} checked={f.brands.includes(b)} onChange={() => set("brands", toggle(f.brands, b))} label={b} n={count((l) => l.brandName, b)} />
          ))}
          {visibleBrands.length === 0 && <p className="text-xs text-muted">No brand matches “{brandSearch}”.</p>}
        </div>
        {!brandSearch && filterOptions.brands.length > 12 && (
          <button type="button" onClick={() => setShowAllBrands((v) => !v)} className="mt-2 text-xs font-semibold text-accent hover:underline">
            {showAllBrands ? "Show fewer" : `Show all ${filterOptions.brands.length} brands`}
          </button>
        )}
      </Section>

      <Section title={`Body type (${filterOptions.bodyTypes.length})`}>
        <div className="flex flex-wrap gap-1.5">
          {filterOptions.bodyTypes.map((b) => (
            <Chip key={b} active={f.bodyTypes.includes(b)} onClick={() => set("bodyTypes", toggle(f.bodyTypes, b))}>
              {b} <span className="opacity-60">({count((l) => l.bodyType, b)})</span>
            </Chip>
          ))}
        </div>
      </Section>

      <Section title="Price">
        <div className="space-y-1">
          {PRICE_RANGES[vehicleType].map((r, i) => (
            <label key={r.label} className="flex items-center gap-2 cursor-pointer">
              <input type="radio" name="price" checked={f.price === i} onChange={() => setF((p) => ({ ...p, price: i, priceMin: "", priceMax: "" }))} className="accent-[var(--accent)]" />
              <span>{r.label}</span>
            </label>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <input type="number" min={0} inputMode="numeric" placeholder="Min ₹" value={f.priceMin} onChange={(e) => setF((p) => ({ ...p, priceMin: e.target.value, price: null }))} className="h-9 px-2 rounded-[10px] bg-surface-2 border border-border text-xs" />
          <input type="number" min={0} inputMode="numeric" placeholder="Max ₹" value={f.priceMax} onChange={(e) => setF((p) => ({ ...p, priceMax: e.target.value, price: null }))} className="h-9 px-2 rounded-[10px] bg-surface-2 border border-border text-xs" />
        </div>
      </Section>

      <Section title="Model year">
        <div className="flex flex-wrap gap-1.5">
          {YEAR_OPTIONS.map((y) => (
            <Chip key={y} active={f.yearMin === y} onClick={() => set("yearMin", f.yearMin === y ? null : y)}>{y} & newer</Chip>
          ))}
        </div>
      </Section>

      <Section title="Kilometres driven">
        <div className="flex flex-wrap gap-1.5">
          {KM_OPTIONS.map((k) => (
            <Chip key={k} active={f.kmMax === k} onClick={() => set("kmMax", f.kmMax === k ? null : k)}>Under {k.toLocaleString("en-IN")} km</Chip>
          ))}
        </div>
      </Section>

      <Section title="Fuel">
        <div className="flex flex-wrap gap-1.5">
          {fuels.map((v) => (
            <Chip key={v} active={f.fuels.includes(v)} onClick={() => set("fuels", toggle(f.fuels, v))}>{v}</Chip>
          ))}
        </div>
      </Section>

      <Section title="Transmission">
        <div className="flex flex-wrap gap-1.5">
          {transmissions.map((v) => (
            <Chip key={v} active={f.transmissions.includes(v)} onClick={() => set("transmissions", toggle(f.transmissions, v))}>{v}</Chip>
          ))}
        </div>
      </Section>

      <Section title="Owners">
        <div className="flex flex-wrap gap-1.5">
          {OWNER_OPTIONS.map((o) => (
            <Chip key={o.value} active={f.owners.includes(o.value)} onClick={() => set("owners", toggle(f.owners, o.value))}>{o.label}</Chip>
          ))}
        </div>
      </Section>

      <Section title="Seller">
        <div className="flex flex-wrap gap-1.5">
          {(["all", "INDIVIDUAL", "DEALER"] as const).map((v) => (
            <Chip key={v} active={f.sellerType === v} onClick={() => set("sellerType", v)}>
              {v === "all" ? "All sellers" : v === "DEALER" ? "Dealer / showroom" : "Individual owner"}
            </Chip>
          ))}
        </div>
      </Section>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      {!marketplaceEnabled && (
        <div className="rounded-[14px] border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
          Preview mode: the used-vehicle UI is enabled for review, but live listings and public submissions are disabled.
          Cards below are clearly marked sample data.
        </div>
      )}
      <div className="rounded-[14px] border border-border bg-surface p-4 text-sm text-muted">
        <strong className="text-foreground">Who can list a used vehicle?</strong>{" "}
        Individual owners and showroom/dealer businesses can submit a listing when public submissions are enabled.
        Selecting dealer identifies the seller type only; it does not verify the business. New listings remain in DRAFT
        until staff review them.
      </div>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl">{title}</h1>
          <p className="text-sm text-muted mt-1">{subtitle}</p>
        </div>
        {publicUploads ? (
          <button
            type="button"
            onClick={() => setOpenPost(true)}
            className="inline-flex items-center gap-2 rounded-full bg-cta text-white px-5 py-2.5 text-sm font-bold hover:brightness-110 shrink-0"
          >
            <Plus className="w-4 h-4" /> Sell Used {NOUN[vehicleType].one}
          </button>
        ) : (
          <span className="inline-flex items-center rounded-full border border-border bg-surface-2 px-4 py-2 text-xs font-bold text-muted">
            Public listing uploads coming soon
          </span>
        )}
      </div>

      {message && (
        <div className="rounded-[14px] border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        {/* Filters: sidebar on desktop, toggled panel on mobile */}
        <aside className={`${panelOpen ? "block" : "hidden"} lg:block`}>
          <div className="lg:sticky lg:top-24 rounded-[16px] border border-border bg-surface p-4 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-bold text-base flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4" /> Filters
              </h2>
              {chips.length > 0 && (
                <button type="button" onClick={() => setF(EMPTY)} className="text-xs font-semibold text-accent hover:underline">
                  Clear all
                </button>
              )}
            </div>
            {panel}
          </div>
        </aside>

        <div className="space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setPanelOpen((v) => !v)}
                className="lg:hidden inline-flex items-center gap-2 h-10 px-4 rounded-full border border-border bg-surface text-xs font-bold"
              >
                <SlidersHorizontal className="w-4 h-4" /> {panelOpen ? "Hide filters" : "Filters"}
                {chips.length > 0 && <span className="rounded-full bg-accent text-white px-1.5 text-[10px]">{chips.length}</span>}
              </button>
              <p className="text-sm text-muted">
                <strong className="text-foreground">{filtered.length}</strong> of {displayedListings.length} listings
              </p>
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-muted">
              Sort
              <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="h-10 px-3 rounded-[10px] bg-surface border border-border text-xs font-semibold text-foreground">
                {SORTS.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </label>
          </div>

          {chips.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {chips.map((c, i) => (
                <button
                  key={`${c.label}-${i}`}
                  type="button"
                  onClick={c.clear}
                  className="inline-flex items-center gap-1 rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-xs font-semibold text-accent"
                >
                  {c.label} <X className="w-3 h-3" />
                </button>
              ))}
            </div>
          )}

          {filtered.length === 0 ? (
            <div className="rounded-[18px] border border-border bg-surface p-10 text-center space-y-3">
              <p className="font-display font-bold text-lg">
                {displayedListings.length === 0
                  ? `No verified used ${NOUN[vehicleType].pitch} listings yet`
                  : "No listings match these filters"}
              </p>
              <p className="text-sm text-muted max-w-md mx-auto">
                {displayedListings.length === 0
                  ? `Have a pre-owned ${NOUN[vehicleType].pitch} to sell? Submit it for verification above.`
                  : "Try removing a filter or widening the price range."}
              </p>
              {chips.length > 0 && (
                <button type="button" onClick={() => setF(EMPTY)} className="text-sm font-semibold text-accent hover:underline">
                  Clear all filters
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {filtered.map((item) => (
                <div key={item.id} className="rounded-[16px] border border-border bg-surface overflow-hidden shadow-sm flex flex-col">
                  {item.images?.[0] && (
                    // eslint-disable-next-line @next/next/no-img-element -- seller uploads may be any host
                    <img src={item.images[0]} alt={`${item.brandName} ${item.modelName}`} loading="lazy" className="h-44 w-full object-cover bg-surface-2" />
                  )}
                  <div className="p-5 space-y-3 flex-1">
                    <div className="flex items-center justify-between text-xs text-muted">
                      <span className="rounded-full bg-surface-2 border border-border px-2.5 py-0.5 font-semibold">{item.bodyType}</span>
                      <span>{item.year}</span>
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-muted">{item.brandName}</div>
                      <h2 className="font-display font-bold text-lg">{item.modelName}</h2>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {!marketplaceEnabled && (
                          <span className="inline-flex rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">
                            Sample listing
                          </span>
                        )}
                        {item.sellerType === "DEALER" && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-2 px-2 py-0.5 text-[10px] font-bold uppercase text-muted">
                            <Store className="w-3 h-3" /> Dealer
                          </span>
                        )}
                        {item.sellerVerified && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                            <BadgeCheck className="w-3 h-3" /> Verified seller
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="font-display font-extrabold text-xl text-accent">{formatINR(item.price)}</div>
                    <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-xs text-muted border-t border-border pt-3">
                      <span>{item.kmDriven.toLocaleString("en-IN")} km</span>
                      <span>{item.fuel}</span>
                      <span>{item.transmission}</span>
                      <span>{item.owners === 1 ? "1st owner" : `${item.owners} owners`}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-muted">
                      <MapPin className="w-3.5 h-3.5 text-accent" />
                      <span>{item.city}, {item.state}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {openPost && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onMouseDown={(e) => e.target === e.currentTarget && setOpenPost(false)}>
          <form onSubmit={submitListing} className="w-full max-w-lg rounded-[20px] bg-surface border border-border p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-xl">List Used {NOUN[vehicleType].one}</h2>
              <button type="button" onClick={() => setOpenPost(false)} className="p-1.5 rounded-full hover:bg-surface-2" aria-label="Close">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <label className="sm:col-span-2 flex items-center gap-3 rounded-[10px] bg-surface-2 border border-border px-3 py-2">
                <span className="text-xs font-semibold">Seller type</span>
                <select
                  value={form.sellerType}
                  onChange={(e) => setForm({ ...form, sellerType: e.target.value as "INDIVIDUAL" | "DEALER" })}
                  className="h-8 flex-1 rounded-[8px] bg-surface border border-border px-2"
                >
                  <option value="INDIVIDUAL">Individual seller / owner</option>
                  <option value="DEALER">Showroom / dealer business</option>
                </select>
              </label>
              <input required list="used-brands" placeholder="Brand" value={form.brandName} onChange={(e) => setForm({ ...form, brandName: e.target.value })} className={fieldCls} />
              <datalist id="used-brands">
                {filterOptions.brands.map((b) => <option key={b} value={b} />)}
              </datalist>
              <input required placeholder="Model" value={form.modelName} onChange={(e) => setForm({ ...form, modelName: e.target.value })} className={fieldCls} />
              <Field label="Body type">
                <select value={form.bodyType} onChange={(e) => setForm({ ...form, bodyType: e.target.value })} className={fieldCls}>
                  {uniq([form.bodyType, ...filterOptions.bodyTypes]).map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              </Field>
              <Field label="Model year">
                <input required type="number" min={1995} max={2027} value={form.year} onChange={(e) => setForm({ ...form, year: Number(e.target.value) })} className={fieldCls} />
              </Field>
              <Field label="Asking price (₹)">
                <input required type="number" min={10000} value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} className={fieldCls} />
              </Field>
              <Field label="Kilometres driven">
                <input required type="number" min={0} value={form.kmDriven} onChange={(e) => setForm({ ...form, kmDriven: Number(e.target.value) })} className={fieldCls} />
              </Field>
              <Field label="Fuel">
                <select value={form.fuel} onChange={(e) => setForm({ ...form, fuel: e.target.value })} className={fieldCls}>
                  {fuels.map((v) => <option key={v} value={v}>{v}</option>)}
                </select>
              </Field>
              <Field label="Transmission">
                <select value={form.transmission} onChange={(e) => setForm({ ...form, transmission: e.target.value })} className={fieldCls}>
                  <option value="Manual">Manual</option>
                  <option value="Automatic">Automatic</option>
                </select>
              </Field>
              <Field label="Owners">
                <select value={form.owners} onChange={(e) => setForm({ ...form, owners: Number(e.target.value) })} className={fieldCls}>
                  {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n === 4 ? "4 or more" : n}</option>)}
                </select>
              </Field>
              <Field label="State">
                <input required list="used-states" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className={fieldCls} />
              </Field>
              <datalist id="used-states">
                {states.map((s) => <option key={s} value={s} />)}
              </datalist>
              <Field label="City">
                <input required list="used-cities" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className={fieldCls} />
              </Field>
              <datalist id="used-cities">
                {(filterOptions.locations.find((l) => l.state === form.state)?.cities ?? []).map((c) => <option key={c} value={c} />)}
              </datalist>
              <input required placeholder="Seller name" value={form.sellerName} onChange={(e) => setForm({ ...form, sellerName: e.target.value })} className={fieldCls} />
              <input required type="tel" placeholder="Phone number" value={form.sellerPhone} onChange={(e) => setForm({ ...form, sellerPhone: e.target.value })} className={fieldCls} />
            </div>
            <textarea rows={3} placeholder="Condition, service history, papers (optional)" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full p-3 rounded-[10px] bg-surface-2 border border-border text-sm" />
            <button type="submit" disabled={submitting} className="w-full h-11 rounded-full bg-cta text-white font-bold text-sm hover:brightness-110 disabled:opacity-50">
              {submitting ? "Submitting..." : "Submit for Verification"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

const selectCls = "h-10 w-full px-3 rounded-[10px] bg-surface-2 border border-border text-sm";
const fieldCls = "h-10 w-full px-3 rounded-[10px] bg-surface-2 border border-border";

function uniq(values: string[]): string[] {
  const seen = new Map<string, string>();
  for (const v of values) if (v && !seen.has(lc(v))) seen.set(lc(v), v.trim());
  return [...seen.values()];
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-border pb-4 last:border-0 last:pb-0">
      <h3 className="text-xs font-bold uppercase tracking-wide text-muted mb-2">{title}</h3>
      {children}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[11px] font-semibold text-muted">{label}</span>
      {children}
    </label>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
        active ? "border-accent bg-accent text-white" : "border-border bg-surface-2 text-foreground hover:border-accent/50"
      }`}
    >
      {children}
    </button>
  );
}

function Check({ checked, onChange, label, n }: { checked: boolean; onChange: () => void; label: string; n: number }) {
  return (
    <label className="flex items-center justify-between gap-2 rounded-[8px] px-1.5 py-1 hover:bg-surface-2 cursor-pointer">
      <span className="flex items-center gap-2 min-w-0">
        <input type="checkbox" checked={checked} onChange={onChange} className="accent-[var(--accent)]" />
        <span className="truncate">{label}</span>
      </span>
      <span className="text-xs text-muted shrink-0">{n}</span>
    </label>
  );
}
