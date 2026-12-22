"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { isPublicSpec, specLabel, specValue, specWinners } from "@/lib/spec-labels";
import { Share2, Trophy, Check, X } from "lucide-react";
import { formatINR, getModelUrl } from "@/lib/utils";
import { ModelThumb } from "@/components/ModelThumb";
import { CompareAddSearch, type CompareCatalogOption } from "@/components/CompareModelPicker";
import { useCompare } from "@/components/CompareContext";
import { useLocale } from "@/components/shell/LocaleContext";
import { translateFuel } from "@/lib/i18n";

interface CompareVehicle {
  id: string;
  name: string;
  slug: string;
  brandName: string;
  brandSlug: string;
  brandLogo?: string | null;
  bodyType?: string;
  type: "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS";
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
  catalogOptions = [],
}: {
  vehicles: CompareVehicle[];
  cityName: string;
  catalogOptions?: CompareCatalogOption[];
}) {
  const router = useRouter();
  const { locale, t } = useLocale();
  const { setItemsList } = useCompare();
  const [diffOnly, setDiffOnly] = useState(false);
  const [copied, setCopied] = useState(false);

  const currentSlugs = vehicles.map((v) => `${v.brandSlug}-${v.slug}`);
  const vehicleType = vehicles[0]?.type ?? null;

  const syncCompareTray = (list: Array<{ id: string; slug: string; brandSlug: string; name: string; brandName: string; type: "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS"; image: string; price: number }>) => {
    setItemsList(list);
  };

  const handleRemoveVehicle = (v: CompareVehicle) => {
    const remaining = vehicles.filter((x) => x.id !== v.id);
    syncCompareTray(
      remaining.map((x) => ({
        id: x.id,
        slug: x.slug,
        brandSlug: x.brandSlug,
        name: x.name,
        brandName: x.brandName,
        type: x.type,
        image: x.image,
        price: x.onRoadPrice ?? x.exShowroomPrice,
      })),
    );
    if (remaining.length < 2) {
      router.push("/compare");
      return;
    }
    router.push(`/compare/${remaining.map((x) => `${x.brandSlug}-${x.slug}`).join("-vs-")}`);
  };

  const handleAddVehicle = (opt: CompareCatalogOption) => {
    if (vehicles.length >= 4) return;
    syncCompareTray([
      ...vehicles.map((x) => ({
        id: x.id,
        slug: x.slug,
        brandSlug: x.brandSlug,
        name: x.name,
        brandName: x.brandName,
        type: x.type,
        image: x.image,
        price: x.onRoadPrice ?? x.exShowroomPrice,
      })),
      {
        id: opt.id,
        slug: opt.slug,
        brandSlug: opt.brandSlug,
        name: opt.name,
        brandName: opt.brandName,
        type: opt.type,
        image: opt.image,
        price: opt.exMin,
      },
    ]);
    const next = [...currentSlugs, `${opt.brandSlug}-${opt.slug}`];
    router.push(`/compare/${next.join("-vs-")}`);
  };

  const allKeys = Array.from(
    new Set(vehicles.flatMap((v) => Object.keys(v.specs)))
  ).filter((k) => isPublicSpec(k) && vehicles.some((v) => v.specs[k] !== undefined && v.specs[k] !== 0));

  const visibleKeys = diffOnly
    ? allKeys.filter((k) => new Set(vehicles.map((v) => String(v.specs[k] ?? ""))).size > 1)
    : allKeys;

  const copyShareLink = async () => {
    if (typeof window === "undefined") return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Insecure context / denied permission — leave button state unchanged.
    }
  };

  const effectivePrice = (v: CompareVehicle) => v.onRoadPrice ?? v.exShowroomPrice;
  const pricedVehicles = vehicles.filter((v) => effectivePrice(v) > 0);
  const lowestPrice = pricedVehicles.length ? Math.min(...pricedVehicles.map(effectivePrice)) : null;
  const bestPriceVehicle = pricedVehicles.find((v) => effectivePrice(v) === lowestPrice) ?? null;

  const effValue = (v: CompareVehicle) => Number(v.specs.mileageArai ?? v.specs.mileage ?? v.specs.rangeKm ?? 0);
  const maxEff = Math.max(...vehicles.map(effValue));
  const sameUnit = new Set(vehicles.map((v) => Boolean(v.specs.rangeKm))).size === 1;
  const bestEffVehicle = sameUnit && vehicles.every((v) => effValue(v) > 0) ? vehicles.find((v) => effValue(v) === maxEff) ?? null : null;

  const payloadValue = (v: CompareVehicle) => Number(v.specs.payloadKg ?? 0);
  const maxPayload = Math.max(...vehicles.map(payloadValue));
  const bestPayloadVehicle = (vehicleType === "TRUCK" || vehicleType === "AUTO" || vehicleType === "BUS") && maxPayload > 0
    ? vehicles.find((v) => payloadValue(v) === maxPayload) ?? null
    : null;

  const maxScore = Math.max(...vehicles.map((v) => v.expertScore ?? 0));
  const bestScoreVehicle = maxScore > 0 ? vehicles.find((v) => (v.expertScore ?? 0) === maxScore) ?? null : null;

  return (
    <div className="space-y-6">
      {/* Quick Winner Summary Cards */}
      {(bestPriceVehicle || bestEffVehicle || bestPayloadVehicle || bestScoreVehicle) && (
        <div className={`grid grid-cols-1 gap-4 ${bestPayloadVehicle ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-3"}`}>
          {bestPriceVehicle && (
            <div className="rounded-[14px] border border-success/30 bg-success/5 p-4 space-y-1">
              <div className="text-xs font-bold uppercase text-success flex items-center gap-1">
                <Trophy className="w-3.5 h-3.5" /> {t("bestValue")}
              </div>
              <div className="font-display font-bold text-sm">{bestPriceVehicle.brandName} {bestPriceVehicle.name}</div>
              <div className="text-xs text-muted">{formatINR(effectivePrice(bestPriceVehicle))}</div>
            </div>
          )}
          {bestPayloadVehicle && (
            <div className="rounded-[14px] border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-1">
              <div className="text-xs font-bold uppercase text-emerald-500 flex items-center gap-1">
                <Trophy className="w-3.5 h-3.5" /> {t("highestPayload")}
              </div>
              <div className="font-display font-bold text-sm">{bestPayloadVehicle.brandName} {bestPayloadVehicle.name}</div>
              <div className="text-xs text-muted">{maxPayload.toLocaleString("en-IN")} kg</div>
            </div>
          )}
          {bestEffVehicle && (
            <div className="rounded-[14px] border border-cobalt/30 bg-cobalt/5 p-4 space-y-1">
              <div className="text-xs font-bold uppercase text-cobalt flex items-center gap-1">
                <Trophy className="w-3.5 h-3.5" /> {t("bestMileageRange")}
              </div>
              <div className="font-display font-bold text-sm">{bestEffVehicle.brandName} {bestEffVehicle.name}</div>
              <div className="text-xs text-muted">
                {bestEffVehicle.specs.rangeKm ? `${bestEffVehicle.specs.rangeKm} km` : `${effValue(bestEffVehicle)} kmpl`}
              </div>
            </div>
          )}
          {bestScoreVehicle && (
            <div className="rounded-[14px] border border-warning/40 bg-warning/10 p-4 space-y-1">
              <div className="text-xs font-bold uppercase text-warning flex items-center gap-1">
                <Trophy className="w-3.5 h-3.5" /> {t("highestExpertScore")}
              </div>
              <div className="font-display font-bold text-sm">{bestScoreVehicle.brandName} {bestScoreVehicle.name}</div>
              <div className="text-xs text-muted">{bestScoreVehicle.expertScore}/10</div>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4">
          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={diffOnly}
              onChange={(e) => setDiffOnly(e.target.checked)}
              className="accent-cobalt w-4 h-4"
            />
            {t("highlightDifferencesOnly")}
          </label>

          {vehicles.length < 4 && catalogOptions.length > 0 && (
            <div className="w-full sm:w-72">
              <CompareAddSearch
                options={catalogOptions}
                selectedSlugs={currentSlugs}
                vehicleType={vehicleType}
                onSelect={handleAddVehicle}
                placeholder={`+ ${vehicleType === "BIKE" ? t("bikes") : vehicleType === "TRUCK" ? t("trucks") : vehicleType === "AUTO" ? t("autoThreeWheel") : vehicleType === "BUS" ? t("buses") : t("cars")} (${vehicles.length}/4)`}
              />
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={copyShareLink}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-4 py-2 text-xs font-bold hover:bg-surface-2"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-success" /> : <Share2 className="w-3.5 h-3.5" />}
          {copied ? t("linkCopied") : t("shareComparison")}
        </button>
      </div>

      <div className="overflow-x-auto rounded-[14px] border border-border bg-surface">
        <table className="w-full text-left text-xs sm:min-w-[640px]">
          <thead className="sticky top-0 bg-surface border-b border-border">
            <tr>
              <th className="sticky left-0 z-20 bg-surface p-2.5 sm:p-4 w-24 sm:w-44 text-muted uppercase">{t("specification")}</th>
              {vehicles.map((v) => (
                <th key={v.id} className="min-w-[128px] p-2.5 sm:p-4 align-top relative">
                  <button
                    type="button"
                    onClick={() => handleRemoveVehicle(v)}
                    title={`Remove ${v.brandName} ${v.name}`}
                    aria-label={`Remove ${v.brandName} ${v.name} from comparison`}
                    className="absolute top-2.5 right-2.5 z-10 w-6 h-6 rounded-full bg-surface-2 border border-border flex items-center justify-center text-muted hover:text-danger hover:border-danger/40 transition"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                  <Link href={getModelUrl(v.type, v.brandSlug, v.slug)} className="block group space-y-2 pr-4">
                    <div className="relative w-full aspect-[16/10] max-w-[280px] rounded-lg overflow-hidden bg-surface-2">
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
                    <div className="text-xs text-muted font-semibold">{v.brandName}</div>
                    <div className="font-display font-bold text-sm group-hover:text-cobalt">{v.name}</div>
                    <div className="text-cobalt font-bold">{v.onRoadPrice !== null ? formatINR(v.onRoadPrice) : v.exShowroomPrice > 0 ? formatINR(v.exShowroomPrice) : "Price on request"}</div>
                    <div className="text-xs text-muted font-normal">{v.onRoadPrice !== null ? `On-road ${cityName}` : "Ex-showroom · on-road not available"}</div>
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            <tr>
              <td className="sticky left-0 bg-surface p-2.5 sm:p-3.5 font-semibold text-muted">{t("exShowroom")}</td>
              {vehicles.map((v) => (
                <td key={v.id} className="p-3.5 font-semibold">{v.exShowroomPrice > 0 ? formatINR(v.exShowroomPrice) : "Price on request"}</td>
              ))}
            </tr>
            <tr>
              <td className="sticky left-0 bg-surface p-2.5 sm:p-3.5 font-semibold text-muted">{t("fuelTransmission")}</td>
              {vehicles.map((v) => (
                <td key={v.id} className="p-3.5">{translateFuel(locale, v.fuel)} · {v.transmission}</td>
              ))}
            </tr>
            {maxScore > 0 && (
            <tr>
              <td className="sticky left-0 bg-surface p-2.5 sm:p-3.5 font-semibold text-muted">{t("expertScoreLabel")}</td>
              {vehicles.map((v) => (
                <td key={v.id} className="p-3.5 font-bold text-cobalt">{v.expertScore ? `${v.expertScore}/10` : "—"}</td>
              ))}
            </tr>
            )}
            {visibleKeys.map((key) => {
              const winners = specWinners(key, vehicles.map((v) => v.specs[key]));

              return (
                <tr key={key} className="hover:bg-surface-2/40">
                  <td className="sticky left-0 bg-surface p-2.5 sm:p-3.5 font-semibold text-muted">{specLabel(key)}</td>
                  {vehicles.map((v, idx) => {
                    const val = v.specs[key];
                    const isWinner = winners.includes(idx);
                    return (
                      <td key={v.id} className={`p-3.5 ${isWinner ? "font-bold text-success" : ""}`}>
                        <span className="inline-flex items-center gap-1">
                          {specValue(val)}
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

