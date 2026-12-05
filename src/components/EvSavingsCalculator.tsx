"use client";

import React, { useState } from "react";
import { Zap } from "lucide-react";

export function EvSavingsCalculator() {
  const [dailyKm, setDailyKm] = useState(40);
  const [petrolPrice, setPetrolPrice] = useState(105);
  const [petrolMileage, setPetrolMileage] = useState(16);
  const [electricityRate, setElectricityRate] = useState(8);
  const [evKmPerKwh, setEvKmPerKwh] = useState(7);

  const monthlyKm = Math.max(0, dailyKm) * 30;
  const safePetrolMileage = Math.max(1, petrolMileage);
  const safeEvEfficiency = Math.max(0.5, evKmPerKwh);
  const petrolCost = Math.round((monthlyKm / safePetrolMileage) * petrolPrice);
  const evCost = Math.round((monthlyKm / safeEvEfficiency) * electricityRate);
  const monthlySavings = Math.max(0, petrolCost - evCost);
  const fiveYearSavings = monthlySavings * 60;

  return (
    <div className="rounded-[14px] border border-border bg-surface p-6 space-y-5">
      <div className="flex items-center gap-2">
        <Zap className="w-5 h-5 text-success" />
        <h2 className="font-display font-bold text-xl">EV vs Petrol Running-Cost Calculator</h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <div>
          <label className="font-semibold block mb-1">Daily Distance (km)</label>
          <input
            type="number"
            min={1}
            max={1000}
            value={dailyKm}
            onChange={(e) => setDailyKm(Math.max(0, Number(e.target.value)))}
            className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border"
          />
        </div>
        <div>
          <label className="font-semibold block mb-1">Petrol Price (₹/L)</label>
          <input
            type="number"
            value={petrolPrice}
            onChange={(e) => setPetrolPrice(Number(e.target.value))}
            className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border"
          />
        </div>
        <div>
          <label className="font-semibold block mb-1">Petrol Mileage (kmpl)</label>
          <input
            type="number"
            value={petrolMileage}
            onChange={(e) => setPetrolMileage(Math.max(1, Number(e.target.value)))}
            className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border"
          />
        </div>
        <div>
          <label className="font-semibold block mb-1">Electricity (₹/kWh)</label>
          <input
            type="number"
            value={electricityRate}
            onChange={(e) => setElectricityRate(Number(e.target.value))}
            className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border"
          />
        </div>
        <div>
          <label className="font-semibold block mb-1">EV Efficiency (km/kWh)</label>
          <input
            type="number"
            min={0.5}
            max={20}
            step={0.1}
            value={evKmPerKwh}
            onChange={(e) => setEvKmPerKwh(Math.max(0.5, Number(e.target.value)))}
            className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
        <div className="rounded-xl bg-surface-2 p-4">
          <div className="text-xs text-muted">Monthly Petrol Cost</div>
          <div className="font-display font-bold text-xl mt-1">₹{petrolCost.toLocaleString("en-IN")}</div>
        </div>
        <div className="rounded-xl bg-surface-2 p-4">
          <div className="text-xs text-muted">Monthly EV Charging Cost</div>
          <div className="font-display font-bold text-xl text-success mt-1">₹{evCost.toLocaleString("en-IN")}</div>
        </div>
        <div className="rounded-xl bg-success/10 border border-success/30 p-4">
          <div className="text-xs text-success font-bold">5-Year Estimated Savings</div>
          <div className="font-display font-extrabold text-xl text-success mt-1">
            ₹{(fiveYearSavings / 100000).toFixed(2)} Lakh
          </div>
        </div>
      </div>
    </div>
  );
}

