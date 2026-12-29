"use client";

import React, { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Calculator, IndianRupee, Percent, Calendar, Building2, Share2 } from "lucide-react";
import { calculateEmi } from "@/lib/emi";
import { formatINR } from "@/lib/utils";
import { useLocale } from "@/components/shell/LocaleContext";
import { EstimateFeedbackPulse } from "@/components/EstimateFeedbackPulse";

const VEHICLE_PRESETS = [
  { id: "CAR", label: "Car", labelHi: "कार", defaultPrice: 1200000, min: 300000, max: 10000000, step: 25000, defaultRate: 9.2 },
  { id: "BIKE", label: "Bike / Scooter", labelHi: "बाइक / स्कूटर", defaultPrice: 150000, min: 50000, max: 2500000, step: 5000, defaultRate: 10.5 },
  { id: "TRUCK", label: "Truck", labelHi: "ट्रक", defaultPrice: 2800000, min: 600000, max: 8000000, step: 50000, defaultRate: 10.8 },
  { id: "AUTO", label: "Auto / 3W", labelHi: "ऑटो / 3W", defaultPrice: 320000, min: 120000, max: 600000, step: 10000, defaultRate: 11.5 },
  { id: "BUS", label: "Bus", labelHi: "बस", defaultPrice: 3500000, min: 1500000, max: 12000000, step: 100000, defaultRate: 10.5 },
] as const;

const LENDERS = [
  { name: "SBI Auto Loan", rateOffset: -0.35, note: "Lowest processing fee" },
  { name: "HDFC Bank", rateOffset: 0.0, note: "Fastest digital approval" },
  { name: "ICICI Bank", rateOffset: 0.15, note: "Up to 90% on-road funding" },
  { name: "Axis Bank", rateOffset: 0.25, note: "Flexible tenure options" },
  { name: "NBFC / Dealer Finance", rateOffset: 1.25, note: "Minimal documentation" },
];

export function StandaloneEmiCalculator() {
  const { locale } = useLocale();
  const hi = locale === "hi";
  const searchParams = useSearchParams();

  const qpType = searchParams.get("type")?.toUpperCase();
  const qpPrice = Number(searchParams.get("price"));
  const initialPreset = VEHICLE_PRESETS.find((p) => p.id === qpType) ?? VEHICLE_PRESETS[0];
  const initialPrice = Number.isFinite(qpPrice) && qpPrice > 0 ? qpPrice : initialPreset.defaultPrice;

  const [presetId, setPresetId] = useState<(typeof VEHICLE_PRESETS)[number]["id"]>(initialPreset.id);
  const preset = VEHICLE_PRESETS.find((p) => p.id === presetId) ?? VEHICLE_PRESETS[0];

  const [price, setPrice] = useState<number>(initialPrice);
  const [downPayment, setDownPayment] = useState<number>(Math.round(initialPrice * 0.2));
  const [rate, setRate] = useState<number>(initialPreset.defaultRate);
  const [tenure, setTenure] = useState<number>(60);

  const handlePresetChange = (id: (typeof VEHICLE_PRESETS)[number]["id"]) => {
    const next = VEHICLE_PRESETS.find((p) => p.id === id) ?? VEHICLE_PRESETS[0];
    setPresetId(id);
    setPrice(next.defaultPrice);
    setDownPayment(Math.round(next.defaultPrice * 0.2));
    setRate(next.defaultRate);
  };

  const maxDown = Math.max(0, Math.round(price * 0.8));
  const clampedDown = Math.min(Math.max(0, downPayment), maxDown);
  const res = calculateEmi(price, clampedDown, rate, tenure);

  return (
    <div className="space-y-8">
      {/* Zero-Spam Trust Banner */}
      <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 px-4 py-3 text-xs sm:text-sm text-emerald-700 dark:text-emerald-300 font-medium">
        {hi
          ? "बिना फोन नंबर, बिना लॉगिन और बिना डीलर स्पैम कॉल के तुरंत सटीक EMI जानें।"
          : "100% Instant & Unbiased — No phone number, no login, and zero dealer spam calls."}
      </div>

      {/* Vehicle type selector */}
      <div className="flex flex-wrap gap-2">
        {VEHICLE_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => handlePresetChange(p.id)}
            className={`rounded-full px-4 py-2 text-sm font-semibold border transition ${
              presetId === p.id
                ? "bg-cobalt text-white border-cobalt"
                : "bg-surface text-foreground border-border hover:border-cobalt"
            }`}
          >
            {hi ? p.labelHi : p.label}
          </button>
        ))}
      </div>

      {/* Main calculator card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-[14px] border border-border bg-surface p-6 space-y-6">
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-cobalt" />
            <h2 className="font-display font-bold text-xl">
              {hi ? "लोन विवरण" : "Loan Parameters"}
            </h2>
          </div>

          <div className="space-y-5 text-sm">
            {/* Vehicle Price */}
            <div>
              <label className="font-semibold flex justify-between mb-2">
                <span className="inline-flex items-center gap-1.5">
                  <IndianRupee className="w-4 h-4 text-muted" />
                  {hi ? "वाहन की कीमत (ऑन-रोड)" : "Vehicle On-Road Price"}
                </span>
                <span className="text-cobalt font-bold">{formatINR(price)}</span>
              </label>
              <input
                type="range"
                min={preset.min}
                max={preset.max}
                step={preset.step}
                value={price}
                onChange={(e) => {
                  const nextPrice = Number(e.target.value);
                  setPrice(nextPrice);
                  if (downPayment > nextPrice * 0.8) {
                    setDownPayment(Math.round(nextPrice * 0.2));
                  }
                }}
                className="w-full accent-cobalt"
              />
              <div className="flex justify-between text-xs text-muted mt-1">
                <span>{formatINR(preset.min)}</span>
                <span>{formatINR(preset.max)}</span>
              </div>
            </div>

            {/* Down Payment */}
            <div>
              <label className="font-semibold flex justify-between mb-2">
                <span>{hi ? "डाउन पेमेंट" : "Down Payment"} ({price > 0 ? Math.round((clampedDown / price) * 100) : 0}%)</span>
                <span className="text-cobalt font-bold">{formatINR(clampedDown)}</span>
              </label>
              <input
                type="range"
                min={0}
                max={maxDown}
                step={preset.step}
                value={clampedDown}
                onChange={(e) => setDownPayment(Number(e.target.value))}
                className="w-full accent-cobalt"
              />
              <div className="flex justify-between text-xs text-muted mt-1">
                <span>₹0</span>
                <span>{formatINR(maxDown)} (80%)</span>
              </div>
            </div>

            {/* Interest Rate */}
            <div>
              <label className="font-semibold flex justify-between mb-2">
                <span className="inline-flex items-center gap-1.5">
                  <Percent className="w-4 h-4 text-muted" />
                  {hi ? "ब्याज दर (वार्षिक)" : "Interest Rate (p.a.)"}
                </span>
                <span className="text-cobalt font-bold">{rate.toFixed(2)}%</span>
              </label>
              <input
                type="range"
                min={7.0}
                max={18.0}
                step={0.1}
                value={rate}
                onChange={(e) => setRate(Number(e.target.value))}
                className="w-full accent-cobalt"
              />
              <div className="flex justify-between text-xs text-muted mt-1">
                <span>7.0%</span>
                <span>18.0%</span>
              </div>
            </div>

            {/* Tenure */}
            <div>
              <label className="font-semibold flex justify-between mb-2">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-muted" />
                  {hi ? "लोन अवधि" : "Loan Tenure"}
                </span>
                <span className="text-cobalt font-bold">{tenure} {hi ? "माह" : "months"}</span>
              </label>
              <div className="grid grid-cols-6 gap-2">
                {[12, 24, 36, 48, 60, 84].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setTenure(m)}
                    className={`rounded-lg py-2 text-xs font-semibold border transition ${
                      tenure === m
                        ? "bg-cobalt text-white border-cobalt"
                        : "bg-surface-2 text-foreground border-border hover:border-cobalt"
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Results summary */}
        <div className="lg:col-span-5 rounded-[14px] border border-border bg-surface p-6 flex flex-col justify-between space-y-6">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-muted">
              {hi ? "अनुमानित मासिक EMI" : "Estimated Monthly EMI"}
            </div>
            <div className="font-display font-extrabold text-4xl text-cobalt mt-1">
              {formatINR(res.monthlyEmi, false)}
              <span className="text-sm font-normal text-muted">/{hi ? "माह" : "mo"}</span>
            </div>
          </div>

          {/* Visual breakdown bar */}
          <div className="space-y-2">
            <div className="h-3 w-full rounded-full bg-surface-2 overflow-hidden flex">
              <div
                className="bg-cobalt h-full transition-all"
                style={{ width: `${res.principalPct}%` }}
                title={`Principal: ${res.principalPct}%`}
              />
              <div
                className="bg-amber-500 h-full transition-all"
                style={{ width: `${res.interestPct}%` }}
                title={`Interest: ${res.interestPct}%`}
              />
            </div>
            <div className="flex justify-between text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-cobalt" />
                {hi ? "मूलधन" : "Principal"} ({res.principalPct}%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                {hi ? "ब्याज" : "Interest"} ({res.interestPct}%)
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 pt-2 border-t border-border text-sm">
            <div className="flex justify-between">
              <span className="text-muted">{hi ? "लोन राशि (मूलधन)" : "Loan Amount (Principal)"}</span>
              <span className="font-bold">{formatINR(res.principal, false)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">{hi ? "कुल ब्याज" : "Total Interest Payable"}</span>
              <span className="font-bold text-amber-600">{formatINR(res.totalInterest, false)}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-border text-base">
              <span className="font-semibold">{hi ? "कुल देय राशि" : "Total Amount Payable"}</span>
              <span className="font-display font-extrabold">{formatINR(res.totalPayable, false)}</span>
            </div>
          </div>

          {/* All-Inclusive Transparency Breakdown */}
          <div className="rounded-lg bg-surface-2 p-3.5 text-xs space-y-1.5">
            <div className="font-semibold text-foreground">
              {hi ? "कोई छिपा शुल्क नहीं (अनुमानित)" : "Zero-Surprise Cost Breakdown (Indicative)"}
            </div>
            <div className="flex justify-between text-muted">
              <span>{hi ? "वाहन कीमत" : "Vehicle Price"}</span>
              <span>{formatINR(price, false)}</span>
            </div>
            <div className="flex justify-between text-muted">
              <span>{hi ? "अनुमानित प्रोसेसिंग फीस (0.5%)" : "Est. Loan Processing (~0.5%)"}</span>
              <span>{formatINR(Math.round(res.principal * 0.005), false)}</span>
            </div>
            {price > 1000000 && (
              <div className="flex justify-between text-muted">
                <span>{hi ? "TCS (₹10L से ऊपर 1%)" : "TCS (1% above ₹10L)"}</span>
                <span>{formatINR(Math.round(price * 0.01), false)}</span>
              </div>
            )}
            <div className="flex justify-between font-semibold text-foreground pt-1 border-t border-border">
              <span>{hi ? "कुल स्वामित्व लागत (अनुमानित)" : "All-In Outflow (incl. Down Payment & Interest)"}</span>
              <span>{formatINR(clampedDown + res.totalPayable + Math.round(res.principal * 0.005), false)}</span>
            </div>
          </div>

          <a
            href={`https://wa.me/?text=${encodeURIComponent(
              `Sorts Vahan EMI Estimate (${preset.label}):\n• Vehicle Price: ${formatINR(price, false)}\n• Down Payment: ${formatINR(clampedDown, false)}\n• Monthly EMI: ${formatINR(res.monthlyEmi, false)}/mo (${tenure}m @ ${rate.toFixed(1)}%)\n• Total Interest: ${formatINR(res.totalInterest, false)}\nCheck yours: https://sortsvahan.in/emi-calculator`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#25D366] hover:bg-[#1ebe5d] text-white text-sm font-semibold py-2.5 transition"
          >
            <Share2 className="w-4 h-4" />
            {hi ? "WhatsApp पर शेयर करें" : "Share EMI Summary on WhatsApp"}
          </a>
          <EstimateFeedbackPulse tool="emi" />
        </div>
      </div>

      {/* Indicative Bank / Lender Comparison */}
      <div className="rounded-[14px] border border-border bg-surface p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Building2 className="w-5 h-5 text-cobalt" />
          <h3 className="font-display font-bold text-lg">
            {hi ? "बैंक व फाइनेंस तुलना (अनुमानित)" : "Indicative Bank & Lender Comparison"}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase text-muted border-b border-border">
              <tr>
                <th className="py-2.5 pr-4">{hi ? "बैंक / फाइनेंसर" : "Lender"}</th>
                <th className="py-2.5 px-4">{hi ? "अनुमानित ब्याज दर" : "Indicative Rate"}</th>
                <th className="py-2.5 px-4">{hi ? "मासिक EMI" : "Monthly EMI"}</th>
                <th className="py-2.5 pl-4">{hi ? "विशेषता" : "Highlight"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {LENDERS.map((lender) => {
                const lenderRate = Math.max(7.0, Number((rate + lender.rateOffset).toFixed(2)));
                const lenderEmi = calculateEmi(price, clampedDown, lenderRate, tenure);
                return (
                  <tr key={lender.name}>
                    <td className="py-3 pr-4 font-semibold">{lender.name}</td>
                    <td className="py-3 px-4">{lenderRate}% p.a.</td>
                    <td className="py-3 px-4 font-bold text-cobalt">{formatINR(lenderEmi.monthlyEmi, false)}/mo</td>
                    <td className="py-3 pl-4 text-xs text-muted">{lender.note}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
