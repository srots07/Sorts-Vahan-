"use client";

import React, { useState } from "react";
import { Calculator } from "lucide-react";
import { calculateEmi } from "@/lib/emi";
import { formatINR } from "@/lib/utils";
import { useLocale } from "@/components/shell/LocaleContext";

export function EmiCalculatorWidget({
  vehiclePrice,
  modelName,
}: {
  vehiclePrice: number;
  modelName: string;
}) {
  const { locale, t } = useLocale();
  // The parent remounts this widget (keyed by variant id) when the price changes, so the
  // initial 20% down payment is enough; no effect-based state reset is needed.
  const [downPayment, setDownPayment] = useState(Math.round(vehiclePrice * 0.2));
  const [rate, setRate] = useState(9.2);
  const [tenure, setTenure] = useState(60);

  const maxDown = Math.max(0, Math.round(vehiclePrice * 0.8));
  const clampedDown = Math.min(Math.max(0, downPayment), maxDown);
  const res = calculateEmi(vehiclePrice, clampedDown, rate, tenure);

  return (
    <div id="emi" className="scroll-mt-36 rounded-[14px] border border-border bg-surface p-6 space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Calculator className="w-5 h-5 text-cobalt" />
          <h3 className="font-display font-bold text-xl">{modelName} {t("emiCalculator")}</h3>
        </div>
        <div className="text-right">
          <div className="text-xs text-muted">{t("estimatedMonthlyEmi")}</div>
          <div className="font-display font-extrabold text-2xl text-cobalt">
            {formatINR(res.monthlyEmi, false)}<span className="text-xs font-normal text-muted">/{locale === "hi" ? "माह" : "mo"}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
        <div>
          <label className="font-semibold flex justify-between mb-1.5">
            <span>{t("downPayment")}</span>
            <span className="text-cobalt font-bold">{formatINR(clampedDown)}</span>
          </label>
          <input
            type="range"
            min={0}
            max={maxDown}
            step={10000}
            value={clampedDown}
            onChange={(e) => setDownPayment(Number(e.target.value))}
            className="w-full accent-cobalt"
          />
        </div>

        <div>
          <label className="font-semibold flex justify-between mb-1.5">
            <span>{t("interestRatePa")}</span>
            <span className="text-cobalt font-bold">{rate}%</span>
          </label>
          <input
            type="range"
            min={6.5}
            max={16}
            step={0.1}
            value={rate}
            onChange={(e) => setRate(Number(e.target.value))}
            className="w-full accent-cobalt"
          />
        </div>

        <div>
          <label className="font-semibold flex justify-between mb-1.5">
            <span>{t("tenure")}</span>
            <span className="text-cobalt font-bold">{tenure} {t("months")}</span>
          </label>
          <input
            type="range"
            min={12}
            max={84}
            step={12}
            value={tenure}
            onChange={(e) => setTenure(Number(e.target.value))}
            className="w-full accent-cobalt"
          />
        </div>
      </div>

      {/* Principal vs Interest Bar */}
      <div className="space-y-2">
        <div className="h-3 rounded-full overflow-hidden flex bg-surface-2">
          <div className="bg-cobalt h-full transition-all" style={{ width: `${res.principalPct}%` }} />
          <div className="bg-coral h-full transition-all" style={{ width: `${res.interestPct}%` }} />
        </div>
        <div className="flex flex-wrap justify-between text-xs text-muted gap-2">
          <span>{t("principal")}: <strong className="text-foreground">{formatINR(res.principal, false)}</strong> ({res.principalPct}%)</span>
          <span>{t("totalInterest")}: <strong className="text-coral">{formatINR(res.totalInterest, false)}</strong> ({res.interestPct}%)</span>
          <span>{t("totalPayable")}: <strong className="text-foreground">{formatINR(res.totalPayable, false)}</strong></span>
        </div>
      </div>
    </div>
  );
}

