"use client";

import React from "react";
import Link from "next/link";
import { Scale, Star, Fuel, Gauge, Zap } from "lucide-react";
import { formatINR, formatINRRange, getModelUrl } from "@/lib/utils";
import { useCompare } from "./CompareContext";
import { useLocale } from "./shell/LocaleContext";
import { translateBody, translateFuel } from "@/lib/i18n";
import { ModelThumb } from "@/components/ModelThumb";

export interface VehicleCardProps {
  id: string;
  name: string;
  slug: string;
  brandName: string;
  brandSlug: string;
  type: "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS";
  bodyType: string;
  status: string;
  image: string;
  /** Shown on a white tile when the model has no photo yet. */
  brandLogo?: string | null;
  onRoadMin: number;
  onRoadMax: number;
  exMin: number;
  /** What onRoadMin/Max hold: on-road, ex-showroom (state rules missing), expected (upcoming) or NONE (no price yet). */
  priceBasis?: "ON_ROAD" | "EX_SHOWROOM" | "EXPECTED" | "NONE";
  priceNote?: string | null;
  cityName: string;
  fuel: string;
  powerBhp?: number;
  mileage?: number;
  rangeKm?: number;
  expertScore?: number | null;
  isSample?: boolean;
}

export function VehicleCard(v: VehicleCardProps) {
  const { addItem, hasItem } = useCompare();
  const { locale, t } = useLocale();
  const compared = hasItem(v.id);

  const href = getModelUrl(v.type, v.brandSlug, v.slug);

  return (
    <div
      className="group relative rounded-[14px] border border-border bg-surface overflow-hidden shadow-sm hover:shadow-xl motion-safe:hover:-translate-y-1 transition flex flex-col"
    >
      <Link href={href} className="relative aspect-[16/10] bg-surface-2 overflow-hidden block">
        <ModelThumb
          image={v.image}
          brandLogo={v.brandLogo}
          brandName={v.brandName}
          bodyType={v.bodyType}
          type={v.type}
          alt={`${v.brandName} ${v.name}`}
          sizes="(min-width:1024px) 25vw, (min-width:640px) 50vw, 100vw"
          className="group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
          <span className="rounded-full bg-foreground/80 text-background px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider">
            {translateBody(locale, v.bodyType)}
          </span>
          {v.status === "UPCOMING" && (
            <span className="rounded-full bg-coral text-white px-2.5 py-0.5 text-xs font-bold uppercase">
              {t("upcoming")}
            </span>
          )}
          {v.isSample && (
            <span className="rounded-full bg-warning text-black px-2.5 py-0.5 text-xs font-bold uppercase" title="Sample data for demonstration, not a real listing">
              {t("sample")}
            </span>
          )}
        </div>
        {v.expertScore && (
          <div className="absolute top-2.5 right-2.5 rounded-lg bg-cobalt text-white px-2 py-0.5 text-xs font-bold flex items-center gap-1 shadow">
            <Star className="w-3 h-3 fill-current" />
            {v.expertScore.toFixed(1)}
          </div>
        )}
      </Link>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-muted">
              {v.brandName}
            </span>
          </div>
          <Link href={href} className="block mt-0.5 font-display font-bold text-lg hover:text-cobalt transition">
            {v.name}
          </Link>

          <div className="mt-2">
            {v.priceBasis === "NONE" || v.onRoadMin <= 0 ? (
              <>
                <div className="text-base font-bold text-foreground">{t("priceComingSoon")}</div>
                <div className="text-xs text-muted">{t("confirmingPricesFor")} {v.cityName}</div>
              </>
            ) : (
              <>
                <div className="text-base font-bold text-foreground">{formatINRRange(v.onRoadMin, v.onRoadMax)}</div>
                <div className="text-xs text-muted">
                  {v.priceBasis === "EX_SHOWROOM"
                    ? v.priceNote ?? t("exShowroom")
                    : v.priceBasis === "EXPECTED"
                      ? t("expectedPrice")
                      : <>{t("onRoadIn")} {v.cityName} · {t("exShowroom")} {formatINR(v.exMin)}</>}
                </div>
              </>
            )}
          </div>

          <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted">
            {v.fuel && (
              <span className="inline-flex items-center gap-1 rounded-md bg-surface-2 px-2 py-1">
                {v.fuel === "Electric" ? <Zap className="w-3 h-3 text-success" /> : <Fuel className="w-3 h-3 text-cobalt" />}
                {translateFuel(locale, v.fuel)}
              </span>
            )}
            {v.powerBhp ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-surface-2 px-2 py-1">
                <Gauge className="w-3 h-3 text-coral" /> {v.powerBhp} bhp
              </span>
            ) : null}
            {v.rangeKm ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-surface-2 px-2 py-1 text-success font-medium">
                {v.rangeKm} km range
              </span>
            ) : v.mileage ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-surface-2 px-2 py-1">
                {v.mileage} kmpl
              </span>
            ) : null}
          </div>
        </div>

        <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-2">
          <Link
            href={href}
            className="flex-1 text-center rounded-lg bg-cobalt hover:bg-cobalt-hover text-white text-xs font-semibold py-2.5 transition"
          >
            {t("viewDetails")}
          </Link>
          <button
            type="button"
            onClick={() =>
              addItem({
                id: v.id,
                slug: v.slug,
                brandSlug: v.brandSlug,
                name: v.name,
                brandName: v.brandName,
                type: v.type,
                image: v.image,
                price: v.onRoadMin,
              })
            }
            className={`inline-flex items-center gap-1 rounded-lg border px-3 py-2.5 text-xs font-semibold transition ${
              compared
                ? "border-coral bg-coral/10 text-coral"
                : "border-border hover:bg-surface-2 text-foreground"
            }`}
            aria-pressed={compared}
          >
            <Scale className="w-3.5 h-3.5" />
            {compared ? t("added") : t("compare")}
          </button>
        </div>
      </div>
    </div>
  );
}

