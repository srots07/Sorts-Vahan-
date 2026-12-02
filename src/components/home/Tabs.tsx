"use client";

import React, { useId, useRef, useState } from "react";

export type TabItem = { id: string; label: React.ReactNode; content: React.ReactNode; disabled?: boolean };

/**
 * Accessible tabs (roving focus, ←/→/Home/End). Panels are rendered on the server and passed in;
 * inactive panels stay mounted but hidden so switching is instant and layout-stable.
 */
export function Tabs({
  items,
  variant = "pill",
  label,
  className = "",
  listClassName = "",
  initial,
  headerSlot,
}: {
  items: TabItem[];
  variant?: "pill" | "underline" | "segmented";
  label: string;
  className?: string;
  listClassName?: string;
  initial?: string;
  /** Rendered on the same row as the tab list (left side), e.g. a heading. */
  headerSlot?: React.ReactNode;
}) {
  const base = useId();
  const enabled = items.filter((i) => !i.disabled);
  const [active, setActive] = useState(initial && enabled.some((i) => i.id === initial) ? initial : enabled[0]?.id);
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  // Panels mount on first visit and then stay mounted: hidden tabs cost no DOM or hydration up front.
  const [visited, setVisited] = useState<Set<string>>(() => new Set(active ? [active] : []));
  const select = (id: string) => {
    setActive(id);
    setVisited((v) => (v.has(id) ? v : new Set(v).add(id)));
  };

  const move = (dir: number | "home" | "end") => {
    const idx = enabled.findIndex((i) => i.id === active);
    const next =
      dir === "home" ? enabled[0] : dir === "end" ? enabled[enabled.length - 1] : enabled[(idx + dir + enabled.length) % enabled.length];
    if (next) {
      select(next.id);
      refs.current[next.id]?.focus();
    }
  };

  const tabClass = (on: boolean, disabled?: boolean) => {
    if (variant === "underline")
      return `relative shrink-0 whitespace-nowrap pb-2.5 text-sm font-semibold transition ${on ? "text-accent" : "text-muted hover:text-foreground"} ${
        disabled ? "opacity-40 cursor-not-allowed" : ""
      }`;
    if (variant === "segmented")
      return `shrink-0 whitespace-nowrap rounded-full px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold transition ${on ? "bg-cta text-white shadow" : "text-muted hover:text-foreground"} ${
        disabled ? "opacity-50 cursor-not-allowed" : ""
      }`;
    return `shrink-0 whitespace-nowrap rounded-full px-3.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold border transition ${
      on ? "border-accent bg-accent-soft text-accent" : "border-border text-foreground hover:border-accent/50"
    } ${disabled ? "opacity-40 cursor-not-allowed" : ""}`;
  };

  const list = (
    <div
      role="tablist"
      aria-label={label}
      className={`${
        variant === "segmented"
          ? "inline-flex max-w-full overflow-x-auto no-scrollbar [touch-action:pan-x_pan-y] p-1 rounded-full bg-surface-2 border border-border"
          : variant === "underline"
            ? "flex max-w-full overflow-x-auto no-scrollbar [touch-action:pan-x_pan-y] gap-4 sm:gap-6 border-b border-border"
            : "flex flex-wrap gap-2"
      } ${listClassName}`}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") move(1);
        else if (e.key === "ArrowLeft") move(-1);
        else if (e.key === "Home") move("home");
        else if (e.key === "End") move("end");
        else return;
        e.preventDefault();
      }}
    >
      {items.map((it) => {
        const on = it.id === active;
        return (
          <button
            key={it.id}
            ref={(el) => {
              refs.current[it.id] = el;
            }}
            type="button"
            role="tab"
            id={`${base}-tab-${it.id}`}
            aria-selected={on}
            aria-controls={`${base}-panel-${it.id}`}
            aria-disabled={it.disabled || undefined}
            tabIndex={on ? 0 : -1}
            onClick={() => !it.disabled && select(it.id)}
            className={tabClass(on, it.disabled)}
          >
            {it.label}
            {variant === "underline" && on && <span className="absolute inset-x-0 -bottom-px h-[3px] rounded-full bg-cyan" aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className={className}>
      {headerSlot ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {headerSlot}
          {list}
        </div>
      ) : (
        list
      )}
      {items.map((it) => (
        <div
          key={it.id}
          role="tabpanel"
          id={`${base}-panel-${it.id}`}
          aria-labelledby={`${base}-tab-${it.id}`}
          hidden={it.id !== active}
          className="mt-4"
        >
          {visited.has(it.id) ? it.content : null}
        </div>
      ))}
    </div>
  );
}
