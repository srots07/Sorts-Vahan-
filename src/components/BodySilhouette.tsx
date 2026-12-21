import React from "react";

export type SilhouetteKind =
  | "hatchback"
  | "sedan"
  | "suv"
  | "muv"
  | "bike"
  | "naked"
  | "cruiser"
  | "bobber"
  | "chopper"
  | "sports"
  | "adventure"
  | "dirt"
  | "tourer"
  | "cafe"
  | "moped"
  | "scooter"
  | "maxi-scooter"
  | "retro-scooter"
  | "ev-scooter"
  | "ev-bike"
  | "pickup"
  | "mini-truck"
  | "truck"
  | "tipper"
  | "trailer"
  | "auto-passenger"
  | "auto-goods";

export function resolveSilhouetteKind(
  bodyType?: string,
  type?: "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS"
): SilhouetteKind {
  const b = (bodyType ?? "").toLowerCase();

  // Two-wheelers (checked first when type === "BIKE" so substrings like "ace" in "Cafe Racer" never match trucks)
  if (type === "BIKE" || (!type && (b.includes("scooter") || b.includes("moped") || b.includes("bike") || b.includes("racer") || b.includes("cruiser") || b.includes("chopper") || b.includes("bobber") || b.includes("scrambler") || b.includes("adventure") || b.includes("tourer") || b.includes("enduro") || b.includes("motocross") || b.includes("commuter") || b.includes("roadster")))) {
    if (b.includes("moped") || b.includes("underbone") || b.includes("mini bike")) return "moped";
    if (b.includes("maxi scooter")) return "maxi-scooter";
    if (b.includes("retro scooter")) return "retro-scooter";
    if (b.includes("electric scooter") || b.includes("sport scooter")) return "ev-scooter";
    if (b.includes("scooter")) return "scooter";
    if (b.includes("electric motorcycle")) return "ev-bike";
    if (b.includes("dual sport") || b.includes("enduro") || b.includes("motocross")) return "dirt";
    if (b.includes("adventure")) return "adventure";
    if (b.includes("tourer")) return "tourer";
    if (b.includes("cafe") || b.includes("scrambler") || b.includes("tracker")) return "cafe";
    if (b.includes("chopper")) return "chopper";
    if (b.includes("bobber")) return "bobber";
    if (b.includes("cruiser") || b.includes("classic")) return "cruiser";
    if (b.includes("sports") || b.includes("superbike") || b.includes("faired")) return "sports";
    if (b.includes("street") || b.includes("naked")) return "naked";
    if (type === "BIKE" || b.includes("bike") || b.includes("commuter") || b.includes("roadster") || b.includes("standard")) {
      return "bike";
    }
  }

  // Autos / 3-wheelers
  if (
    b.includes("goods carrier") ||
    b.includes("3 wheeler") ||
    b.includes("cargo") ||
    (type === "AUTO" && b.includes("goods"))
  ) {
    return "auto-goods";
  }
  if (type === "AUTO" || b.includes("auto") || b.includes("rickshaw")) {
    return "auto-passenger";
  }

  // Commercial Trucks (car pickups / wagons handled below when type === "CAR")
  if (b.includes("tipper") || b.includes("dumper")) return "tipper";
  if (b.includes("trailer") || b.includes("tractor")) return "trailer";
  if (type !== "CAR" && b.includes("pickup")) return "pickup";
  if (b.includes("mini truck") || /\bscv\b/.test(b) || /\bace\b/.test(b)) return "mini-truck";
  if (
    type === "TRUCK" ||
    b.includes("truck") ||
    /\blcv\b/.test(b) ||
    /\bicv\b/.test(b) ||
    /\bhcv\b/.test(b) ||
    b.includes("haulage")
  ) {
    return "truck";
  }

  // Cars
  if (b.includes("convertible")) return "sedan";
  if (b.includes("coupe") || b.includes("suv coupe")) return "sedan";
  if (b.includes("station wagon") || b.includes("shooting brake") || b.includes("estate")) return "muv";
  if (type === "CAR" && b.includes("pickup")) return "pickup";
  if (b.includes("sedan")) return "sedan";
  if (b.includes("muv") || b.includes("mpv") || b.includes("van")) return "muv";
  if (b.includes("suv") || b.includes("compact suv") || b.includes("crossover")) return "suv";
  return "hatchback";
}

export function BodySilhouette({
  bodyType,
  type,
  className = "w-24 h-12 text-slate-300",
}: {
  bodyType?: string;
  type?: "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS";
  className?: string;
}) {
  const kind = resolveSilhouetteKind(bodyType, type);

  if (kind === "maxi-scooter") {
    return (
      <svg viewBox="0 0 132 64" fill="currentColor" className={className} aria-hidden="true">
        <path fillRule="evenodd" d="M27 35a11.5 11.5 0 1 0 0 23 11.5 11.5 0 0 0 0-23Zm0 5.5a6 6 0 1 1 0 12 6 6 0 0 1 0-12ZM103 35a11.5 11.5 0 1 0 0 23 11.5 11.5 0 0 0 0-23Zm0 5.5a6 6 0 1 1 0 12 6 6 0 0 1 0-12Z" />
        <path d="M12 31c4-7 13-11 24-10l12 2c5 1 10-1 14-5h11c5 0 9 7 10 15h8l-5-18 8-9 4 3-5 6c10 4 17 12 20 22h-11c-2-5-7-8-12-8s-10 3-12 8H42c-2-5-7-8-13-8-5 0-9 2-12 5l-5-3Z" />
      </svg>
    );
  }

  if (kind === "retro-scooter") {
    return (
      <svg viewBox="0 0 128 64" fill="currentColor" className={className} aria-hidden="true">
        <path fillRule="evenodd" d="M27 37a10.5 10.5 0 1 0 0 21 10.5 10.5 0 0 0 0-21Zm0 5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11ZM99 37a10.5 10.5 0 1 0 0 21 10.5 10.5 0 0 0 0-21Zm0 5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11Z" />
        <path d="M15 36c2-10 12-16 25-15 8 1 15 4 21 10h19l-4-16c-1-4 2-7 6-7h9v4h-7l4 13c11 3 18 10 19 19H94c-2-5-6-8-11-8-6 0-10 3-12 8H41c-2-5-6-8-11-8-5 0-9 2-12 5l-3-5Z" />
      </svg>
    );
  }

  if (kind === "ev-scooter") {
    return (
      <svg viewBox="0 0 128 64" fill="currentColor" className={className} aria-hidden="true">
        <path fillRule="evenodd" d="M27 36a11 11 0 1 0 0 22 11 11 0 0 0 0-22Zm0 5.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11ZM99 36a11 11 0 1 0 0 22 11 11 0 0 0 0-22Zm0 5.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11Z" />
        <path d="M14 28l18-5h28l11 14h11l-7-21 11-5 3 4-7 4 6 12c10 2 17 7 19 14H95c-2-5-6-8-11-8s-9 3-11 8H42c-2-5-6-8-11-8s-9 3-11 8h-5c0-6 1-12-1-17Z" />
      </svg>
    );
  }

  if (kind === "scooter") {
    return (
      <svg viewBox="0 0 128 64" fill="currentColor" className={className} aria-hidden="true">
        <path fillRule="evenodd" d="M27 36a11 11 0 1 0 0 22 11 11 0 0 0 0-22Zm0 5.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11ZM99 36a11 11 0 1 0 0 22 11 11 0 0 0 0-22Zm0 5.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11Z" />
        <path d="M16 34c2-8 10-12 22-12h22c4 0 8 8 10 16h12l-6-22c-1-3 1-6 5-7h10l2 4h-8l5 16c9 2 14 7 16 14h-13c-2-5-6-8-11-8s-9 3-11 8H42c-2-5-6-8-11-8-6 0-11 3-13 8h-5c0-3 1-6 3-9Z" />
      </svg>
    );
  }

  if (kind === "chopper") {
    return (
      <svg viewBox="0 0 132 64" fill="currentColor" className={className} aria-hidden="true">
        <path fillRule="evenodd" d="M26 33a12.5 12.5 0 1 0 0 25 12.5 12.5 0 0 0 0-25Zm0 6a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13ZM106 33a12.5 12.5 0 1 0 0 25 12.5 12.5 0 0 0 0-25Zm0 6a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13Z" />
        <path d="M14 42l12-6 18 4c5 1 9-3 12-7 4-5 11-7 18-5l12-18 6 2-9 17 24 17-4 3-20-14-12 16H44c-2-7-8-11-16-11-4 0-8 1-11 4l-3-2Z" />
      </svg>
    );
  }

  if (kind === "bobber") {
    return (
      <svg viewBox="0 0 128 64" fill="currentColor" className={className} aria-hidden="true">
        <path fillRule="evenodd" d="M27 32a13 13 0 1 0 0 26 13 13 0 0 0 0-26Zm0 6a7 7 0 1 1 0 14 7 7 0 0 1 0-14ZM100 32a13 13 0 1 0 0 26 13 13 0 0 0 0-26Zm0 6a7 7 0 1 1 0 14 7 7 0 0 1 0-14Z" />
        <path d="M20 34c6-2 13 0 18 4h11c5-6 13-10 22-9l12 2 6-10 6 2-4 9 11 16-5 2-9-12-10 14H45c-3-7-9-11-17-11l-8-7Z" />
      </svg>
    );
  }

  if (kind === "dirt") {
    return (
      <svg viewBox="0 0 128 64" fill="currentColor" className={className} aria-hidden="true">
        <path fillRule="evenodd" d="M26 34a12 12 0 1 0 0 24 12 12 0 0 0 0-24Zm0 6a6 6 0 1 1 0 12 6 6 0 0 1 0-12ZM101 34a12 12 0 1 0 0 24 12 12 0 0 0 0-24Zm0 6a6 6 0 1 1 0 12 6 6 0 0 1 0-12Z" />
        <path d="M12 20l18 2 18 3c6-5 14-7 23-5l12-6 7-5 3 3-6 7 20 6-6 3 4 14-5 1-6-14-12 14H45c-3-6-9-10-16-10-5 0-9 1-12 4l-5-17Z" />
      </svg>
    );
  }

  if (kind === "ev-bike") {
    return (
      <svg viewBox="0 0 128 64" fill="currentColor" className={className} aria-hidden="true">
        <path fillRule="evenodd" d="M27 32a13 13 0 1 0 0 26 13 13 0 0 0 0-26Zm0 6a7 7 0 1 1 0 14 7 7 0 0 1 0-14ZM100 32a13 13 0 1 0 0 26 13 13 0 0 0 0-26Zm0 6a7 7 0 1 1 0 14 7 7 0 0 1 0-14Z" />
        <path d="M12 29l17-4 17 5c5-6 13-9 22-8 7 1 13 4 17 8l9-10 7-1 1 4-5 3 12 16-5 2-9-12-10 15H46c-3-7-9-11-17-11-4 0-8 1-11 3l-6-10Z" />
      </svg>
    );
  }

  if (kind === "naked") {
    return (
      <svg viewBox="0 0 128 64" fill="currentColor" className={className} aria-hidden="true">
        <path fillRule="evenodd" d="M27 32a13 13 0 1 0 0 26 13 13 0 0 0 0-26Zm0 6a7 7 0 1 1 0 14 7 7 0 0 1 0-14ZM100 32a13 13 0 1 0 0 26 13 13 0 0 0 0-26Zm0 6a7 7 0 1 1 0 14 7 7 0 0 1 0-14Z" />
        <path d="M11 26l16-3 15 6c5-5 13-8 22-7 7 1 13 4 16 9l9-11 7 1-3 6 12 16-5 2-9-13-11 16H46c-3-7-9-11-17-11-4 0-8 1-11 3l-7-14Z" />
      </svg>
    );
  }

  if (kind === "cruiser") {
    return (
      <svg viewBox="0 0 128 64" fill="currentColor" className={className} aria-hidden="true">
        <path fillRule="evenodd" d="M27 33a12.5 12.5 0 1 0 0 25 12.5 12.5 0 0 0 0-25Zm0 6a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13ZM101 33a12.5 12.5 0 1 0 0 25 12.5 12.5 0 0 0 0-25Zm0 6a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13Z" />
        <path d="M14 40c5-7 13-11 22-9l12 3c5 1 10-2 13-6 4-5 11-8 18-7l7-9 7 2-5 9 15 17-5 2-12-13c-4 11-11 17-22 17H45c-2-6-8-10-15-10-5 0-9 2-12 5l-4-1Z" />
      </svg>
    );
  }

  if (kind === "sports") {
    return (
      <svg viewBox="0 0 128 64" fill="currentColor" className={className} aria-hidden="true">
        <path fillRule="evenodd" d="M27 32a13 13 0 1 0 0 26 13 13 0 0 0 0-26Zm0 6a7 7 0 1 1 0 14 7 7 0 0 1 0-14ZM100 32a13 13 0 1 0 0 26 13 13 0 0 0 0-26Zm0 6a7 7 0 1 1 0 14 7 7 0 0 1 0-14Z" />
        <path d="M9 32l4 3 10-5c7-3 14-1 20 3l4 3h13c8 0 15 4 19 10l9-12c5-6 12-10 21-10 3 0 6-2 6-5 0-5-7-11-17-15l-8-3-6 6 10 3c4 2 7 5 7 7-7 0-14 2-20 5-5-3-12-5-19-4-7 1-13 5-18 8-7 1-14-2-21-7l-9-4 5 7-10 3v5Zm30 16h34l10-16c-5-2-11-2-17 0l-12 5-15 11Z" />
      </svg>
    );
  }

  if (kind === "adventure") {
    return (
      <svg viewBox="0 0 128 64" fill="currentColor" className={className} aria-hidden="true">
        <path fillRule="evenodd" d="M26 33a12.5 12.5 0 1 0 0 25 12.5 12.5 0 0 0 0-25Zm0 6a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13ZM100 33a12.5 12.5 0 1 0 0 25 12.5 12.5 0 0 0 0-25Zm0 6a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13Z" />
        <path d="M12 24l12-2 15 4c6 2 13 1 18-3 5-4 12-5 19-3l8-11 7-4 2 3-5 6 16 10-8 2 6 12-5 2-9-15-9 17H45c-3-7-10-11-18-11-4 0-8 1-11 3l-4-10Z" />
      </svg>
    );
  }

  if (kind === "tourer") {
    return (
      <svg viewBox="0 0 128 64" fill="currentColor" className={className} aria-hidden="true">
        <path fillRule="evenodd" d="M27 34a12 12 0 1 0 0 24 12 12 0 0 0 0-24Zm0 5.5a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13ZM100 34a12 12 0 1 0 0 24 12 12 0 0 0 0-24Zm0 5.5a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13Z" />
        <path d="M14 23h22v14H14V23Zm24 3c6 2 13 1 19-3 6-4 14-5 21-2l8-11 8-4 2 3-5 6c11 4 17 11 19 20h-11l-7-10-10 17H45c-3-6-9-10-16-10v-6h9Z" />
      </svg>
    );
  }

  if (kind === "cafe") {
    return (
      <svg viewBox="0 0 128 64" fill="currentColor" className={className} aria-hidden="true">
        <path fillRule="evenodd" d="M27 33a12.5 12.5 0 1 0 0 25 12.5 12.5 0 0 0 0-25Zm0 6a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13ZM100 33a12.5 12.5 0 1 0 0 25 12.5 12.5 0 0 0 0-25Zm0 6a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13Z" />
        <path d="M16 26c4-3 10-3 15 0h25c5-4 12-6 20-5l10 2 5-4 4 2-3 6 10 14-5 2-9-12-10 14H46c-3-7-9-11-17-11l-13-8Z" />
      </svg>
    );
  }

  if (kind === "moped") {
    return (
      <svg viewBox="0 0 128 64" fill="currentColor" className={className} aria-hidden="true">
        <path fillRule="evenodd" d="M28 36a11 11 0 1 0 0 22 11 11 0 0 0 0-22Zm0 5.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11ZM99 36a11 11 0 1 0 0 22 11 11 0 0 0 0-22Zm0 5.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11Z" />
        <path d="M18 30h24l8 12h20l11-26h10l2 4h-8l-5 12 19 10-4 3-16-8-7 10H44c-2-6-7-10-14-10l-12-7Z" />
      </svg>
    );
  }

  if (kind === "bike") {
    return (
      <svg viewBox="0 0 128 64" fill="currentColor" className={className} aria-hidden="true">
        <path fillRule="evenodd" d="M27 33a12.5 12.5 0 1 0 0 25 12.5 12.5 0 0 0 0-25Zm0 6a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13ZM100 33a12.5 12.5 0 1 0 0 25 12.5 12.5 0 0 0 0-25Zm0 6a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13Z" />
        <path d="M13 28l16-3 18 3c5-5 13-7 21-6 6 1 11 3 14 7l6-11 7-2 1 4-5 3 11 17-5 2-9-13-11 16H46c-3-7-9-11-17-11-4 0-8 1-11 3l-5-9Z" />
      </svg>
    );
  }

  if (kind === "auto-passenger") {
    return (
      <svg viewBox="0 0 132 68" fill="none" className={className} aria-hidden="true">
        <circle cx="32" cy="52" r="8.5" stroke="currentColor" strokeWidth="3.5" />
        <circle cx="98" cy="52" r="8.5" stroke="currentColor" strokeWidth="3.5" />
        <path
          d="M20 50V30l12-16h54l12 18v18H20zm22-36v36M64 14v18h30"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (kind === "auto-goods") {
    return (
      <svg viewBox="0 0 136 68" fill="none" className={className} aria-hidden="true">
        <circle cx="32" cy="52" r="8.5" stroke="currentColor" strokeWidth="3.5" />
        <circle cx="102" cy="52" r="8.5" stroke="currentColor" strokeWidth="3.5" />
        <path
          d="M16 50V26h48v24M64 50V18h26l14 16v16H16z"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (kind === "pickup") {
    return (
      <svg viewBox="0 0 148 64" fill="none" className={className} aria-hidden="true">
        <circle cx="36" cy="46" r="8.5" stroke="currentColor" strokeWidth="3.5" />
        <circle cx="114" cy="46" r="8.5" stroke="currentColor" strokeWidth="3.5" />
        <path
          d="M12 44V28h54V16h34l16 14 18 4v10H12z"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (kind === "mini-truck") {
    return (
      <svg viewBox="0 0 144 64" fill="none" className={className} aria-hidden="true">
        <circle cx="36" cy="46" r="8" stroke="currentColor" strokeWidth="3.5" />
        <circle cx="110" cy="46" r="8" stroke="currentColor" strokeWidth="3.5" />
        <path
          d="M14 44V24h64v20M78 44V16h32l14 14v14H14z"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (kind === "tipper") {
    return (
      <svg viewBox="0 0 152 66" fill="none" className={className} aria-hidden="true">
        <circle cx="34" cy="49" r="8.5" stroke="currentColor" strokeWidth="3.5" />
        <circle cx="58" cy="49" r="8.5" stroke="currentColor" strokeWidth="3.5" />
        <circle cx="118" cy="49" r="8.5" stroke="currentColor" strokeWidth="3.5" />
        <path
          d="M14 42l6-22 64 12v14H14zm74 4V16h30l14 15v15H88z"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (kind === "trailer") {
    return (
      <svg viewBox="0 0 156 64" fill="none" className={className} aria-hidden="true">
        <circle cx="28" cy="48" r="8" stroke="currentColor" strokeWidth="3.3" />
        <circle cx="48" cy="48" r="8" stroke="currentColor" strokeWidth="3.3" />
        <circle cx="96" cy="48" r="8" stroke="currentColor" strokeWidth="3.3" />
        <circle cx="128" cy="48" r="8" stroke="currentColor" strokeWidth="3.3" />
        <path
          d="M12 44V16h78v28H12zm80 0V18h30l14 14v12H92z"
          stroke="currentColor"
          strokeWidth="3.3"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (kind === "truck") {
    return (
      <svg viewBox="0 0 150 64" fill="none" className={className} aria-hidden="true">
        <circle cx="36" cy="48" r="8.5" stroke="currentColor" strokeWidth="3.5" />
        <circle cx="114" cy="48" r="8.5" stroke="currentColor" strokeWidth="3.5" />
        <path
          d="M12 44V14h74v30H12zm74 0V20h30l14 13v11H86z"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (kind === "sedan") {
    return (
      <svg viewBox="0 0 140 60" fill="none" className={className} aria-hidden="true">
        <path
          d="M12 40h10a10 10 0 0 1 20 0h56a10 10 0 0 1 20 0h10v-9l-18-5-18-13H48L32 26l-20 4v10z"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <circle cx="32" cy="42" r="8" stroke="currentColor" strokeWidth="3.5" />
        <circle cx="108" cy="42" r="8" stroke="currentColor" strokeWidth="3.5" />
      </svg>
    );
  }

  if (kind === "muv") {
    return (
      <svg viewBox="0 0 144 60" fill="none" className={className} aria-hidden="true">
        <path
          d="M12 40h10a10 10 0 0 1 20 0h58a10 10 0 0 1 20 0h12V24l-14-3-12-10H32L20 25l-8 3v12z"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <circle cx="32" cy="42" r="8" stroke="currentColor" strokeWidth="3.5" />
        <circle cx="110" cy="42" r="8" stroke="currentColor" strokeWidth="3.5" />
      </svg>
    );
  }

  if (kind === "suv") {
    return (
      <svg viewBox="0 0 140 60" fill="none" className={className} aria-hidden="true">
        <path
          d="M12 40h10a10 10 0 0 1 20 0h56a10 10 0 0 1 20 0h10V26l-12-3-10-12H36L24 24l-12 3v13z"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <circle cx="32" cy="42" r="8" stroke="currentColor" strokeWidth="3.5" />
        <circle cx="108" cy="42" r="8" stroke="currentColor" strokeWidth="3.5" />
      </svg>
    );
  }

  // hatchback
  return (
    <svg viewBox="0 0 140 60" fill="none" className={className} aria-hidden="true">
      <path
        d="M14 40h10a10 10 0 0 1 20 0h52a10 10 0 0 1 20 0h10V29l-14-4-16-13H44L26 26l-12 4v10z"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <circle cx="34" cy="42" r="8" stroke="currentColor" strokeWidth="3.5" />
      <circle cx="106" cy="42" r="8" stroke="currentColor" strokeWidth="3.5" />
    </svg>
  );
}
