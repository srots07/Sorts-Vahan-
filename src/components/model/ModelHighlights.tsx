"use client";

import React from "react";
import { Compass, Gauge, Layers, PackageCheck, ShieldCheck, Zap } from "lucide-react";
import { BodySilhouette } from "@/components/BodySilhouette";
import { getBodyVisualMeta } from "@/lib/visual-filters";
import { useLocale } from "@/components/shell/LocaleContext";
import { translateBody } from "@/lib/i18n";

function num(v: unknown): number | null {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function commercialApplications(bodyType: string, fuel: string): string[] {
  const b = bodyType.toLowerCase();
  const f = fuel.toLowerCase();
  if (b.includes("tipper")) return ["Sand & Aggregate", "Construction & Mining", "Infra Earthwork"];
  if (b.includes("trailer")) return ["Long-Haul Containers", "Steel & Cement", "Port Logistics"];
  if (b.includes("pickup")) return ["Agri & Mandi Produce", "Regional FMCG", "Dairy & Cold-Chain"];
  if (b.includes("mini truck") || b.includes("scv") || b.includes("goods")) {
    return f.includes("electric")
      ? ["E-Commerce Last Mile", "Zero-Emission Urban Cargo", "Grocery & Water"]
      : ["City Parcel & Courier", "Beverages & Gas Cylinders", "Hardware & Retail"];
  }
  if (b.includes("auto") || b.includes("rickshaw")) {
    return f.includes("electric")
      ? ["Zero-Fuel City Rides", "Metro Feeder Routes", "School & Campus Shuttle"]
      : ["Daily City Passenger", "CNG Permit Fleet", "Shared Auto Routes"];
  }
  return ["Inter-City Freight", "Container & Market Load", "Fleet Logistics"];
}

export function ModelHighlights({
  type,
  bodyType,
  fuel,
  specs,
}: {
  type: "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS";
  bodyType: string;
  fuel: string;
  specs: Record<string, string | number | boolean>;
}) {
  const { locale, t } = useLocale();
  const visual = getBodyVisualMeta(bodyType, locale, type);
  const isCommercial = type === "TRUCK" || type === "AUTO" || type === "BUS";
  const isEv = fuel.toLowerCase().includes("electric");

  const gvw = num(specs.gvwKg);
  const payload = num(specs.payloadKg);
  const deck = num(specs.deckLengthFt);
  const range = num(specs.rangeKm);
  const mileage = num(specs.mileageArai ?? specs.mileage ?? specs.mileageKmpl);
  const battery = num(specs.batteryKwh);
  const cc = num(specs.engineCc);
  const kw = num(specs.motorKw);
  const seating = num(specs.seating);
  const clearance = num(specs.groundClearanceMm);
  const boot = num(specs.bootSpaceL);
  const weight = num(specs.kerbWeightKg);

  const cards: Array<{ label: string; value: string; note: string; Icon: React.ComponentType<{ className?: string }> }> = [];

  if (isCommercial) {
    if (gvw) cards.push({ label: "Gross Weight (GVW)", value: gvw >= 1000 ? `${(gvw / 1000).toFixed(1)} T (${gvw} kg)` : `${gvw} kg`, note: "Total loaded legal weight", Icon: Layers });
    if (payload) cards.push({ label: "Payload Capacity", value: payload >= 1000 ? `${(payload / 1000).toFixed(1)} T (${payload} kg)` : `${payload} kg`, note: "Safe cargo load you can carry", Icon: PackageCheck });
    if (deck) cards.push({ label: "Load Body Deck", value: `${deck} ft`, note: "Cargo bed length", Icon: Compass });
  } else {
    if (isEv && range) cards.push({ label: "Claimed Range", value: `${range} km`, note: `Real-world ~${Math.round(range * 0.8)} km`, Icon: Zap });
    else if (mileage) cards.push({ label: "Fuel Efficiency", value: `${mileage} kmpl`, note: `Real-world ~${Math.round(mileage * 0.82)} kmpl`, Icon: Gauge });
    if (battery) cards.push({ label: "Battery Pack", value: `${battery} kWh`, note: kw ? `${kw} kW motor` : "EV powertrain", Icon: Zap });
    else if (cc) cards.push({ label: "Engine Size", value: `${cc} cc`, note: fuel || "Internal combustion", Icon: Gauge });
    if (type === "CAR" && clearance) cards.push({ label: "Ground Clearance", value: `${clearance} mm`, note: clearance >= 180 ? "Handles rough roads well" : "City & highway tuned", Icon: Compass });
    if (type === "CAR" && boot) cards.push({ label: "Boot Space", value: `${boot} L`, note: boot >= 350 ? "Easy family luggage" : "Compact errands", Icon: PackageCheck });
    if (seating) cards.push({ label: "Seating", value: `${seating} Seats`, note: seating >= 6 ? "Full family / crew" : "Everyday comfort", Icon: ShieldCheck });
    if (type === "BIKE" && weight) cards.push({ label: "Kerb Weight", value: `${weight} kg`, note: weight <= 140 ? "Light & easy in traffic" : "Stable highway stance", Icon: Compass });
  }

  if (isCommercial) {
    if (isEv && range) cards.push({ label: "Range per Charge", value: `${range} km`, note: battery ? `${battery} kWh battery` : "EV commercial", Icon: Zap });
    else if (mileage) cards.push({ label: "Economy", value: `${mileage} km/unit`, note: `${fuel} operating efficiency`, Icon: Gauge });
    if (seating && cards.length < 4) cards.push({ label: "Seating", value: `${seating} Seats`, note: "Driver + crew/passengers", Icon: ShieldCheck });
  }

  const apps = isCommercial ? commercialApplications(bodyType, fuel) : [];

  return (
    <section className="rounded-[14px] border border-border bg-surface p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="rounded-[14px] bg-surface-2 border border-border p-2.5">
            <BodySilhouette bodyType={bodyType} type={type} className="w-12 h-7 text-accent" />
          </div>
          <div>
            <h2 className="font-display font-bold text-lg">
              {translateBody(locale, bodyType)} · {t("plainEnglishHighlights")}
            </h2>
            <p className="text-xs text-muted">{visual.hint}</p>
          </div>
        </div>

        {apps.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {apps.map((app) => (
              <span key={app} className="rounded-full bg-accent-soft text-accent px-3 py-1 text-xs font-bold">
                {app}
              </span>
            ))}
          </div>
        )}
      </div>

      {cards.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {cards.slice(0, 4).map(({ label, value, note, Icon }) => (
            <div key={label} className="rounded-[14px] bg-surface-2/70 border border-border/70 p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-muted">
                <Icon className="w-3.5 h-3.5 text-cobalt shrink-0" />
                <span className="truncate">{label}</span>
              </div>
              <div className="font-display font-extrabold text-base tabular-nums">{value}</div>
              <div className="text-xs text-muted leading-snug">{note}</div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
