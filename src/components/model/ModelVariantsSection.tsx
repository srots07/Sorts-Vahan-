"use client";

import { isPublicSpec, specLabel } from "@/lib/spec-labels";
import React, { useMemo, useState } from "react";
import { Check, Columns3, Minus } from "lucide-react";
import { formatINR } from "@/lib/utils";
import type { OnRoadBreakup } from "@/lib/onroad";
import { useLocale } from "@/components/shell/LocaleContext";
import { translateFuel } from "@/lib/i18n";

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

const FEATURE_LABELS: Record<string, string> = {
  sunroof: "Sunroof",
  adas: "ADAS",
  sixAirbags: "6+ Airbags",
  camera360: "360° Camera",
  ventilatedSeats: "Ventilated Seats",
  cruiseControl: "Cruise Control",
  abs: "ABS",
  tractionControl: "Traction Control",
  ridingModes: "Riding Modes",
  quickshifter: "Quickshifter",
  tftDisplay: "TFT Display",
  ledHeadlamps: "LED Headlamps",
};

const humanizeKey = (k: string) =>
  FEATURE_LABELS[k] ?? specLabel(k);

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
  const { locale, t } = useLocale();
  const [fuelFilter, setFuelFilter] = useState("ALL");
  const [transFilter, setTransFilter] = useState("ALL");
  const [compareMode, setCompareMode] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [diffOnly, setDiffOnly] = useState(true);

  const filteredVariants = useMemo(
    () =>
      variants.filter((v) => {
        if (fuelFilter !== "ALL" && v.fuel !== fuelFilter) return false;
        if (transFilter !== "ALL" && v.transmission !== transFilter) return false;
        return true;
      }),
    [variants, fuelFilter, transFilter]
  );

  const comparedVariants = filteredVariants.slice(0, 5);
  // The selected trim stays listed while the table is collapsed.
  const tableRows = showAll ? filteredVariants : filteredVariants.filter((v, i) => i < 5 || v.id === selectedVariantId);

  const comparisonRows = useMemo(() => {
    if (comparedVariants.length < 2) return [];
    const featureKeys = Array.from(
      new Set(comparedVariants.flatMap((v) => Object.keys(v.features ?? {})))
    );
    const specKeys = Array.from(
      new Set(comparedVariants.flatMap((v) => Object.keys(v.specs ?? {})))
    );

    const rows: Array<{
      id: string;
      label: string;
      values: string[];
      isFeature: boolean;
      differs: boolean;
    }> = [];

    for (const k of featureKeys) {
      const vals = comparedVariants.map((v) => (v.features?.[k] ? "Yes" : "No"));
      if (vals.every((x) => x === "No")) continue;
      rows.push({
        id: `f:${k}`,
        label: humanizeKey(k),
        values: vals,
        isFeature: true,
        differs: new Set(vals).size > 1,
      });
    }

    for (const k of specKeys) {
      if (!isPublicSpec(k)) continue;
      const vals = comparedVariants.map((v) => {
        const raw = v.specs?.[k];
        return raw === undefined || raw === null || raw === "" ? "—" : String(raw);
      });
      if (vals.every((x) => x === "—")) continue;
      rows.push({
        id: `s:${k}`,
        label: humanizeKey(k),
        values: vals,
        isFeature: false,
        differs: new Set(vals).size > 1,
      });
    }

    return diffOnly ? rows.filter((r) => r.differs) : rows;
  }, [comparedVariants, diffOnly]);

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
        <div>
          <h2 className="font-display font-bold text-xl">{t("variantsAndPrices")}</h2>
          <p className="text-xs text-muted">
            {variants.length > 1
              ? locale === "hi"
                ? `सभी ${variants.length} वेरिएंट्स की तुलना करें और ऑन-रोड कीमत देखें।`
                : `Compare all ${variants.length} trims and pick one to inspect its on-road breakup.`
              : `${t("onRoadIn")} ${cityName}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {filteredVariants.length > 1 && (
            <button
              type="button"
              onClick={() => setCompareMode((c) => !c)}
              aria-pressed={compareMode}
              className={`h-9 px-3 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 transition ${
                compareMode
                  ? "bg-accent-soft border-accent text-accent"
                  : "bg-surface-2 border-border hover:border-accent/50"
              }`}
            >
              <Columns3 className="w-3.5 h-3.5" />
              {compareMode ? t("priceList") : t("compareVariants")}
            </button>
          )}
          <select
            value={fuelFilter}
            onChange={(e) => setFuelFilter(e.target.value)}
            aria-label="Filter variants by fuel"
            className="h-9 px-2.5 rounded-lg bg-surface-2 border border-border text-xs"
          >
            <option value="ALL">{t("allFuelTypes")}</option>
            {Array.from(new Set(variants.map((v) => v.fuel))).map((f) => (
              <option key={f} value={f}>{translateFuel(locale, f)}</option>
            ))}
          </select>
          <select
            value={transFilter}
            onChange={(e) => setTransFilter(e.target.value)}
            aria-label="Filter variants by transmission"
            className="h-9 px-2.5 rounded-lg bg-surface-2 border border-border text-xs"
          >
            <option value="ALL">{t("allTransmissions")}</option>
            {Array.from(new Set(variants.map((v) => v.transmission))).map((tr) => (
              <option key={tr} value={tr}>{tr}</option>
            ))}
          </select>
        </div>
      </div>

      {compareMode && comparedVariants.length > 1 ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-muted">
              {t("showingModels")} {comparedVariants.length} {comparedVariants.length < filteredVariants.length ? `${t("ofModels")} ${filteredVariants.length} ` : ""}{t("tabVariants")}
            </span>
            <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={diffOnly}
                onChange={(e) => setDiffOnly(e.target.checked)}
                className="accent-cobalt w-4 h-4"
              />
              {t("showDifferencesOnly")}
            </label>
          </div>

          <div className="overflow-x-auto rounded-[14px] border border-border">
            <table className="w-full text-left text-xs min-w-[560px]">
              <thead className="bg-surface-2 border-b border-border">
                <tr>
                  <th className="p-3 w-40 text-muted uppercase">Trim / Feature</th>
                  {comparedVariants.map((v) => (
                    <th key={v.id} className="p-3 align-top">
                      <button
                        type="button"
                        onClick={() => onSelectVariant(v.id)}
                        className={`text-left font-bold hover:text-accent ${v.id === selectedVariantId ? "text-accent" : ""}`}
                      >
                        {v.name}
                      </button>
                      <div className="text-xs font-bold text-cobalt tabular-nums mt-0.5">
                        {v.onRoad.onRoadTotal !== null ? formatINR(v.onRoad.onRoadTotal) : formatINR(v.onRoad.exShowroom)}
                      </div>
                      <div className="text-xs font-normal text-muted">
                        {v.fuel} · {v.transmission}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                <tr>
                  <td className="p-3 font-semibold text-muted">Ex-Showroom</td>
                  {comparedVariants.map((v) => (
                    <td key={v.id} className="p-3 font-semibold tabular-nums">{formatINR(v.onRoad.exShowroom)}</td>
                  ))}
                </tr>
                {comparisonRows.length === 0 ? (
                  <tr>
                    <td colSpan={comparedVariants.length + 1} className="p-4 text-center text-muted">
                      All compared variants share identical recorded specs and features. Uncheck &ldquo;Show Differences Only&rdquo; to see every row.
                    </td>
                  </tr>
                ) : (
                  comparisonRows.map((row) => (
                    <tr key={row.id} className={row.differs ? "bg-accent-soft/15" : ""}>
                      <td className="p-3 font-semibold text-muted">{row.label}</td>
                      {row.values.map((val, idx) => (
                        <td key={idx} className="p-3">
                          {row.isFeature ? (
                            val === "Yes" ? (
                              <span className="inline-flex items-center gap-1 text-success font-semibold">
                                <Check className="w-3.5 h-3.5" /> Included
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-muted">
                                <Minus className="w-3.5 h-3.5" /> No
                              </span>
                            )
                          ) : (
                            <span className={row.differs ? "font-semibold" : "text-muted"}>{val}</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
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
              {tableRows.map((v) => {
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
                        {active ? t("selected") : t("viewBreakupBtn")}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filteredVariants.length > 5 && (
            <button type="button" onClick={() => setShowAll((x) => !x)} aria-expanded={showAll} className="mt-3 w-full rounded-lg border border-border bg-surface-2 py-2.5 text-xs font-bold hover:border-accent">
              {showAll ? t("showFewerVariants") : `${t("showAllVariants")} (${filteredVariants.length})`}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
