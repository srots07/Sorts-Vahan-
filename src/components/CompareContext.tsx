"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Scale, X, ArrowRight } from "lucide-react";

export interface CompareItem {
  id: string;
  slug: string;
  brandSlug: string;
  name: string;
  brandName: string;
  type: "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS";
  image: string;
  price: number;
}

interface CompareCtx {
  items: CompareItem[];
  addItem: (item: CompareItem) => void;
  removeItem: (id: string) => void;
  setItemsList: (next: CompareItem[]) => void;
  clear: () => void;
  hasItem: (id: string) => boolean;
  toast: string | null;
}

const CompareContext = createContext<CompareCtx>({
  items: [],
  addItem: () => {},
  removeItem: () => {},
  setItemsList: () => {},
  clear: () => {},
  hasItem: () => false,
  toast: null,
});

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [items, setItems] = useState<CompareItem[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("gh_compare");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is client-only; reading it after mount avoids a hydration mismatch
      if (saved) setItems(JSON.parse(saved));
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("gh_compare", JSON.stringify(items));
    } catch {}
  }, [items]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const addItem = (item: CompareItem) => {
    setItems((prev) => {
      if (prev.some((p) => p.id === item.id)) {
        return prev.filter((p) => p.id !== item.id);
      }
      if (prev.length > 0 && prev[0].type !== item.type) {
        showToast("Compare cars with cars, or bikes with bikes (not mixed).");
        return prev;
      }
      if (prev.length >= 4) {
        showToast("Maximum 4 vehicles can be compared at once.");
        return prev;
      }
      showToast(`Added ${item.brandName} ${item.name} to compare`);
      return [...prev, item];
    });
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((p) => p.id !== id));
  };

  const setItemsList = (next: CompareItem[]) => {
    setItems(next.slice(0, 4));
  };

  const clear = () => setItems([]);
  const hasItem = (id: string) => items.some((p) => p.id === id);

  const compareHref =
    items.length >= 2
      ? `/compare/${items.map((i) => `${i.brandSlug}-${i.slug}`).join("-vs-")}`
      : "/compare";

  const hideFloatingBar = pathname?.startsWith("/compare");

  return (
    <CompareContext.Provider value={{ items, addItem, removeItem, setItemsList, clear, hasItem, toast }}>
      {children}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 rounded-full bg-foreground text-background px-5 py-2.5 text-sm font-medium shadow-xl"
        >
          {toast}
        </div>
      )}

      {items.length > 0 && !hideFloatingBar && (
        <div className="fixed bottom-20 md:bottom-4 left-1/2 -translate-x-1/2 z-40 w-[94vw] max-w-3xl rounded-[14px] border border-border bg-surface/95 backdrop-blur shadow-2xl px-3 py-2.5 sm:px-4 sm:py-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar [touch-action:pan-x_pan-y] min-w-0">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-cobalt shrink-0">
              <Scale className="w-4 h-4" />
              Compare ({items.length}/4)
            </span>
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-2 rounded-lg bg-surface-2 px-2.5 py-1.5 text-xs shrink-0"
              >
                <span className="font-medium truncate max-w-[110px]">
                  {item.brandName} {item.name}
                </span>
                <button
                  onClick={() => removeItem(item.id)}
                  aria-label={`Remove ${item.name}`}
                  className="text-muted hover:text-danger"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
            <button
              onClick={clear}
              className="text-xs text-muted hover:text-foreground px-2 py-1"
            >
              Clear
            </button>
            <Link
              href={compareHref}
              className="inline-flex items-center gap-1.5 rounded-[14px] bg-cobalt hover:bg-cobalt-hover text-white text-xs font-semibold px-4 py-2 transition"
            >
              Compare Now <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}
    </CompareContext.Provider>
  );
}

export function useCompare() {
  return useContext(CompareContext);
}

