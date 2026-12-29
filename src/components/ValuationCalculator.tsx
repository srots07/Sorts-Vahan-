"use client";

import React, { useState, useMemo } from "react";
import { TrendingDown, Gauge, ShieldCheck, Calendar, CheckSquare, Square, AlertTriangle, Share2 } from "lucide-react";
import { formatINR } from "@/lib/utils";
import { useLocale } from "@/components/shell/LocaleContext";
import { EstimateFeedbackPulse } from "@/components/EstimateFeedbackPulse";

const CURRENT_YEAR = 2026;

const VEHICLE_TYPES = [
  { id: "CAR", label: "Car", labelHi: "कार", defaultPrice: 1000000, min: 250000, max: 8000000, step: 25000, annualDep: 0.11 },
  { id: "BIKE", label: "Bike / Scooter", labelHi: "बाइक / स्कूटर", defaultPrice: 120000, min: 40000, max: 2000000, step: 5000, annualDep: 0.13 },
  { id: "TRUCK", label: "Truck", labelHi: "ट्रक", defaultPrice: 2500000, min: 500000, max: 7500000, step: 50000, annualDep: 0.12 },
  { id: "AUTO", label: "Auto / 3W", labelHi: "ऑटो / 3W", defaultPrice: 300000, min: 100000, max: 600000, step: 10000, annualDep: 0.14 },
  { id: "BUS", label: "Bus", labelHi: "बस", defaultPrice: 3200000, min: 1200000, max: 10000000, step: 100000, annualDep: 0.12 },
] as const;

const CONDITIONS = [
  { id: "EXCELLENT", label: "Excellent", labelHi: "उत्कृष्ट", factor: 1.06 },
  { id: "GOOD", label: "Good", labelHi: "अच्छा", factor: 1.0 },
  { id: "FAIR", label: "Fair", labelHi: "सामान्य", factor: 0.9 },
] as const;

export function ValuationCalculator() {
  const { locale } = useLocale();
  const hi = locale === "hi";

  const [typeId, setTypeId] = useState<(typeof VEHICLE_TYPES)[number]["id"]>("CAR");
  const vt = VEHICLE_TYPES.find((v) => v.id === typeId) ?? VEHICLE_TYPES[0];

  const [originalPrice, setOriginalPrice] = useState<number>(vt.defaultPrice);
  const [year, setYear] = useState<number>(2022);
  const [kmDriven, setKmDriven] = useState<number>(35000);
  const [owners, setOwners] = useState<number>(1);
  const [condition, setCondition] = useState<(typeof CONDITIONS)[number]["id"]>("GOOD");
  const [askingPrice, setAskingPrice] = useState<string>("");
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

  const BUYER_CHECKS = [
    { id: "service", label: "Authorized Service Center (ASC) history & odometer match" },
    { id: "noc", label: "Hypothecation / active loan NOC & Form 35 verified" },
    { id: "challan", label: "Pending traffic challans & RC ownership status checked" },
    { id: "pdi", label: "Physical PDI: tyre wear, pedal rubber, chassis & engine number" },
  ];

  const handleTypeChange = (id: (typeof VEHICLE_TYPES)[number]["id"]) => {
    const next = VEHICLE_TYPES.find((v) => v.id === id) ?? VEHICLE_TYPES[0];
    setTypeId(id);
    setOriginalPrice(next.defaultPrice);
  };

  const result = useMemo(() => {
    const age = Math.max(0, CURRENT_YEAR - year);
    // First-year drop is slightly steeper, then steady annual depreciation with a 15% floor
    const ageFactor = age === 0 ? 0.92 : Math.max(0.15, Math.pow(1 - vt.annualDep, age));
    const expectedKm = Math.max(1, age) * 12000;
    const kmDiffRatio = (kmDriven - expectedKm) / expectedKm;
    const kmFactor = Math.min(1.06, Math.max(0.82, 1 - kmDiffRatio * 0.08));
    const ownerFactor = owners === 1 ? 1.0 : owners === 2 ? 0.94 : 0.87;
    const condFactor = CONDITIONS.find((c) => c.id === condition)?.factor ?? 1.0;

    const fair = Math.round((originalPrice * ageFactor * kmFactor * ownerFactor * condFactor) / 1000) * 1000;
    const low = Math.round((fair * 0.92) / 1000) * 1000;
    const high = Math.round((fair * 1.08) / 1000) * 1000;
    const dealerOffer = Math.round((fair * 0.88) / 1000) * 1000;
    const retainedPct = originalPrice > 0 ? Math.round((fair / originalPrice) * 100) : 0;

    return { fair, low, high, dealerOffer, retainedPct, age };
  }, [originalPrice, year, kmDriven, owners, condition, vt.annualDep]);

  return (
    <div className="space-y-8">
      {/* Zero-Spam Trust Banner */}
      <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 px-4 py-3 text-xs sm:text-sm text-emerald-700 dark:text-emerald-300 font-medium">
        {hi
          ? "बिना फोन नंबर, बिना लॉगिन और बिना डीलर स्पैम कॉल के तुरंत रीसेल वैल्यू जानें।"
          : "100% Instant & Unbiased — No phone number, no login, and zero dealer spam calls."}
      </div>

      <div className="flex flex-wrap gap-2">
        {VEHICLE_TYPES.map((v) => (
          <button
            key={v.id}
            type="button"
            onClick={() => handleTypeChange(v.id)}
            className={`rounded-full px-4 py-2 text-sm font-semibold border transition ${
              typeId === v.id
                ? "bg-cobalt text-white border-cobalt"
                : "bg-surface text-foreground border-border hover:border-cobalt"
            }`}
          >
            {hi ? v.labelHi : v.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-[14px] border border-border bg-surface p-6 space-y-5 text-sm">
          <div>
            <label className="font-semibold flex justify-between mb-2">
              <span>{hi ? "मूल खरीद कीमत" : "Original Purchase Price"}</span>
              <span className="text-cobalt font-bold">{formatINR(originalPrice)}</span>
            </label>
            <input
              type="range"
              min={vt.min}
              max={vt.max}
              step={vt.step}
              value={originalPrice}
              onChange={(e) => setOriginalPrice(Number(e.target.value))}
              className="w-full accent-cobalt"
            />
          </div>

          <div>
            <label className="font-semibold flex justify-between mb-2">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-muted" />
                {hi ? "निर्माण वर्ष" : "Manufacturing Year"}
              </span>
              <span className="text-cobalt font-bold">{year} ({result.age} {hi ? "साल पुराना" : "yrs old"})</span>
            </label>
            <input
              type="range"
              min={2010}
              max={CURRENT_YEAR}
              step={1}
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="w-full accent-cobalt"
            />
          </div>

          <div>
            <label className="font-semibold flex justify-between mb-2">
              <span className="inline-flex items-center gap-1.5">
                <Gauge className="w-4 h-4 text-muted" />
                {hi ? "कुल किलोमीटर" : "Kilometers Driven"}
              </span>
              <span className="text-cobalt font-bold">{kmDriven.toLocaleString("en-IN")} km</span>
            </label>
            <input
              type="range"
              min={1000}
              max={250000}
              step={2000}
              value={kmDriven}
              onChange={(e) => setKmDriven(Number(e.target.value))}
              className="w-full accent-cobalt"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="font-semibold block mb-2">{hi ? "मालिकाना हक" : "Ownership"}</label>
              <div className="grid grid-cols-3 gap-2">
                {[1, 2, 3].map((o) => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => setOwners(o)}
                    className={`rounded-lg py-2 text-xs font-semibold border transition ${
                      owners === o
                        ? "bg-cobalt text-white border-cobalt"
                        : "bg-surface-2 text-foreground border-border hover:border-cobalt"
                    }`}
                  >
                    {o === 1 ? "1st" : o === 2 ? "2nd" : "3rd+"}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="font-semibold block mb-2">{hi ? "वाहन की स्थिति" : "Condition"}</label>
              <div className="grid grid-cols-3 gap-2">
                {CONDITIONS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCondition(c.id)}
                    className={`rounded-lg py-2 text-xs font-semibold border transition ${
                      condition === c.id
                        ? "bg-cobalt text-white border-cobalt"
                        : "bg-surface-2 text-foreground border-border hover:border-cobalt"
                    }`}
                  >
                    {hi ? c.labelHi : c.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-[14px] border border-border bg-surface p-6 flex flex-col justify-between space-y-6">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-muted">
              {hi ? "अनुमानित रीसेल वैल्यू" : "Estimated Fair Market Value"}
            </div>
            <div className="font-display font-extrabold text-4xl text-cobalt mt-1">
              {formatINR(result.fair, false)}
            </div>
            <div className="text-xs text-muted mt-2">
              {hi ? "अनुमानित रेंज:" : "Expected range:"}{" "}
              <strong className="text-foreground">{formatINR(result.low, false)}</strong> –{" "}
              <strong className="text-foreground">{formatINR(result.high, false)}</strong>
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-border text-sm">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-lg bg-surface-2 p-3">
                <div className="text-[11px] uppercase tracking-wider text-muted font-semibold">
                  {hi ? "सीधा मालिक (P2P)" : "Direct Owner (P2P)"}
                </div>
                <div className="font-display font-bold text-base text-foreground mt-0.5">
                  {formatINR(result.fair, false)}
                </div>
              </div>
              <div className="rounded-lg bg-surface-2 p-3">
                <div className="text-[11px] uppercase tracking-wider text-muted font-semibold">
                  {hi ? "डीलर / प्लेटफॉर्म ऑफर" : "Typical Dealer Offer"}
                </div>
                <div className="font-display font-bold text-base text-muted mt-0.5">
                  ~{formatINR(result.dealerOffer, false)}
                </div>
              </div>
            </div>

            <div className="flex justify-between">
              <span className="text-muted inline-flex items-center gap-1.5">
                <TrendingDown className="w-4 h-4" />
                {hi ? "मूल्य अवमूल्यन" : "Value Retained"}
              </span>
              <span className="font-bold">{result.retainedPct}%</span>
            </div>
            <div className="flex items-start gap-2 rounded-lg bg-surface-2 p-3 text-xs text-muted">
              <ShieldCheck className="w-4 h-4 text-cobalt shrink-0 mt-0.5" />
              <span>
                {hi
                  ? "यह एक सांकेतिक बाजार अनुमान है। अंतिम कीमत सर्विस रिकॉर्ड, टायर/बैटरी स्थिति और स्थानीय मांग पर निर्भर करती है।"
                  : "This is an indicative market estimate. Final resale price depends on service history, tyre/battery condition, and local city demand."}
              </span>
            </div>

            {/* Optional Seller Asking Price Deal Check */}
            <div className="pt-2 space-y-2">
              <label className="text-xs font-semibold block">
                {hi ? "विक्रेता की मांगी गई कीमत जांचें (वैकल्पिक)" : "Compare Seller's Asking Price (Optional)"}
              </label>
              <input
                type="number"
                inputMode="numeric"
                placeholder={hi ? "जैसे 650000" : "e.g. 650000"}
                value={askingPrice}
                onChange={(e) => setAskingPrice(e.target.value)}
                className="w-full rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm focus:outline-none focus:border-cobalt"
              />
              {Number(askingPrice) > 0 && (() => {
                const ask = Number(askingPrice);
                const diff = ask - result.fair;
                const isGood = ask <= result.low;
                const isOverpriced = ask > result.high;
                return (
                  <div
                    className={`rounded-lg p-2.5 text-xs font-semibold flex items-center gap-2 ${
                      isGood
                        ? "bg-emerald-500/10 text-emerald-600"
                        : isOverpriced
                          ? "bg-rose-500/10 text-rose-600"
                          : "bg-amber-500/10 text-amber-600"
                    }`}
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>
                      {isGood
                        ? `Good Deal — ${formatINR(Math.abs(diff), false)} below fair market value`
                        : isOverpriced
                          ? `Overpriced — ${formatINR(diff, false)} above fair market range`
                          : "Fair Price — within expected market range"}
                    </span>
                  </div>
                );
              })()}
            </div>

            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `Sorts Vahan Used ${vt.label} Valuation (${year}, ${kmDriven.toLocaleString("en-IN")} km):\n• Direct Owner (P2P): ${formatINR(result.fair, false)}\n• Typical Dealer Offer: ~${formatINR(result.dealerOffer, false)}\n• Expected Range: ${formatINR(result.low, false)} – ${formatINR(result.high, false)}${Number(askingPrice) > 0 ? `\n• Seller Asking: ${formatINR(Number(askingPrice), false)}` : ""}\nCheck yours (no login/spam): https://sortsvahan.in/valuation`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#25D366] hover:bg-[#1ebe5d] text-white text-sm font-semibold py-2.5 transition"
            >
              <Share2 className="w-4 h-4" />
              {hi ? "WhatsApp पर शेयर करें" : "Share Valuation on WhatsApp"}
            </a>
            <EstimateFeedbackPulse tool="valuation" />
          </div>
        </div>
      </div>

      {/* Interactive Buyer Verification & RC Checklist */}
      <div className="rounded-[14px] border border-border bg-surface p-6 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="font-display font-bold text-lg">
            {hi ? "खरीदने से पहले RC व वाहन जांच सूची" : "Pre-Purchase & RC Verification Checklist"}
          </h3>
          <span className="text-xs font-semibold text-muted">
            {Object.values(checkedItems).filter(Boolean).length} / {BUYER_CHECKS.length} completed
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
          {BUYER_CHECKS.map((item) => {
            const checked = !!checkedItems[item.id];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setCheckedItems((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
                className={`flex items-start gap-2.5 rounded-lg border p-3 text-left transition ${
                  checked ? "border-emerald-500/40 bg-emerald-500/5" : "border-border bg-surface-2 hover:border-cobalt"
                }`}
              >
                {checked ? (
                  <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <Square className="w-4 h-4 text-muted shrink-0 mt-0.5" />
                )}
                <span className={checked ? "line-through text-muted" : "text-foreground"}>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
