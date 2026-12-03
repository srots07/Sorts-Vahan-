import React from "react";

type SilhouetteKind = "hatchback" | "sedan" | "suv" | "bike" | "scooter";

function resolveKind(bodyType?: string, type?: "CAR" | "BIKE" | "TRUCK" | "AUTO"): SilhouetteKind {
  const b = (bodyType ?? "").toLowerCase();
  if (b.includes("scooter") || b.includes("moped")) return "scooter";
  if (type === "TRUCK" || type === "AUTO" || b.includes("truck") || b.includes("tipper") || b.includes("trailer") || b.includes("pickup") || b.includes("auto") || b.includes("rickshaw") || b.includes("scv") || b.includes("lcv") || b.includes("icv") || b.includes("hcv")) {
    return "suv";
  }
  if (
    type === "BIKE" ||
    b.includes("bike") ||
    b.includes("cruiser") ||
    b.includes("commuter") ||
    b.includes("street") ||
    b.includes("sports") ||
    b.includes("adventure") ||
    b.includes("tourer") ||
    b.includes("scrambler") ||
    b.includes("cafe")
  ) {
    return "bike";
  }
  if (b.includes("sedan") || b.includes("coupe") || b.includes("convertible")) return "sedan";
  if (b.includes("suv") || b.includes("muv") || b.includes("mpv") || b.includes("pickup")) return "suv";
  return "hatchback";
}

export function BodySilhouette({
  bodyType,
  type,
  className = "w-24 h-12 text-slate-300",
}: {
  bodyType?: string;
  type?: "CAR" | "BIKE" | "TRUCK" | "AUTO";
  className?: string;
}) {
  const kind = resolveKind(bodyType, type);

  if (kind === "scooter") {
    return (
      <svg viewBox="0 0 120 64" fill="none" className={className} aria-hidden="true">
        <circle cx="30" cy="48" r="10" stroke="currentColor" strokeWidth="4" />
        <circle cx="90" cy="48" r="10" stroke="currentColor" strokeWidth="4" />
        <path d="M30 48h16l10-18h20l6-14h10M48 30c-10 0-18 6-20 14" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (kind === "bike") {
    return (
      <svg viewBox="0 0 120 64" fill="none" className={className} aria-hidden="true">
        <circle cx="28" cy="46" r="11" stroke="currentColor" strokeWidth="4" />
        <circle cx="92" cy="46" r="11" stroke="currentColor" strokeWidth="4" />
        <path d="M28 46l22-18h22l12-12h10M50 28l14 18h28" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (kind === "sedan") {
    return (
      <svg viewBox="0 0 140 60" fill="none" className={className} aria-hidden="true">
        <path d="M12 40h10a10 10 0 0 1 20 0h56a10 10 0 0 1 20 0h10v-9l-18-5-18-13H48L32 26l-20 4v10z" stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round" />
        <circle cx="32" cy="42" r="8" stroke="currentColor" strokeWidth="3.5" />
        <circle cx="108" cy="42" r="8" stroke="currentColor" strokeWidth="3.5" />
      </svg>
    );
  }

  if (kind === "suv") {
    return (
      <svg viewBox="0 0 140 60" fill="none" className={className} aria-hidden="true">
        <path d="M12 40h10a10 10 0 0 1 20 0h56a10 10 0 0 1 20 0h10V26l-12-3-10-12H36L24 24l-12 3v13z" stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round" />
        <circle cx="32" cy="42" r="8" stroke="currentColor" strokeWidth="3.5" />
        <circle cx="108" cy="42" r="8" stroke="currentColor" strokeWidth="3.5" />
      </svg>
    );
  }

  // hatchback
  return (
    <svg viewBox="0 0 140 60" fill="none" className={className} aria-hidden="true">
      <path d="M14 40h10a10 10 0 0 1 20 0h52a10 10 0 0 1 20 0h10V29l-14-4-16-13H44L26 26l-12 4v10z" stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round" />
      <circle cx="34" cy="42" r="8" stroke="currentColor" strokeWidth="3.5" />
      <circle cx="106" cy="42" r="8" stroke="currentColor" strokeWidth="3.5" />
    </svg>
  );
}

