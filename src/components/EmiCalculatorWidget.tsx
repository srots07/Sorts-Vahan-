"use client";

import React, { useState } from "react";
import { Calculator } from "lucide-react";
import { calculateEmi } from "@/lib/emi";
import { formatINR } from "@/lib/utils";

export function EmiCalculatorWidget({
  vehiclePrice,
  modelName,
}: {
  vehiclePrice: number;
  modelName: string;
}) {
  const [downPayment, setDownPayment] = useState(Math.round(vehiclePrice * 0.2));
  const [rate, setRate] = useState(9.2);
  const [tenure, setTenure] = useState(60);

  const res = calculateEmi(vehiclePrice, downPayment, rate, tenure);

  return (
    <div id="emi" className="scroll-mt-36 rounded-[14px] border border-border bg-surface p-6 space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Calculator className="w-5 h-5 text-cobalt" />
          <h3 className="font-display font-bold text-xl">{modelName} EMI Calculator</h3>
        </div>
        <div className="text-right">
          <div className="text-xs text-muted">Estimated Monthly EMI</div>
          <div className="font-display font-extrabold text-2xl text-cobalt">
            {formatINR(res.monthlyEmi, false)}<span className="text-xs font-normal text-muted">/mo</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
        <div>
          <label className="font-semibold flex justify-between mb-1.5">
            <span>Down Payment</span>
            <span className="text-cobalt font-bold">{formatINR(downPayment)}</span>
          </label>
          <input
            type="range"
            min={0}
            max={Math.round(vehiclePrice * 0.8)}
            step={10000}
            value={downPayment}
            onChange={(e) => setDownPayment(Number(e.target.value))}
            className="w-full accent-cobalt"
          />
        </div>

        <div>
          <label className="font-semibold flex justify-between mb-1.5">
            <span>Interest Rate (p.a.)</span>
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
            <span>Tenure</span>
            <span className="text-cobalt font-bold">{tenure} months</span>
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
          <span>Principal: <strong className="text-foreground">{formatINR(res.principal, false)}</strong> ({res.principalPct}%)</span>
          <span>Total Interest: <strong className="text-coral">{formatINR(res.totalInterest, false)}</strong> ({res.interestPct}%)</span>
          <span>Total Payable: <strong className="text-foreground">{formatINR(res.totalPayable, false)}</strong></span>
        </div>
      </div>
    </div>
  );
}

