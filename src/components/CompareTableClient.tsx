"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Share2, Trophy, Check } from "lucide-react";
import { formatINR, getModelUrl } from "@/lib/utils";
import { ModelThumb } from "@/components/ModelThumb";

interface CompareVehicle {
  id: string;
  name: string;
  slug: string;
  brandName: string;
  brandSlug: string;
  brandLogo?: string | null;
  bodyType?: string;
  type: "CAR" | "BIKE";
  image: string;
  /** null when on-road pricing is not available for the selected state. */
  onRoadPrice: number | null;
  exShowroomPrice: number;
  fuel: string;
  transmission: string;
  expertScore: number | null;
  specs: Record<string, string | number | boolean>;
}

export function CompareTableClient({
  vehicles,
  cityName,
}: {
  vehicles: CompareVehicle[];
  cityName: string;
}) {
  const [diffOnly, setDiffOnly] = useState(false);
  const [copied, setCopied] = useState(false);

  const allKeys = Array.from(
    new Set(vehicles.flatMap((v) => Object.keys(v.specs)))
  ).filter((k) => vehicles.some((v) => v.specs[k] !== undefined && v.specs[k] !== 0));

  const visibleKeys = diffOnly
    ? allKeys.filter((k) => new Set(vehicles.map((v) => String(v.specs[k] ?? ""))).size > 1)
    : allKeys;

  const copyShareLink = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const effectivePrice = (v: CompareVehicle) => v.onRoadPrice ?? v.exShowroomPrice;
  const pricedVehicles = vehicles.filter((v) => effectivePrice(v) > 0);
  const lowestPrice = pricedVehicles.length ? Math.min(...pricedVehicles.map(effectivePrice)) : null;
  const bestPriceVehicle = pricedVehicles.find((v) => effectivePrice(v) === lowestPrice) ?? null;

  const effValue = (v: CompareVehicle) => Number(v.specs.mileageArai ?? v.specs.mileage ?? v.specs.rangeKm ?? 0);
  const maxEff = Math.max(...vehicles.map(effValue));
  const bestEffVehicle = maxEff > 0 ? vehicles.find((v) => effValue(v) === maxEff) ?? null : null;

  const maxScore = Math.max(...vehicles.map((v) => v.expertScore ?? 0));
  const bestScoreVehicle = maxScore > 0 ? vehicles.find((v) => (v.expertScore ?? 0) === maxScore) ?? null : null;

  return (
    <div className="space-y-6">
      {/* Quick Winner Summary Cards */}
      {(bestPriceVehicle || bestEffVehicle || bestScoreVehicle) && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {bestPriceVehicle && (
            <div className="rounded-[14px] border border-success/30 bg-success/5 p-4 space-y-1">
              <div className="text-[11px] font-bold uppercase text-success flex items-center gap-1">
                <Trophy className="w-3.5 h-3.5" /> Best Value
              </div>
              <div className="font-display font-bold text-sm">{bestPriceVehicle.brandName} {bestPriceVehicle.name}</div>
              <div className="text-xs text-muted">Lowest price at {formatINR(effectivePrice(bestPriceVehicle))}</div>
            </div>
          )}
          {bestEffVehicle && (
            <div className="rounded-[14px] border border-cobalt/30 bg-cobalt/5 p-4 space-y-1">
              <div className="text-[11px] font-bold uppercase text-cobalt flex items-center gap-1">
                <Trophy className="w-3.5 h-3.5" /> Best Mileage / Range
              </div>
              <div className="font-display font-bold text-sm">{bestEffVehicle.brandName} {bestEffVehicle.name}</div>
              <div className="text-xs text-muted">
                {bestEffVehicle.specs.rangeKm ? `${bestEffVehicle.specs.rangeKm} km range` : `${effValue(bestEffVehicle)} kmpl claimed`}
              </div>
            </div>
          )}
          {bestScoreVehicle && (
            <div className="rounded-[14px] border border-warning/40 bg-warning/10 p-4 space-y-1">
              <div className="text-[11px] font-bold uppercase text-warning flex items-center gap-1">
                <Trophy className="w-3.5 h-3.5" /> Highest Expert Score
              </div>
              <div className="font-display font-bold text-sm">{bestScoreVehicle.brandName} {bestScoreVehicle.name}</div>
              <div className="text-xs text-muted">{bestScoreVehicle.expertScore}/10 Sorts Vahan rating</div>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
          <input
            type="checkbox"
            checked={diffOnly}
            onChange={(e) => setDiffOnly(e.target.checked)}
            className="accent-cobalt w-4 h-4"
          />
          Highlight Differences Only
        </label>

        <button
          type="button"
          onClick={copyShareLink}
          className="inline-flex items-center gap-1.5 rounded-[10px] border border-border bg-surface px-4 py-2 text-xs font-bold hover:bg-surface-2"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-success" /> : <Share2 className="w-3.5 h-3.5" />}
          {copied ? "Link Copied!" : "Share Comparison"}
        </button>
      </div>

      <div className="overflow-x-auto rounded-[14px] border border-border bg-surface">
        <table className="w-full text-left text-xs min-w-[640px]">
          <thead className="sticky top-0 bg-surface border-b border-border">
            <tr>
              <th className="p-4 w-44 text-muted uppercase">Specification</th>
              {vehicles.map((v) => (
                <th key={v.id} className="p-4 align-top">
                  <Link href={getModelUrl(v.type, v.brandSlug, v.slug)} className="block group space-y-2">
                    <div className="relative w-full h-28 rounded-lg overflow-hidden bg-surface-2">
                      <ModelThumb
                        image={v.image}
                        brandLogo={v.brandLogo}
                        brandName={v.brandName}
                        bodyType={v.bodyType}
                        type={v.type}
                        alt={`${v.brandName} ${v.name}`}
                        sizes="300px"
                      />
                    </div>
                    <div className="text-[11px] text-muted font-semibold">{v.brandName}</div>
                    <div className="font-display font-bold text-sm group-hover:text-cobalt">{v.name}</div>
                    <div className="text-cobalt font-bold">{v.onRoadPrice !== null ? formatINR(v.onRoadPrice) : formatINR(v.exShowroomPrice)}</div>
                    <div className="text-[10px] text-muted font-normal">{v.onRoadPrice !== null ? `On-road ${cityName}` : "Ex-showroom · on-road not available"}</div>
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            <tr>
              <td className="p-3.5 font-semibold text-muted">Ex-Showroom</td>
              {vehicles.map((v) => (
                <td key={v.id} className="p-3.5 font-semibold">{formatINR(v.exShowroomPrice)}</td>
              ))}
            </tr>
            <tr>
              <td className="p-3.5 font-semibold text-muted">Fuel / Transmission</td>
              {vehicles.map((v) => (
                <td key={v.id} className="p-3.5">{v.fuel} · {v.transmission}</td>
              ))}
            </tr>
            <tr>
              <td className="p-3.5 font-semibold text-muted">Expert Score</td>
              {vehicles.map((v) => (
                <td key={v.id} className="p-3.5 font-bold text-cobalt">{v.expertScore ? `${v.expertScore}/10` : "—"}</td>
              ))}
            </tr>
            {visibleKeys.map((key) => {
              const numericVals = vehicles.map((v) =>
                typeof v.specs[key] === "number" ? (v.specs[key] as number) : -Infinity
              );
              const maxVal = Math.max(...numericVals);
              const hasWinner = Number.isFinite(maxVal) && maxVal > 0 && new Set(numericVals).size > 1;

              return (
                <tr key={key} className="hover:bg-surface-2/40">
                  <td className="p-3.5 font-semibold text-muted capitalize">
                    {key.replace(/([A-Z])/g, " $1")}
                  </td>
                  {vehicles.map((v, idx) => {
                    const val = v.specs[key];
                    const isWinner = hasWinner && numericVals[idx] === maxVal;
                    return (
                      <td key={v.id} className={`p-3.5 ${isWinner ? "font-bold text-success" : ""}`}>
                        <span className="inline-flex items-center gap-1">
                          {val !== undefined && val !== 0 ? String(val) : "—"}
                          {isWinner && <Trophy className="w-3.5 h-3.5 text-warning" />}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

