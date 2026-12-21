"use client";

import React, { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bus, ArrowRight, Bike, Car, Truck, CornerDownLeft, Newspaper, Search, Tag, X, Zap } from "lucide-react";
import { formatINR, getBrandUrl, getModelUrl } from "@/lib/utils";
import { primaryBrandType } from "@/modules/catalog/brand-types";

/**
 * ⌘K / Ctrl+K command palette with grouped results.
 * Backed by /api/search (cached catalogue). Swap the fetcher for Meilisearch later without UI changes.
 */

type Item = { id: string; group: string; label: string; meta?: string; href: string };

type SearchResponse = {
  cars: Array<{ id: string; name: string; slug: string; brandSlug: string; price: number }>;
  bikes: Array<{ id: string; name: string; slug: string; brandSlug: string; price: number }>;
  trucks?: Array<{ id: string; name: string; slug: string; brandSlug: string; price: number }>;
  autos?: Array<{ id: string; name: string; slug: string; brandSlug: string; price: number }>;
  buses?: Array<{ id: string; name: string; slug: string; brandSlug: string; price: number }>;
  brands: Array<{ id: string; name: string; slug: string; types: string[] }>;
  news: Array<{ id: string; title: string; slug: string; kind: string }>;
};

const QUICK_LINKS: Item[] = [
  { id: "q-cars", group: "Quick links", label: "New cars", href: "/new-cars" },
  { id: "q-bikes", group: "Quick links", label: "New bikes", href: "/new-bikes" },
  { id: "q-trucks", group: "Quick links", label: "New trucks", href: "/new-trucks" },
  { id: "q-autos", group: "Quick links", label: "Auto (3-Wheel)", href: "/new-autos" },
  { id: "q-buses", group: "Quick links", label: "Buses", href: "/new-buses" },
  { id: "q-ev", group: "Quick links", label: "Electric vehicles", href: "/electric" },
  { id: "q-upcoming", group: "Quick links", label: "Upcoming cars", href: "/upcoming-cars" },
  { id: "q-compare", group: "Quick links", label: "Compare vehicles", href: "/compare" },
  { id: "q-news", group: "Quick links", label: "Automobile News Live", href: "/news" },
];

const GROUP_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Cars: Car,
  Bikes: Bike,
  Trucks: Truck,
  Autos: Truck,
  Buses: Bus,
  Brands: Tag,
  News: Newspaper,
  "Quick links": Zap,
};

/** Fetcher seam: replace with a Meilisearch client to change the backend. */
async function searchCatalogue(q: string, signal: AbortSignal): Promise<Item[]> {
  const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal });
  if (!res.ok) return [];
  const d = (await res.json()) as SearchResponse;
  return [
    ...d.cars.map((c) => ({ id: c.id, group: "Cars", label: c.name, meta: c.price ? `From ${formatINR(c.price)}` : undefined, href: getModelUrl("CAR", c.brandSlug, c.slug) })),
    ...d.bikes.map((b) => ({ id: b.id, group: "Bikes", label: b.name, meta: b.price ? `From ${formatINR(b.price)}` : undefined, href: getModelUrl("BIKE", b.brandSlug, b.slug) })),
    ...(d.trucks ?? []).map((t) => ({ id: t.id, group: "Trucks", label: t.name, meta: t.price ? `From ${formatINR(t.price)}` : undefined, href: getModelUrl("TRUCK", t.brandSlug, t.slug) })),
    ...(d.autos ?? []).map((a) => ({ id: a.id, group: "Autos", label: a.name, meta: a.price ? `From ${formatINR(a.price)}` : undefined, href: getModelUrl("AUTO", a.brandSlug, a.slug) })),
    ...(d.buses ?? []).map((a) => ({ id: a.id, group: "Buses", label: a.name, meta: a.price ? `From ${formatINR(a.price)}` : undefined, href: getModelUrl("BUS", a.brandSlug, a.slug) })),
    ...d.brands.map((b) => {
      const brandType = primaryBrandType(b);
      return {
        id: b.id,
        group: "Brands",
        label: b.name,
        meta: brandType === "BIKE" ? "Bikes" : brandType === "TRUCK" ? "Trucks" : brandType === "AUTO" ? "Autos" : brandType === "BUS" ? "Buses" : "Cars",
        href: getBrandUrl(brandType, b.slug),
      };
    }),
    ...d.news.map((n) => ({ id: n.id, group: "News", label: n.title, href: n.kind === "EXPERT_REVIEW" ? `/expert-reviews/${n.slug}` : n.kind === "VIDEO" ? `/videos/${n.slug}` : `/news/${n.slug}` })),
  ];
}

const PaletteContext = createContext<{ openPalette: () => void } | null>(null);
export const useCommandPalette = () => {
  const ctx = useContext(PaletteContext);
  if (!ctx) throw new Error("useCommandPalette must be used inside <CommandPaletteProvider>");
  return ctx;
};

export function CommandPaletteProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  const value = useMemo(() => ({ openPalette: () => setOpen(true) }), []);
  return (
    <PaletteContext.Provider value={value}>
      {children}
      {open && <Palette onClose={() => setOpen(false)} />}
    </PaletteContext.Provider>
  );
}

function Palette({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Item[] | null>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    inputRef.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    const query = q.trim();
    if (!query) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      searchCatalogue(query, ctrl.signal)
        .then((r) => {
          setResults(r);
          setActive(0);
        })
        .catch(() => {});
    }, 140);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  const items = useMemo(() => (q.trim() ? results ?? [] : QUICK_LINKS), [q, results]);
  const groups = useMemo(() => {
    const map = new Map<string, Item[]>();
    for (const it of items) map.set(it.group, [...(map.get(it.group) ?? []), it]);
    return [...map.entries()];
  }, [items]);

  const go = useCallback(
    (it: Item | undefined) => {
      if (!it) {
        if (q.trim()) router.push(`/search?q=${encodeURIComponent(q.trim())}`);
      } else router.push(it.href);
      onClose();
    },
    [onClose, q, router]
  );

  let index = -1;
  return (
    <div className="fixed inset-0 z-[90] bg-black/60 flex items-start justify-center p-3 sm:pt-[12vh]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label="Search Sorts Vahan" className="w-full max-w-xl rounded-[14px] bg-surface border border-border shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-4 border-b border-border">
          <Search className="w-5 h-5 text-muted shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              if (!e.target.value.trim()) setResults(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, items.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, 0));
              } else if (e.key === "Enter") {
                e.preventDefault();
                go(items[active]);
              } else if (e.key === "Escape") onClose();
            }}
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={items[active] ? `${listId}-${active}` : undefined}
            placeholder="Search cars, bikes, brands, news…"
            aria-label="Search cars, bikes, brands and news"
            className="flex-1 h-14 bg-transparent text-base outline-none placeholder:text-muted"
          />
          <button onClick={onClose} className="p-2 rounded-full hover:bg-surface-2" aria-label="Close search">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div id={listId} role="listbox" aria-label="Results" className="max-h-[60vh] overflow-y-auto p-2">
          {q.trim() && results && results.length === 0 && (
            <p className="text-sm text-muted text-center py-8">No matches for “{q}”. Press Enter to search everything.</p>
          )}
          {groups.map(([group, list]) => {
            const Icon = GROUP_ICONS[group] ?? Search;
            return (
              <div key={group} role="group" aria-label={group} className="py-1">
                <div className="px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-muted flex items-center gap-1.5">
                  <Icon className="w-3.5 h-3.5" /> {group}
                </div>
                {list.map((it) => {
                  index += 1;
                  const i = index;
                  return (
                    <div
                      key={it.id}
                      id={`${listId}-${i}`}
                      role="option"
                      aria-selected={i === active}
                      onMouseEnter={() => setActive(i)}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        go(it);
                      }}
                      className={`flex items-center justify-between gap-3 rounded-[14px] px-3 py-2.5 cursor-pointer ${i === active ? "bg-accent-soft" : ""}`}
                    >
                      <span className={`text-sm font-medium truncate ${i === active ? "text-accent" : ""}`}>{it.label}</span>
                      <span className="flex items-center gap-2 shrink-0 text-xs text-muted">
                        {it.meta}
                        {i === active ? <CornerDownLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5 opacity-0" />}
                      </span>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
        <div className="hidden sm:flex items-center gap-4 px-4 py-2.5 border-t border-border text-xs text-muted">
          <span>↑↓ to navigate</span>
          <span>↵ to open</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
}
