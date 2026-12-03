"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { formatINR } from "@/lib/utils";

type Suggestion = { id: string; label: string; meta: string; href: string };

/**
 * Category-aware autocomplete (combobox + listbox, ↑/↓/Enter/Esc).
 * Backed by the cached /api/search; the fetcher can be swapped for Meilisearch.
 */
export function SearchAutocomplete({ category }: { category: "CAR" | "BIKE" | "TRUCK" | "AUTO" }) {
  const router = useRouter();
  const listId = useId();
  const boxRef = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState("");
  const [items, setItems] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  // Short placeholder on phones (< 640px). Starts false so the server and first render match.
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const update = () => setNarrow(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const query = q.trim();
    if (!query) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal: ctrl.signal });
        if (!res.ok) return;
        const d = await res.json();
        const seg = category === "CAR" ? "cars" : category === "TRUCK" ? "trucks" : category === "AUTO" ? "autos" : "bikes";
        const models = (category === "CAR" ? d.cars : category === "TRUCK" ? d.trucks : category === "AUTO" ? (d.autos ?? []) : d.bikes) as Array<{ id: string; name: string; slug: string; brandSlug: string; price: number }>;
        const brands = (d.brands as Array<{ id: string; name: string; slug: string; type: string }>).filter(
          (b) => b.type === category || b.type === "BOTH"
        );
        setItems(
          [
            ...models.map((m) => ({ id: m.id, label: m.name, meta: m.price ? `From ${formatINR(m.price)}` : "", href: `/${m.brandSlug}-${seg}/${m.slug}` })),
            ...brands.map((b) => ({ id: b.id, label: b.name, meta: "Brand", href: `/${b.slug}-${seg}` })),
          ].slice(0, 7)
        );
        setActive(-1);
        setOpen(true);
      } catch {
        /* aborted */
      }
    }, 150);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q, category]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => boxRef.current && !boxRef.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const submit = () => {
    const pick = active >= 0 ? items[active] : null;
    if (pick) return router.push(pick.href);
    const query = q.trim();
    router.push(
      query
        ? `/search?q=${encodeURIComponent(query)}`
        : category === "CAR"
          ? "/new-cars"
          : category === "TRUCK"
            ? "/new-trucks"
            : category === "AUTO"
              ? "/new-autos"
              : "/new-bikes"
    );
  };

  const showList = open && q.trim().length > 0 && items.length > 0;

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="relative flex-1"
    >
      <div ref={boxRef} className="relative">
        <input
          type="search"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          aria-label={
            category === "CAR"
              ? "Search cars or brands"
              : category === "TRUCK"
                ? "Search trucks or brands"
                : category === "AUTO"
                  ? "Search auto rickshaws or brands"
                  : "Search bikes, scooters or brands"
          }
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            if (!e.target.value.trim()) setItems([]);
          }}
          onFocus={() => items.length && setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setOpen(true);
              setActive((i) => Math.min(i + 1, items.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((i) => Math.max(i - 1, -1));
            } else if (e.key === "Escape") {
              setOpen(false);
              setActive(-1);
            }
          }}
          placeholder={
            // Phones get a short hint so it isn't cut off; wider screens get the full one.
            narrow
              ? category === "CAR"
                ? "Search e.g. Creta, Nexon"
                : category === "TRUCK"
                  ? "Search e.g. Tata Ace"
                  : category === "AUTO"
                    ? "Search e.g. Bajaj RE"
                    : "Search e.g. Classic 350"
              : category === "CAR"
                ? "Type a vehicle, brand, model, or variant, e.g. Creta, Tata Nexon"
                : category === "TRUCK"
                  ? "Type a vehicle, brand, model, or variant, e.g. Tata Ace, Mahindra Bolero Pickup"
                  : category === "AUTO"
                    ? "Type an auto or brand, e.g. Bajaj RE, Mahindra Treo, Piaggio Ape"
                    : "Type a vehicle, brand, model, or variant, e.g. Classic 350, Ather"
          }
          className="w-full h-12 sm:h-14 pl-4 sm:pl-5 pr-14 sm:pr-16 rounded-full bg-surface-2 border border-border text-base text-foreground placeholder:text-muted focus:border-accent outline-none"
        />
        <button type="submit" aria-label="Search" className="absolute right-1.5 top-1/2 -translate-y-1/2 h-9 w-9 sm:h-11 sm:w-11 rounded-full bg-cta text-white inline-flex items-center justify-center hover:brightness-110">
          <Search className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>
        {showList && (
          <ul id={listId} role="listbox" className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 rounded-[18px] bg-surface border border-border shadow-2xl py-1.5 max-h-72 overflow-y-auto">
            {items.map((s, i) => (
              <li
                key={s.id}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  router.push(s.href);
                }}
                className={`flex items-center justify-between gap-3 px-4 py-2.5 text-sm cursor-pointer ${i === active ? "bg-accent-soft text-accent" : ""}`}
              >
                <span className="font-semibold">{s.label}</span>
                <span className="text-xs text-muted">{s.meta}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </form>
  );
}
