"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search, X, Scale, ArrowRight } from "lucide-react";
import { formatINR } from "@/lib/utils";
import { ModelThumb } from "@/components/ModelThumb";

export interface CompareCatalogOption {
  id: string;
  name: string;
  slug: string;
  brandName: string;
  brandSlug: string;
  brandLogo: string;
  bodyType: string;
  type: "CAR" | "BIKE";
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
  vehicleType?: "CAR" | "BIKE" | null;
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
          className="w-full h-10 pl-9 pr-8 rounded-[10px] bg-surface-2 border border-border text-xs focus:outline-none focus:border-cobalt"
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
        <div className="absolute left-0 right-0 mt-1.5 z-30 rounded-[12px] border border-border bg-surface shadow-2xl max-h-72 overflow-y-auto divide-y divide-border/60">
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
                    <div className="text-[11px] text-muted">
                      {o.exMin > 0 ? `From ${formatINR(o.exMin)}` : "Price coming soon"} · {o.bodyType}
                    </div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-lg bg-cobalt/10 text-cobalt px-2 py-1 text-[11px] font-bold shrink-0">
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
  const [selected, setSelected] = useState<CompareCatalogOption[]>([]);
  const vehicleType = selected[0]?.type ?? null;
  const selectedSlugs = selected.map((s) => `${s.brandSlug}-${s.slug}`);

  const handleAdd = (o: CompareCatalogOption) => {
    if (selected.length >= 4) return;
    setSelected((prev) => [...prev, o]);
  };

  const handleRemove = (id: string) => {
    setSelected((prev) => prev.filter((s) => s.id !== id));
  };

  const goCompare = () => {
    if (selected.length < 2) return;
    router.push(`/compare/${selectedSlugs.join("-vs-")}`);
  };

  return (
    <div className="rounded-[16px] border border-border bg-surface p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-lg flex items-center gap-2">
            <Scale className="w-4 h-4 text-cobalt" /> Build Your Own Comparison (2–4 Models)
          </h2>
          <p className="text-xs text-muted mt-0.5">
            Search and pick {vehicleType ? `${vehicleType === "CAR" ? "cars" : "bikes/scooters"}` : "cars or bikes"} below to compare side-by-side.
          </p>
        </div>
        {selected.length > 0 && (
          <button
            type="button"
            onClick={() => setSelected([])}
            className="text-xs font-semibold text-coral hover:underline"
          >
            Clear selection
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((slot) => {
          const item = selected[slot];
          if (item) {
            return (
              <div key={item.id} className="relative rounded-xl border border-cobalt/40 bg-surface-2/60 p-3 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleRemove(item.id)}
                  aria-label={`Remove ${item.brandName} ${item.name}`}
                  className="absolute top-2 right-2 w-6 h-6 rounded-full bg-surface border border-border flex items-center justify-center text-muted hover:text-danger"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
                <div className="relative w-14 h-11 rounded-lg overflow-hidden bg-surface shrink-0">
                  <ModelThumb
                    image={item.image}
                    brandLogo={item.brandLogo}
                    brandName={item.brandName}
                    bodyType={item.bodyType}
                    type={item.type}
                    alt={`${item.brandName} ${item.name}`}
                    sizes="80px"
                  />
                </div>
                <div className="min-w-0 pr-5">
                  <div className="text-[10px] font-semibold text-muted truncate">{item.brandName}</div>
                  <div className="font-display font-bold text-xs truncate">{item.name}</div>
                  <div className="text-[11px] font-bold text-cobalt">
                    {item.exMin > 0 ? formatINR(item.exMin) : "Coming soon"}
                  </div>
                </div>
              </div>
            );
          }
          if (slot === selected.length) {
            return (
              <div key={`add-${slot}`} className="rounded-xl border border-dashed border-border p-3 flex flex-col justify-center">
                <CompareAddSearch
                  options={options}
                  selectedSlugs={selectedSlugs}
                  vehicleType={vehicleType}
                  onSelect={handleAdd}
                  placeholder={`+ Add ${vehicleType === "CAR" ? "car" : vehicleType === "BIKE" ? "bike" : "vehicle"} ${slot + 1}`}
                />
              </div>
            );
          }
          return (
            <div key={`empty-${slot}`} className="rounded-xl border border-dashed border-border/60 p-3 flex items-center justify-center text-xs text-muted">
              Slot {slot + 1} (optional)
            </div>
          );
        })}
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          disabled={selected.length < 2}
          onClick={goCompare}
          className="inline-flex items-center gap-2 rounded-[10px] bg-cobalt text-white px-5 py-2.5 text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-95 transition"
        >
          Compare {selected.length >= 2 ? `${selected.length} Models` : "(Select at least 2)"}
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
