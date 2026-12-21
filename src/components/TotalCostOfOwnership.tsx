"use client";

import React, { useMemo, useState } from "react";
import { Fuel, Gauge, Wrench, Zap } from "lucide-react";
import { formatINR } from "@/lib/utils";
import { useLocale } from "@/components/shell/LocaleContext";

const FUEL_RATES: Record<string, { price: number; unit: string; defaultEff: number }> = {
  petrol: { price: 103, unit: "₹/L", defaultEff: 18 },
  diesel: { price: 90, unit: "₹/L", defaultEff: 21 },
  cng: { price: 85, unit: "₹/kg", defaultEff: 25 },
  hybrid: { price: 103, unit: "₹/L", defaultEff: 24 },
  electric: { price: 8, unit: "₹/kWh", defaultEff: 7 }, // ~7 km per kWh for cars, ~25 for 2W
};

export function TotalCostOfOwnership({
  modelName,
  vehicleType,
  onRoadPrice,
  fuel,
  claimedMileage,
  rangeKm,
  batteryKwh,
  reportedMileages,
}: {
  modelName: string;
  vehicleType: "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS";
  onRoadPrice: number;
  fuel: string;
  claimedMileage?: number | null;
  rangeKm?: number | null;
  batteryKwh?: number | null;
  reportedMileages?: number[];
}) {
  const { locale, t } = useLocale();
  const [dailyKm, setDailyKm] = useState(
    (vehicleType === "TRUCK" || vehicleType === "BUS") ? 120 : vehicleType === "AUTO" ? 90 : vehicleType === "BIKE" ? 30 : 35
  );
  const fuelKey = fuel.toLowerCase().includes("electric")
    ? "electric"
    : fuel.toLowerCase().includes("diesel")
      ? "diesel"
      : fuel.toLowerCase().includes("cng")
        ? "cng"
        : fuel.toLowerCase().includes("hybrid")
          ? "hybrid"
          : "petrol";

  const rate = FUEL_RATES[fuelKey];
  const isEv = fuelKey === "electric";

  const calc = useMemo(() => {
    const fiveYearKm = dailyKm * 365 * 5;
    let costPerKm = 0;

    if (isEv) {
      const kwh = batteryKwh && batteryKwh > 0 ? batteryKwh : vehicleType === "BIKE" ? 3.5 : vehicleType === "AUTO" ? 10 : (vehicleType === "TRUCK" || vehicleType === "BUS") ? 35 : 40;
      const realRange = rangeKm && rangeKm > 0 ? rangeKm * 0.8 : vehicleType === "BIKE" ? 100 : vehicleType === "AUTO" ? 120 : (vehicleType === "TRUCK" || vehicleType === "BUS") ? 180 : 320;
      const kmPerKwh = realRange / kwh;
      costPerKm = rate.price / Math.max(1, kmPerKwh);
    } else {
      const fallback = (vehicleType === "TRUCK" || vehicleType === "BUS") ? 10 : vehicleType === "AUTO" ? 28 : vehicleType === "BIKE" ? 45 : rate.defaultEff;
      const claimed = claimedMileage && claimedMileage > 0 ? claimedMileage : fallback;
      // Real-world efficiency is typically ~82% of ARAI/WMTC figure.
      const realEff = claimed * 0.82;
      costPerKm = rate.price / Math.max(1, realEff);
    }

    const fiveYearEnergy = Math.round(fiveYearKm * costPerKm);
    const annualService = isEv
      ? vehicleType === "BIKE" ? 2200 : vehicleType === "AUTO" ? 2800 : (vehicleType === "TRUCK" || vehicleType === "BUS") ? 9500 : 4500
      : vehicleType === "BIKE" ? 3800 : vehicleType === "AUTO" ? 6500 : (vehicleType === "TRUCK" || vehicleType === "BUS") ? 18000 : 8500;
    const fiveYearService = annualService * 5;
    const totalFiveYear = onRoadPrice + fiveYearEnergy + fiveYearService;

    const pPurchase = Math.round((onRoadPrice / totalFiveYear) * 100);
    const pEnergy = Math.round((fiveYearEnergy / totalFiveYear) * 100);
    const pService = Math.max(0, 100 - pPurchase - pEnergy);

    return {
      fiveYearKm,
      costPerKm,
      fiveYearEnergy,
      fiveYearService,
      totalFiveYear,
      pPurchase,
      pEnergy,
      pService,
    };
  }, [dailyKm, isEv, batteryKwh, vehicleType, rangeKm, rate.price, rate.defaultEff, claimedMileage, onRoadPrice]);

  const avgReported = useMemo(() => {
    if (!reportedMileages || reportedMileages.length === 0) return null;
    return +(reportedMileages.reduce((a, b) => a + b, 0) / reportedMileages.length).toFixed(1);
  }, [reportedMileages]);

  return (
    <section className="rounded-[14px] border border-border bg-surface p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-cobalt/10 text-cobalt px-2.5 py-0.5 text-xs font-bold uppercase">
            {isEv ? <Zap className="w-3 h-3" /> : <Fuel className="w-3 h-3" />}
            {t("fiveYearTcoBadge")}
          </span>
          <h2 className="font-display font-bold text-xl mt-1">
            {t("tcoTitle")} {modelName}
          </h2>
          <p className="text-xs text-muted">
            {t("tcoSubtitlePrefix")} {isEv ? (locale === "hi" ? "चार्जिंग" : "charging") : (locale === "hi" ? "ईंधन" : "fuel")} {t("tcoSubtitleSuffix")}
          </p>
        </div>

        <div className="text-right">
          <div className="text-xs uppercase font-bold text-muted">{t("runningCost")}</div>
          <div className="font-display font-extrabold text-2xl text-cobalt tabular-nums">
            ₹{calc.costPerKm.toFixed(2)}<span className="text-xs font-semibold text-muted">/km</span>
          </div>
        </div>
      </div>

      {/* Daily distance slider */}
      <div className="rounded-[14px] bg-surface-2 p-4 space-y-2">
        <div className="flex items-center justify-between text-xs font-bold">
          <span>{t("dailyDriving")}</span>
          <span className="text-cobalt tabular-nums">{dailyKm} km/{locale === "hi" ? "दिन" : "day"} ({calc.fiveYearKm.toLocaleString("en-IN")} km)</span>
        </div>
        <input
          type="range"
          min={10}
          max={(vehicleType === "TRUCK" || vehicleType === "BUS") ? 350 : vehicleType === "AUTO" ? 200 : 120}
          step={5}
          value={dailyKm}
          onChange={(e) => setDailyKm(Number(e.target.value))}
          aria-label="Daily travel in km"
          className="w-full accent-cobalt"
        />
        <div className="flex justify-between text-xs text-muted">
          <span>10 km/day (City)</span>
          <span>{vehicleType === "TRUCK" || vehicleType === "AUTO" || vehicleType === "BUS" ? "100 km/day (Fleet)" : "50 km/day (Commute)"}</span>
          <span>{(vehicleType === "TRUCK" || vehicleType === "BUS") ? "350 km/day (Highway)" : vehicleType === "AUTO" ? "200 km/day (Shift)" : "120 km/day (Heavy)"}</span>
        </div>
      </div>

      {/* Visual stacked bar */}
      <div className="space-y-2">
        <div className="h-4 w-full rounded-full overflow-hidden flex bg-surface-2">
          <div style={{ width: `${calc.pPurchase}%` }} className="bg-cobalt transition-all" title={`On-Road Price: ${calc.pPurchase}%`} />
          <div style={{ width: `${calc.pEnergy}%` }} className="bg-coral transition-all" title={`${isEv ? "Charging" : "Fuel"}: ${calc.pEnergy}%`} />
          <div style={{ width: `${calc.pService}%` }} className="bg-warning transition-all" title={`Service: ${calc.pService}%`} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1">
          <div className="rounded-[14px] border border-border p-3">
            <div className="flex items-center gap-1.5 text-muted font-semibold">
              <span className="w-2.5 h-2.5 rounded-full bg-cobalt" /> On-Road Purchase ({calc.pPurchase}%)
            </div>
            <div className="font-display font-bold text-base mt-1 tabular-nums">{formatINR(onRoadPrice)}</div>
          </div>
          <div className="rounded-[14px] border border-border p-3">
            <div className="flex items-center gap-1.5 text-muted font-semibold">
              <span className="w-2.5 h-2.5 rounded-full bg-coral" /> 5-Yr {isEv ? "Charging" : "Fuel"} ({calc.pEnergy}%)
            </div>
            <div className="font-display font-bold text-base mt-1 tabular-nums">{formatINR(calc.fiveYearEnergy)}</div>
          </div>
          <div className="rounded-[14px] border border-border p-3">
            <div className="flex items-center gap-1.5 text-muted font-semibold">
              <span className="w-2.5 h-2.5 rounded-full bg-warning" /> 5-Yr Service ({calc.pService}%)
            </div>
            <div className="font-display font-bold text-base mt-1 tabular-nums flex items-center gap-1">
              <Wrench className="w-3.5 h-3.5 text-muted" /> {formatINR(calc.fiveYearService)}
            </div>
          </div>
        </div>
      </div>

      {/* Real-world vs Claimed Mileage summary */}
      {(claimedMileage || avgReported) && (
        <div className="rounded-[14px] border border-border bg-surface-2/60 p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2">
            <Gauge className="w-4 h-4 text-cobalt shrink-0" />
            <div>
              <div className="font-bold">Real-World vs Claimed Mileage</div>
              <div className="text-muted">
                {avgReported
                  ? `Verified owners report ${avgReported} kmpl vs ${claimedMileage ?? "—"} kmpl claimed.`
                  : `ARAI/WMTC claimed: ${claimedMileage} kmpl (expect ~${Math.round(claimedMileage! * 0.82)} kmpl in mixed city traffic).`}
              </div>
            </div>
          </div>
          <div className="text-right font-display font-bold text-sm text-cobalt tabular-nums">
            Total 5-Yr Cost: {formatINR(calc.totalFiveYear)}
          </div>
        </div>
      )}

      {!claimedMileage && !avgReported && (
        <div className="flex items-center justify-between text-xs pt-1 border-t border-border">
          <span className="text-muted font-semibold">Estimated 5-Year Total Ownership Cost</span>
          <span className="font-display font-extrabold text-base text-cobalt tabular-nums">{formatINR(calc.totalFiveYear)}</span>
        </div>
      )}
    </section>
  );
}
