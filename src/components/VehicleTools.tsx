"use client";

import React, { useMemo, useState } from "react";
import { BatteryCharging, Calculator, ShieldCheck, Zap } from "lucide-react";
import { formatINR } from "@/lib/utils";

export function DisabledFeature({ title }: { title: string }) {
  return (
    <div className="rounded-[18px] border border-border bg-surface p-10 text-center space-y-3">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface-2">
        <Zap className="h-5 w-5 text-muted" />
      </div>
      <h1 className="font-display font-extrabold text-2xl">{title}</h1>
      <p className="mx-auto max-w-lg text-sm text-muted">
        This launch-controlled feature is temporarily disabled. It will become available after the required data
        providers and admin approval process are enabled.
      </p>
    </div>
  );
}

export function EvIntelligenceClient({ enabled = true }: { enabled?: boolean }) {
  const [exPrice, setExPrice] = useState(1500000);
  const [battery, setBattery] = useState(50);
  const [range, setRange] = useState(450);
  const [current, setCurrent] = useState(20);
  const [rate, setRate] = useState(8);
  const [distance, setDistance] = useState(1200);
  const [iceCost, setIceCost] = useState(2.8);
  const [traffic, setTraffic] = useState(1);
  const [temperature, setTemperature] = useState(1);

  const result = useMemo(() => {
    const factor = 1 / (traffic * temperature);
    const usableRange = range * factor;
    const chargeKwh = battery * (1 - current / 100);
    const chargeCost = chargeKwh * rate;
    const fullChargeTime = battery / 7;
    const monthlyEvCost = (distance / usableRange) * chargeCost;
    const monthlyIceCost = distance * iceCost;
    const monthlySaving = monthlyIceCost - monthlyEvCost;
    const batteryReplacementReserve = exPrice * 0.12;
    const degradationThreeYear = battery * 0.92;
    return { usableRange, chargeCost, fullChargeTime, monthlyEvCost, monthlyIceCost, monthlySaving, batteryReplacementReserve, degradationThreeYear };
  }, [exPrice, battery, range, current, rate, distance, iceCost, traffic, temperature]);

  const numberInput = "h-10 w-full rounded-[10px] border border-border bg-surface-2 px-3 text-sm";

  return (
    <div className="space-y-6">
      {!enabled && (
        <div className="rounded-[14px] border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
          Preview mode: these tools are visible for review, but live calculations are disabled until EV Intelligence is enabled.
        </div>
      )}
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <section className="rounded-[18px] border border-border bg-surface p-5 space-y-5">
          <div className="flex items-center gap-2">
            <BatteryCharging className="h-5 w-5 text-cobalt" />
            <h2 className="font-display text-xl font-bold">EV charging & ownership estimate</h2>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold">Ex-showroom price
              <input disabled={!enabled} type="number" min={100000} value={exPrice} onChange={(e) => setExPrice(Number(e.target.value))} className={`${numberInput} mt-1 disabled:opacity-60`} />
            </label>
            <label className="text-xs font-semibold">Battery capacity (kWh)
              <input disabled={!enabled} type="number" min={1} value={battery} onChange={(e) => setBattery(Number(e.target.value))} className={`${numberInput} mt-1 disabled:opacity-60`} />
            </label>
            <label className="text-xs font-semibold">Claimed range (km)
              <input disabled={!enabled} type="number" min={1} value={range} onChange={(e) => setRange(Number(e.target.value))} className={`${numberInput} mt-1 disabled:opacity-60`} />
            </label>
            <label className="text-xs font-semibold">Current battery (%)
              <input disabled={!enabled} type="number" min={0} max={100} value={current} onChange={(e) => setCurrent(Number(e.target.value))} className={`${numberInput} mt-1 disabled:opacity-60`} />
            </label>
            <label className="text-xs font-semibold">Charging tariff (₹/kWh)
              <input disabled={!enabled} type="number" min={0} value={rate} onChange={(e) => setRate(Number(e.target.value))} className={`${numberInput} mt-1 disabled:opacity-60`} />
            </label>
            <label className="text-xs font-semibold">Monthly distance (km)
              <input disabled={!enabled} type="number" min={0} value={distance} onChange={(e) => setDistance(Number(e.target.value))} className={`${numberInput} mt-1 disabled:opacity-60`} />
            </label>
            <label className="text-xs font-semibold">ICE cost (₹/km)
              <input disabled={!enabled} type="number" min={0} step={0.1} value={iceCost} onChange={(e) => setIceCost(Number(e.target.value))} className={`${numberInput} mt-1 disabled:opacity-60`} />
            </label>
            <label className="text-xs font-semibold">Traffic range factor
              <select disabled={!enabled} value={traffic} onChange={(e) => setTraffic(Number(e.target.value))} className={`${numberInput} mt-1 disabled:opacity-60`}>
                <option value={0.85}>Heavy traffic</option>
                <option value={1}>Mixed traffic</option>
                <option value={1.12}>Open highway</option>
              </select>
            </label>
            <label className="text-xs font-semibold sm:col-span-2">Temperature range factor
              <select disabled={!enabled} value={temperature} onChange={(e) => setTemperature(Number(e.target.value))} className={`${numberInput} mt-1 disabled:opacity-60`}>
                <option value={0.85}>Very hot or cold</option>
                <option value={1}>Normal weather</option>
              </select>
            </label>
          </div>
        </section>

        <aside className="rounded-[18px] border border-border bg-surface p-5 space-y-4">
          <h3 className="font-display text-lg font-bold">Estimated results</h3>
          {[
            ["Real-world range", `${Math.round(result.usableRange)} km`],
            ["Charge to full", `${formatINR(result.chargeCost)} estimated`],
            ["Approx. charge time", `${result.fullChargeTime.toFixed(1)} hours at 7 kW`],
            ["Monthly EV running cost", formatINR(result.monthlyEvCost)],
            ["Monthly ICE comparison", formatINR(result.monthlyIceCost)],
            ["Monthly estimated saving", formatINR(result.monthlySaving)],
            ["Battery capacity after 3 years", `${result.degradationThreeYear.toFixed(1)} kWh`],
            ["Battery replacement reserve", formatINR(result.batteryReplacementReserve)],
          ].map(([label, value]) => (
            <div key={label} className="flex items-start justify-between gap-3 border-b border-border pb-3 last:border-0">
              <span className="text-xs text-muted">{label}</span>
              <strong className="text-right text-sm">{value}</strong>
            </div>
          ))}
          <p className="text-[11px] text-muted">
            Indicative estimate only. Confirm energy consumption, battery warranty, state subsidy and taxes before purchase.
          </p>
        </aside>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-[14px] border border-border bg-surface p-4">
          <Zap className="h-4 w-4 text-cobalt" />
          <h3 className="mt-2 text-sm font-bold">Home charger</h3>
          <p className="mt-1 text-xs text-muted">For most 7 kW setups, allow a dedicated MCB, RCCB and 16A/32A earthing circuit based on the vehicle manual.</p>
        </div>
        <div className="rounded-[14px] border border-border bg-surface p-4">
          <ShieldCheck className="h-4 w-4 text-cobalt" />
          <h3 className="mt-2 text-sm font-bold">Subsidy</h3>
          <p className="mt-1 text-xs text-muted">Compare central and state incentives in the purchase state. Exclusions and annual caps vary.</p>
        </div>
        <div className="rounded-[14px] border border-border bg-surface p-4">
          <Calculator className="h-4 w-4 text-cobalt" />
          <h3 className="mt-2 text-sm font-bold">Fleet charging</h3>
          <p className="mt-1 text-xs text-muted">Plan depot charging by daily kilometres, peak demand tariff, battery limits and vehicle arrival windows.</p>
        </div>
      </div>
    </div>
  );
}
