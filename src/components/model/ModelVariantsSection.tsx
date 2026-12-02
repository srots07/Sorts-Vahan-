"use client";

import React, { useMemo, useState } from "react";
import { formatINR } from "@/lib/utils";
import type { OnRoadBreakup } from "@/lib/onroad";

export interface ModelVariantItem {
  id: string;
  name: string;
  fuel: string;
  transmission: string;
  exShowroomPrice: number;
  onRoad: OnRoadBreakup;
  specs: Record<string, string | number | boolean>;
  features: Record<string, boolean>;
}

export function ModelVariantsSection({
  brandName,
  modelName,
  variants,
  selectedVariantId,
  onSelectVariant,
  cityName,
}: {
  brandName: string;
  modelName: string;
  variants: ModelVariantItem[];
  selectedVariantId: string;
  onSelectVariant: (id: string) => void;
  cityName: string;
}) {
  const [fuelFilter, setFuelFilter] = useState("ALL");
  const [transFilter, setTransFilter] = useState("ALL");

  const filteredVariants = useMemo(
    () =>
      variants.filter((v) => {
        if (fuelFilter !== "ALL" && v.fuel !== fuelFilter) return false;
        if (transFilter !== "ALL" && v.transmission !== transFilter) return false;
        return true;
      }),
    [variants, fuelFilter, transFilter]
  );

  if (variants.length === 0) {
    return (
      <section id="variants" className="scroll-mt-36 rounded-[14px] border border-border bg-surface p-6 space-y-2">
        <h2 className="font-display font-bold text-xl">Variants &amp; Prices</h2>
        <p className="text-sm text-muted">
          Variants and prices for the {brandName} {modelName} are coming soon.
        </p>
      </section>
    );
  }

  return (
    <section id="variants" className="scroll-mt-36 rounded-[14px] border border-border bg-surface p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display font-bold text-xl">Variants &amp; Prices</h2>
        <div className="flex gap-2">
          <select
            value={fuelFilter}
            onChange={(e) => setFuelFilter(e.target.value)}
            aria-label="Filter variants by fuel"
            className="h-9 px-2.5 rounded-lg bg-surface-2 border border-border text-xs"
          >
            <option value="ALL">All Fuels</option>
            {Array.from(new Set(variants.map((v) => v.fuel))).map((f) => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>
          <select
            value={transFilter}
            onChange={(e) => setTransFilter(e.target.value)}
            aria-label="Filter variants by transmission"
            className="h-9 px-2.5 rounded-lg bg-surface-2 border border-border text-xs"
          >
            <option value="ALL">All Transmissions</option>
            {Array.from(new Set(variants.map((v) => v.transmission))).map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-border text-muted uppercase">
              <th className="py-2.5 pr-3">Variant</th>
              <th className="py-2.5 pr-3">Fuel / Trans</th>
              <th className="py-2.5 pr-3">Ex-Showroom</th>
              <th className="py-2.5 pr-3">RTO</th>
              <th className="py-2.5 pr-3">Insurance</th>
              <th className="py-2.5 pr-3">On-Road ({cityName})</th>
              <th className="py-2.5 text-right">Breakup</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {filteredVariants.map((v) => {
              const active = v.id === selectedVariantId;
              return (
                <tr key={v.id} className={active ? "bg-accent-soft/40" : "hover:bg-surface-2/60"}>
                  <td className="py-3 pr-3 font-bold">{v.name}</td>
                  <td className="py-3 pr-3 text-muted">{v.fuel} · {v.transmission}</td>
                  <td className="py-3 pr-3 tabular-nums">{formatINR(v.onRoad.exShowroom)}</td>
                  <td className="py-3 pr-3 tabular-nums text-muted">{v.onRoad.rto > 0 ? formatINR(v.onRoad.rto) : "—"}</td>
                  <td className="py-3 pr-3 tabular-nums text-muted">{v.onRoad.insurance > 0 ? formatINR(v.onRoad.insurance) : "—"}</td>
                  <td className="py-3 pr-3 font-bold text-cobalt tabular-nums">{v.onRoad.onRoadTotal !== null ? formatINR(v.onRoad.onRoadTotal) : "—"}</td>
                  <td className="py-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectVariant(v.id);
                        document.getElementById("price")?.scrollIntoView({ behavior: "smooth", block: "start" });
                      }}
                      className="font-semibold text-accent hover:underline"
                    >
                      {active ? "Selected" : "View breakup"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
