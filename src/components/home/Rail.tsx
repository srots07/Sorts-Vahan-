"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/**
 * Horizontal rail: CSS scroll-snap, swipe on touch, prev/next buttons on desktop,
 * and ←/→ when the rail has focus. Items keep their own widths, so loading never shifts layout.
 */
export function Rail({
  label,
  children,
  className = "",
  itemGap = "gap-4",
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
  itemGap?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, [update]);

  const scrollBy = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: reduce ? "auto" : "smooth" });
  };

  const btn =
    "hidden md:inline-flex absolute top-1/2 -translate-y-1/2 z-10 h-10 w-10 items-center justify-center rounded-full bg-surface border border-border shadow-lg hover:border-accent hover:text-accent transition disabled:opacity-0 disabled:pointer-events-none";

  return (
    <div className={`relative min-w-0 ${className}`}>
      <div
        ref={ref}
        role="region"
        aria-label={label}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            scrollBy(1);
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            scrollBy(-1);
          }
        }}
        className={`flex ${itemGap} overflow-x-auto snap-x snap-mandatory no-scrollbar overscroll-x-contain [touch-action:pan-x_pan-y] scroll-px-1 px-1 py-2 -mx-1 focus-visible:outline-offset-4`}
      >
        {children}
      </div>
      <button type="button" onClick={() => scrollBy(-1)} disabled={edges.start} aria-label={`Previous: ${label}`} className={`${btn} -left-3`}>
        <ChevronLeft className="w-5 h-5" />
      </button>
      <button type="button" onClick={() => scrollBy(1)} disabled={edges.end} aria-label={`Next: ${label}`} className={`${btn} -right-3`}>
        <ChevronRight className="w-5 h-5" />
      </button>
    </div>
  );
}
