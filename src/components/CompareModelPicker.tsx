"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Bus, Plus, Search, X, Scale, ArrowRight, CarFront, Bike, Truck } from "lucide-react";
import { formatINR } from "@/lib/utils";
import { ModelThumb } from "@/components/ModelThumb";
import { useCompare } from "@/components/CompareContext";

export interface CompareCatalogOption {
  id: string;
  name: string;
  slug: string;
  brandName: string;
  brandSlug: string;
  brandLogo: string;
  bodyType: string;
  type: "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS";
  image: string;
  exMin: number;
}

export function CompareAddSearch({
  options,
  selectedSlugs,
  vehicleType,
  onSelect,
  placeholder = "Search car or bike to add...",
}: {
  options: CompareCatalogOption[];
  selectedSlugs: string[];
  vehicleType?: "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS" | null;
  onSelect: (option: CompareCatalogOption) => void;
  placeholder?: string;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return options
      .filter((o) => {
        if (vehicleType && o.type !== vehicleType) return false;
        const key = `${o.brandSlug}-${o.slug}`;
        if (selectedSlugs.includes(key)) return false;
        if (!q) return true;
        return `${o.brandName} ${o.name} ${o.bodyType}`.toLowerCase().includes(q);
      })
      .slice(0, 8);
  }, [options, vehicleType, selectedSlugs, query]);

  return (
    <div className="relative">
      <div className="relative flex items-center">
        <Search className="w-4 h-4 text-muted absolute left-3 pointer-events-none" />
        <input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 180)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder={placeholder}
          aria-label={placeholder}
          className="w-full h-10 pl-9 pr-8 rounded-lg bg-surface-2 border border-border text-xs focus:outline-none focus:border-cobalt"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Clear search"
            className="absolute right-2.5 text-muted hover:text-foreground"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {open && (
        <div className="absolute left-0 right-0 mt-1.5 z-30 rounded-[14px] border border-border bg-surface shadow-2xl max-h-72 overflow-y-auto divide-y divide-border/60">
          {filtered.length === 0 ? (
            <div className="p-3 text-xs text-muted text-center">No matching models found</div>
          ) : (
            filtered.map((o) => (
              <button
                key={o.id}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  onSelect(o);
                  setQuery("");
                  setOpen(false);
                }}
                className="w-full flex items-center justify-between gap-3 p-2.5 text-left hover:bg-surface-2 transition"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="relative w-11 h-8 rounded overflow-hidden bg-surface-2 shrink-0">
                    <ModelThumb
                      image={o.image}
                      brandLogo={o.brandLogo}
                      brandName={o.brandName}
                      bodyType={o.bodyType}
                      type={o.type}
                      alt={`${o.brandName} ${o.name}`}
                      sizes="60px"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">
                      {o.brandName} {o.name}
                    </div>
                    <div className="text-xs text-muted">
                      {o.exMin > 0 ? `From ${formatINR(o.exMin)}` : "Price coming soon"} · {o.bodyType}
                    </div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-lg bg-cobalt/10 text-cobalt px-2 py-1 text-xs font-bold shrink-0">
                  <Plus className="w-3 h-3" /> Add
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export function CompareLandingBuilder({ options }: { options: CompareCatalogOption[] }) {
  const router = useRouter();
  const { items, addItem, removeItem, clear } = useCompare();
  const [typeFilter, setTypeFilter] = useState<"ALL" | "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS">("ALL");

  const lockedType = items[0]?.type ?? (typeFilter === "ALL" ? null : typeFilter);
  const selectedSlugs = items.map((s) => `${s.brandSlug}-${s.slug}`);
  const optionById = useMemo(() => new Map(options.map((o) => [o.id, o])), [options]);

  const handleAdd = (o: CompareCatalogOption) => {
    addItem({
      id: o.id,
      slug: o.slug,
      brandSlug: o.brandSlug,
      name: o.name,
      brandName: o.brandName,
      type: o.type,
      image: o.image,
      price: o.exMin,
    });
  };

  const goCompare = () => {
    if (items.length < 2) return;
    router.push(`/compare/${selectedSlugs.join("-vs-")}`);
  };

  return (
    <div className="rounded-[14px] border border-border bg-surface p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-lg flex items-center gap-2">
            <Scale className="w-4 h-4 text-cobalt" /> Build Your Own Comparison ({items.length}/4 Models)
          </h2>
          <p className="text-xs text-muted mt-0.5">
            {items.length > 0
              ? `Synced with your "+ Compare" selection. Add or remove ${
                  items[0].type === "CAR"
                    ? "cars"
                    : items[0].type === "TRUCK"
                      ? "trucks"
                      : items[0].type === "AUTO"
                        ? "autos & 3-wheelers"
                        : items[0].type === "BUS"
                          ? "buses"
                        : "bikes/scooters"
                } below.`
              : "Pick Cars, Bikes, Trucks, Autos or Buses below, or use + Compare on any vehicle card."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {items.length === 0 && (
            <div className="inline-flex rounded-lg border border-border bg-surface-2 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setTypeFilter("ALL")}
                className={`px-2.5 py-1 rounded-md transition ${typeFilter === "ALL" ? "bg-surface text-foreground shadow-sm" : "text-muted"}`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter("CAR")}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md transition ${typeFilter === "CAR" ? "bg-cobalt text-white" : "text-muted"}`}
              >
                <CarFront className="w-3.5 h-3.5" /> Cars
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter("BIKE")}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md transition ${typeFilter === "BIKE" ? "bg-coral text-white" : "text-muted"}`}
              >
                <Bike className="w-3.5 h-3.5" /> Bikes
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter("TRUCK")}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md transition ${typeFilter === "TRUCK" ? "bg-emerald-600 text-white" : "text-muted"}`}
              >
                <Truck className="w-3.5 h-3.5" /> Trucks
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter("AUTO")}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md transition ${typeFilter === "AUTO" ? "bg-amber-600 text-white" : "text-muted"}`}
              >
                <Truck className="w-3.5 h-3.5" /> Autos
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter("BUS")}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md transition ${typeFilter === "BUS" ? "bg-cobalt text-white" : "text-muted"}`}
              >
                <Bus className="w-3.5 h-3.5" /> Buses
              </button>
            </div>
          )}

          {items.length > 0 && (
            <button
              type="button"
              onClick={clear}
              className="text-xs font-semibold text-coral hover:underline"
            >
              Clear all
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {items.map((item) => {
          const opt = optionById.get(item.id);
          return (
            <div key={item.id} className="relative rounded-[14px] border border-cobalt/40 bg-surface-2/60 p-3 flex items-center gap-3">
              <button
                type="button"
                onClick={() => removeItem(item.id)}
                aria-label={`Remove ${item.brandName} ${item.name}`}
                className="absolute top-2 right-2 w-6 h-6 rounded-full bg-surface border border-border flex items-center justify-center text-muted hover:text-danger"
              >
                <X className="w-3.5 h-3.5" />
              </button>
              <div className="relative w-14 h-11 rounded-lg overflow-hidden bg-surface shrink-0">
                <ModelThumb
                  image={item.image}
                  brandLogo={opt?.brandLogo}
                  brandName={item.brandName}
                  bodyType={opt?.bodyType}
                  type={item.type}
                  alt={`${item.brandName} ${item.name}`}
                  sizes="80px"
                />
              </div>
              <div className="min-w-0 pr-5">
                <div className="text-xs font-semibold text-muted truncate">{item.brandName}</div>
                <div className="font-display font-bold text-xs truncate">{item.name}</div>
                <div className="text-xs font-bold text-cobalt">
                  {item.price > 0 ? formatINR(item.price) : "Coming soon"}
                </div>
              </div>
            </div>
          );
        })}

        {items.length < 4 && (
          <div className="rounded-[14px] border border-dashed border-border p-3 flex flex-col justify-center">
            <CompareAddSearch
              options={options}
              selectedSlugs={selectedSlugs}
              vehicleType={lockedType}
              onSelect={handleAdd}
              placeholder={`+ Add ${
                lockedType === "CAR"
                  ? "car"
                  : lockedType === "BIKE"
                    ? "bike / scooter"
                    : lockedType === "TRUCK"
                      ? "truck"
                      : lockedType === "AUTO"
                        ? "auto"
                        : lockedType === "BUS"
                          ? "bus"
                          : "vehicle"
              } (${items.length}/4)`}
            />
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-muted">
          {items.length < 2
            ? `Add ${2 - items.length} more ${
                lockedType === "BIKE"
                  ? "bike"
                  : lockedType === "CAR"
                    ? "car"
                    : lockedType === "TRUCK"
                      ? "truck"
                      : lockedType === "AUTO"
                        ? "auto"
                        : lockedType === "BUS"
                          ? "bus"
                          : "vehicle"
              }${items.length === 0 ? (lockedType === "BUS" ? "es" : "s") : ""} to start comparing.`
            : `Ready to compare ${items.length} ${
                items[0].type === "BIKE"
                  ? "bikes"
                  : items[0].type === "TRUCK"
                    ? "trucks"
                    : items[0].type === "AUTO"
                      ? "autos"
                      : items[0].type === "BUS"
                        ? "buses"
                        : "cars"
              } side-by-side.`}
        </span>
        <button
          type="button"
          disabled={items.length < 2}
          onClick={goCompare}
          className="inline-flex items-center gap-2 rounded-lg bg-cobalt text-white px-5 py-2.5 text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-95 transition"
        >
          Compare {items.length >= 2 ? `${items.length} Models` : "(Select at least 2)"}
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
