"use client";

import React, { useMemo, useState } from "react";
import { Calculator, IndianRupee, TrendingUp } from "lucide-react";
import { calculateEmi } from "@/lib/emi";
import { formatINR } from "@/lib/utils";
import { useLocale } from "@/components/shell/LocaleContext";

const ENERGY_COST: Record<string, { price: number; fallbackEff: number }> = {
  diesel: { price: 90, fallbackEff: 9 },
  cng: { price: 85, fallbackEff: 28 },
  electric: { price: 8, fallbackEff: 18 },
  petrol: { price: 103, fallbackEff: 22 },
  lpg: { price: 72, fallbackEff: 20 },
};

export function CommercialRoiCalculator({
  modelName,
  vehicleType,
  onRoadPrice,
  fuel,
  claimedMileage,
  rangeKm,
  batteryKwh,
}: {
  modelName: string;
  vehicleType: "TRUCK" | "AUTO" | "BUS";
  onRoadPrice: number;
  fuel: string;
  claimedMileage?: number | null;
  rangeKm?: number | null;
  batteryKwh?: number | null;
}) {
  const isAuto = vehicleType === "AUTO";
  const { locale, t } = useLocale();
  const [downPct, setDownPct] = useState(15);
  const [tenureMonths, setTenureMonths] = useState(isAuto ? 36 : 48);
  const [workingDays, setWorkingDays] = useState(25);
  const [dailyKm, setDailyKm] = useState(isAuto ? 90 : 140);
  const [dailyEarning, setDailyEarning] = useState(isAuto ? 1450 : 3800);
  const [monthlyUpkeep, setMonthlyUpkeep] = useState(isAuto ? 2500 : 12000);

  const fuelKey = fuel.toLowerCase().includes("electric")
    ? "electric"
    : fuel.toLowerCase().includes("cng")
      ? "cng"
      : fuel.toLowerCase().includes("lpg")
        ? "lpg"
        : fuel.toLowerCase().includes("petrol")
          ? "petrol"
          : "diesel";

  const stats = useMemo(() => {
    const downPayment = Math.round(onRoadPrice * (downPct / 100));
    const { monthlyEmi: emi } = calculateEmi(onRoadPrice, downPayment, 10.5, tenureMonths);

    const rate = ENERGY_COST[fuelKey];
    let costPerKm = rate.price / rate.fallbackEff;
    if (fuelKey === "electric") {
      const kwh = batteryKwh && batteryKwh > 0 ? batteryKwh : isAuto ? 10 : 35;
      const realRange = rangeKm && rangeKm > 0 ? rangeKm * 0.8 : isAuto ? 120 : 180;
      costPerKm = rate.price / Math.max(1, realRange / kwh);
    } else if (claimedMileage && claimedMileage > 0) {
      costPerKm = rate.price / Math.max(1, claimedMileage * 0.85);
    }

    const monthlyKm = dailyKm * workingDays;
    const monthlyEnergy = Math.round(monthlyKm * costPerKm);
    const monthlyRevenue = dailyEarning * workingDays;
    const monthlyExpenses = emi + monthlyEnergy + monthlyUpkeep;
    const monthlyNetProfit = monthlyRevenue - monthlyExpenses;
    // Full on-road recovery (not just down payment) so "payback" matches buyer expectation.
    const paybackMonths = monthlyNetProfit > 0 ? Math.max(1, Math.ceil(onRoadPrice / monthlyNetProfit)) : null;

    return {
      downPayment,
      emi,
      monthlyKm,
      monthlyEnergy,
      monthlyRevenue,
      monthlyExpenses,
      monthlyNetProfit,
      paybackMonths,
    };
  }, [onRoadPrice, downPct, tenureMonths, fuelKey, batteryKwh, isAuto, rangeKm, claimedMileage, dailyKm, workingDays, dailyEarning, monthlyUpkeep]);

  return (
    <section className="rounded-[14px] border border-border bg-surface p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 text-emerald-500 px-2.5 py-0.5 text-xs font-bold uppercase">
            <TrendingUp className="w-3 h-3" /> {t("commercialRoiBadge")}
          </span>
          <h2 className="font-display font-bold text-xl mt-1">
            {t("commercialRoiTitle")} {modelName}
          </h2>
          <p className="text-xs text-muted">
            {t("commercialRoiSub")}
          </p>
        </div>

        <div className="text-right">
          <div className="text-xs uppercase font-bold text-muted">{t("estMonthlyNetProfit")}</div>
          <div className={`font-display font-extrabold text-2xl tabular-nums ${stats.monthlyNetProfit >= 0 ? "text-success" : "text-danger"}`}>
            {stats.monthlyNetProfit >= 0 ? "" : "−"}
            {formatINR(Math.abs(stats.monthlyNetProfit))}
            <span className="text-xs font-semibold text-muted">/{locale === "hi" ? "माह" : "mo"}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
        <div className="rounded-[14px] bg-surface-2 p-3.5 space-y-1.5">
          <div className="flex justify-between font-bold">
            <span>Daily Gross Earnings</span>
            <span className="text-cobalt tabular-nums">{formatINR(dailyEarning)}/day</span>
          </div>
          <input
            type="range"
            min={isAuto ? 600 : 1200}
            max={isAuto ? 3500 : 12000}
            step={isAuto ? 50 : 200}
            value={dailyEarning}
            onChange={(e) => setDailyEarning(Number(e.target.value))}
            aria-label="Daily gross earnings"
            className="w-full accent-cobalt"
          />
        </div>

        <div className="rounded-[14px] bg-surface-2 p-3.5 space-y-1.5">
          <div className="flex justify-between font-bold">
            <span>Daily Running</span>
            <span className="text-cobalt tabular-nums">{dailyKm} km ({workingDays}d/mo)</span>
          </div>
          <input
            type="range"
            min={30}
            max={isAuto ? 200 : 350}
            step={10}
            value={dailyKm}
            onChange={(e) => setDailyKm(Number(e.target.value))}
            aria-label="Daily commercial running in km"
            className="w-full accent-cobalt"
          />
        </div>

        <div className="rounded-[14px] bg-surface-2 p-3.5 space-y-1.5">
          <div className="flex justify-between font-bold">
            <span>Upkeep / Driver / Tolls</span>
            <span className="text-cobalt tabular-nums">{formatINR(monthlyUpkeep)}/mo</span>
          </div>
          <input
            type="range"
            min={500}
            max={isAuto ? 15000 : 45000}
            step={500}
            value={monthlyUpkeep}
            onChange={(e) => setMonthlyUpkeep(Number(e.target.value))}
            aria-label="Monthly driver and upkeep cost"
            className="w-full accent-cobalt"
          />
        </div>

        <div className="rounded-[14px] bg-surface-2 p-3.5 space-y-1.5">
          <div className="flex justify-between font-bold">
            <span>Down Payment ({downPct}%)</span>
            <span className="text-cobalt tabular-nums">{formatINR(stats.downPayment)}</span>
          </div>
          <input
            type="range"
            min={10}
            max={40}
            step={5}
            value={downPct}
            onChange={(e) => setDownPct(Number(e.target.value))}
            aria-label="Down payment percentage"
            className="w-full accent-cobalt"
          />
        </div>

        <div className="rounded-[14px] bg-surface-2 p-3.5 space-y-1.5">
          <div className="flex justify-between font-bold">
            <span>Working Days / Month</span>
            <span className="text-cobalt tabular-nums">{workingDays} days</span>
          </div>
          <input
            type="range"
            min={15}
            max={30}
            step={1}
            value={workingDays}
            onChange={(e) => setWorkingDays(Number(e.target.value))}
            aria-label="Working days per month"
            className="w-full accent-cobalt"
          />
        </div>

        <div className="rounded-[14px] bg-surface-2 p-3.5 space-y-1.5">
          <div className="flex justify-between font-bold">
            <span>Loan Tenure (@10.5%)</span>
            <span className="text-cobalt tabular-nums">{tenureMonths} mo</span>
          </div>
          <input
            type="range"
            min={24}
            max={60}
            step={12}
            value={tenureMonths}
            onChange={(e) => setTenureMonths(Number(e.target.value))}
            aria-label="Loan tenure months"
            className="w-full accent-cobalt"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="rounded-[14px] border border-border p-3">
          <div className="text-muted font-semibold flex items-center gap-1">
            <IndianRupee className="w-3.5 h-3.5 text-success" /> Monthly Revenue
          </div>
          <div className="font-display font-bold text-base mt-1 tabular-nums">{formatINR(stats.monthlyRevenue)}</div>
        </div>
        <div className="rounded-[14px] border border-border p-3">
          <div className="text-muted font-semibold">Est. Loan EMI</div>
          <div className="font-display font-bold text-base mt-1 tabular-nums">{formatINR(stats.emi)}</div>
        </div>
        <div className="rounded-[14px] border border-border p-3">
          <div className="text-muted font-semibold">{fuelKey === "electric" ? "Charging" : "Fuel"} ({stats.monthlyKm} km)</div>
          <div className="font-display font-bold text-base mt-1 tabular-nums">{formatINR(stats.monthlyEnergy)}</div>
        </div>
        <div className="rounded-[14px] border border-border p-3">
          <div className="text-muted font-semibold flex items-center gap-1">
            <Calculator className="w-3.5 h-3.5 text-cobalt" /> On-Road Payback
          </div>
          <div className="font-display font-bold text-base mt-1 tabular-nums">
            {stats.paybackMonths ? `~${stats.paybackMonths} months` : "Adjust trips"}
          </div>
        </div>
      </div>
    </section>
  );
}
