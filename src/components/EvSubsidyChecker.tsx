"use client";

import React, { useMemo, useState } from "react";
import { BadgeCheck, Landmark, Zap } from "lucide-react";
import { STATES } from "@/modules/pricing/location-data";
import { useCityPicker } from "@/components/shell/CityPicker";
import { useLocale } from "@/components/shell/LocaleContext";
import { formatINR } from "@/lib/utils";

type EvVehicleType = "CAR" | "BIKE" | "AUTO" | "TRUCK" | "BUS" | "BUS";

/**
 * State EV road-tax waiver highlights (indicative policy status by state code).
 * Actual final tax is always computed by the pricing engine in PriceBreakdown.
 */
const FULL_EXEMPT_STATES = new Set(["MH", "DL", "UP", "TG", "KA", "TN", "KL", "AP", "RJ", "WB", "UK", "GJ", "PB", "BR", "JH", "OD", "CG", "CH", "MP", "HR"]);

function estimatePmEDrive(type: EvVehicleType, kwh: number, exShowroom: number): { amount: number; noteEn: string; noteHi: string } {
  if (type === "BIKE") {
    if (exShowroom > 200000) {
      return {
        amount: 0,
        noteEn: "PM E-DRIVE 2W incentive applies to eligible e-2Ws up to ₹1.5–2L factory/ex-showroom cap.",
        noteHi: "PM E-DRIVE 2W सब्सिडी केवल पात्र इलेक्ट्रिक टू-व्हीलर (सीमित कीमत) पर लागू होती है।",
      };
    }
    const amt = Math.min(10000, Math.round(kwh * 5000));
    return {
      amount: amt,
      noteEn: "Up to ₹5,000/kWh (capped at ₹10,000) under PM E-DRIVE for eligible e-2W.",
      noteHi: "पात्र ई-टू-व्हीलर पर PM E-DRIVE के तहत ₹5,000/kWh (अधिकतम ₹10,000) तक प्रोत्साहन।",
    };
  }
  if (type === "AUTO") {
    const amt = Math.min(25000, Math.round(kwh * 5000));
    return {
      amount: amt,
      noteEn: "Up to ₹5,000/kWh (capped at ₹25,000 for L5 e-3W) under PM E-DRIVE.",
      noteHi: "पात्र ई-3-व्हीलर पर PM E-DRIVE के तहत ₹5,000/kWh (अधिकतम ₹25,000) तक प्रोत्साहन।",
    };
  }
  if (type === "TRUCK") {
    return {
      amount: 0,
      noteEn: "PM E-DRIVE e-Truck incentives apply to eligible N2/N3 commercial fleets with scrapping certificate.",
      noteHi: "PM E-DRIVE ई-ट्रक प्रोत्साहन स्क्रैपिंग सर्टिफिकेट वाले पात्र कमर्शियल ट्रकों पर लागू होता है।",
    };
  }
  return {
    amount: 0,
    noteEn: "Private electric cars have no direct central PM E-DRIVE cash subsidy; savings come from 5% GST & state road-tax waivers.",
    noteHi: "प्राइवेट ई-कारों पर केंद्रीय नकद सब्सिडी नहीं है; मुख्य बचत 5% GST और राज्य रोड-टैक्स छूट से होती है।",
  };
}

export function EvSubsidyChecker({
  defaultType = "BIKE",
  defaultPrice,
  defaultKwh,
  modelName,
}: {
  defaultType?: EvVehicleType;
  defaultPrice?: number;
  defaultKwh?: number;
  modelName?: string;
}) {
  const { registration } = useCityPicker();
  const { locale } = useLocale();
  const hi = locale === "hi";

  const [vehicleType, setVehicleType] = useState<EvVehicleType>(defaultType);
  const [stateCode, setStateCode] = useState<string>(registration.stateCode || "MH");
  const [exShowroom, setExShowroom] = useState<number>(
    defaultPrice ?? (defaultType === "CAR" ? 1400000 : defaultType === "BUS" ? 9000000 : defaultType === "TRUCK" ? 1200000 : defaultType === "AUTO" ? 320000 : 125000)
  );
  const [batteryKwh, setBatteryKwh] = useState<number>(
    defaultKwh ?? (defaultType === "CAR" ? 40 : defaultType === "BUS" ? 250 : defaultType === "TRUCK" ? 35 : defaultType === "AUTO" ? 10 : 3.2)
  );

  const calc = useMemo(() => {
    const central = estimatePmEDrive(vehicleType, batteryKwh, exShowroom);
    const fullWaiver = FULL_EXEMPT_STATES.has(stateCode);
    const usualTaxRate = vehicleType === "CAR" ? 0.10 : vehicleType === "BIKE" ? 0.08 : 0.05;
    const stateTaxSaving = fullWaiver ? Math.round(exShowroom * usualTaxRate) : 0;
    const netEffectiveEx = Math.max(0, exShowroom - central.amount);
    const totalBenefit = central.amount + stateTaxSaving;
    const stateName = STATES.find((s) => s.code === stateCode)?.name ?? stateCode;

    return {
      central,
      fullWaiver,
      stateTaxSaving,
      netEffectiveEx,
      totalBenefit,
      stateName,
    };
  }, [vehicleType, batteryKwh, exShowroom, stateCode]);

  return (
    <section className="rounded-[14px] border border-border bg-surface p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 text-emerald-500 px-2.5 py-0.5 text-xs font-bold uppercase">
            <Landmark className="w-3 h-3" /> {hi ? "केंद्र + राज्य EV सब्सिडी चेकर" : "Central + State EV Subsidy Checker"}
          </span>
          <h2 className="font-display font-bold text-xl mt-1">
            {modelName
              ? hi
                ? `${modelName} — PM E-DRIVE और राज्य टैक्स छूट`
                : `${modelName} — PM E-DRIVE & State EV Waiver`
              : hi
                ? "PM E-DRIVE और राज्य EV रोड-टैक्स छूट"
                : "PM E-DRIVE & State EV Road-Tax Waiver"}
          </h2>
          <p className="text-xs text-muted">
            {hi
              ? "अपने राज्य के अनुसार केंद्रीय सब्सिडी और रोड-टैक्स बचत की जांच करें।"
              : "Check estimated central PM E-DRIVE incentive and state-level EV road-tax exemption."}
          </p>
        </div>

        <div className="text-right">
          <div className="text-xs uppercase font-bold text-muted">{hi ? "अनुमानित कुल लाभ" : "Est. Total EV Benefit"}</div>
          <div className="font-display font-extrabold text-2xl text-success tabular-nums">
            {formatINR(calc.totalBenefit, false)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <div>
          <label className="font-semibold block mb-1">{hi ? "वाहन प्रकार" : "Vehicle Type"}</label>
          <select
            value={vehicleType}
            onChange={(e) => setVehicleType(e.target.value as EvVehicleType)}
            className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border"
          >
            <option value="BIKE">{hi ? "ई-बाइक / ई-स्कूटर" : "Electric 2-Wheeler"}</option>
            <option value="AUTO">{hi ? "ई-ऑटो / 3-व्हीलर" : "Electric 3-Wheeler"}</option>
            <option value="CAR">{hi ? "इलेक्ट्रिक कार" : "Electric Car"}</option>
            <option value="TRUCK">{hi ? "इलेक्ट्रिक ट्रक" : "Electric Truck"}</option>
          </select>
        </div>

        <div>
          <label className="font-semibold block mb-1">{hi ? "राज्य" : "State"}</label>
          <select
            value={stateCode}
            onChange={(e) => setStateCode(e.target.value)}
            className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border"
          >
            {STATES.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="font-semibold block mb-1">{hi ? "एक्स-शोरूम कीमत (₹)" : "Ex-Showroom Price (₹)"}</label>
          <input
            type="number"
            min={30000}
            step={5000}
            value={exShowroom}
            onChange={(e) => setExShowroom(Math.max(0, Number(e.target.value)))}
            className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border"
          />
        </div>

        <div>
          <label className="font-semibold block mb-1">{hi ? "बैटरी क्षमता (kWh)" : "Battery Capacity (kWh)"}</label>
          <input
            type="number"
            min={1}
            max={200}
            step={0.5}
            value={batteryKwh}
            onChange={(e) => setBatteryKwh(Math.max(0, Number(e.target.value)))}
            className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <div className="rounded-[14px] bg-surface-2 p-4 space-y-1">
          <div className="text-muted font-semibold flex items-center gap-1">
            <Zap className="w-3.5 h-3.5 text-emerald-500" /> {hi ? "केंद्रीय PM E-DRIVE" : "Central PM E-DRIVE"}
          </div>
          <div className="font-display font-bold text-xl tabular-nums">{formatINR(calc.central.amount, false)}</div>
          <p className="text-xs text-muted leading-snug">{hi ? calc.central.noteHi : calc.central.noteEn}</p>
        </div>

        <div className="rounded-[14px] bg-surface-2 p-4 space-y-1">
          <div className="text-muted font-semibold flex items-center gap-1">
            <BadgeCheck className="w-3.5 h-3.5 text-cobalt" /> {calc.stateName} {hi ? "रोड-टैक्स छूट" : "Road-Tax Waiver"}
          </div>
          <div className="font-display font-bold text-xl tabular-nums">
            {calc.fullWaiver ? `~${formatINR(calc.stateTaxSaving, false)}` : hi ? "नियमित टैक्स" : "Standard Tax"}
          </div>
          <p className="text-xs text-muted leading-snug">
            {calc.fullWaiver
              ? hi
                ? `${calc.stateName} में EV पर रोड-टैक्स छूट लागू है।`
                : `${calc.stateName} offers EV road-tax exemption/concession.`
              : hi
                ? `${calc.stateName} में राज्य-स्तरीय EV छूट की पुष्टि करें।`
                : `Check state transport rules for ${calc.stateName}.`}
          </p>
        </div>

        <div className="rounded-[14px] bg-success/10 border border-success/30 p-4 space-y-1">
          <div className="text-success font-bold">{hi ? "अनुमानित प्रभावी कीमत" : "Net Effective Ex-Showroom"}</div>
          <div className="font-display font-extrabold text-xl text-success tabular-nums">{formatINR(calc.netEffectiveEx, false)}</div>
          <p className="text-xs text-muted leading-snug">
            {hi
              ? "बीमा और रजिस्ट्रेशन शुल्क शहर के अनुसार अलग से जुड़ेंगे।"
              : "Insurance & registration charges apply as per your city RTO."}
          </p>
        </div>
      </div>
    </section>
  );
}
