import React from "react";

export type SilhouetteKind =
  | "hatchback"
  | "sedan"
  | "suv"
  | "muv"
  | "bike"
  | "cruiser"
  | "sports"
  | "adventure"
  | "tourer"
  | "cafe"
  | "moped"
  | "scooter"
  | "pickup"
  | "mini-truck"
  | "truck"
  | "tipper"
  | "trailer"
  | "auto-passenger"
  | "auto-goods";

export function resolveSilhouetteKind(
  bodyType?: string,
  type?: "CAR" | "BIKE" | "TRUCK" | "AUTO"
): SilhouetteKind {
  const b = (bodyType ?? "").toLowerCase();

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

  // Commercial Trucks
  if (b.includes("tipper") || b.includes("dumper")) return "tipper";
  if (b.includes("trailer") || b.includes("tractor")) return "trailer";
  if (b.includes("pickup")) return "pickup";
  if (b.includes("mini truck") || b.includes("scv") || b.includes("ace")) return "mini-truck";
  if (
    type === "TRUCK" ||
    b.includes("truck") ||
    b.includes("lcv") ||
    b.includes("icv") ||
    b.includes("hcv") ||
    b.includes("haulage")
  ) {
    return "truck";
  }

  // Two-wheelers
  if (b.includes("moped") || b.includes("underbone") || b.includes("mini bike")) return "moped";
  if (b.includes("scooter")) return "scooter";
  if (b.includes("adventure") || b.includes("dual sport") || b.includes("enduro") || b.includes("motocross")) return "adventure";
  if (b.includes("tourer")) return "tourer";
  if (b.includes("cafe") || b.includes("scrambler") || b.includes("tracker")) return "cafe";
  if (b.includes("cruiser") || b.includes("classic") || b.includes("bobber") || b.includes("chopper")) return "cruiser";
  if (b.includes("sports") || b.includes("superbike") || b.includes("faired")) return "sports";
  if (
    type === "BIKE" ||
    b.includes("bike") ||
    b.includes("commuter") ||
    b.includes("street") ||
    b.includes("naked") ||
    b.includes("roadster")
  ) {
    return "bike";
  }

  // Cars
  if (b.includes("sedan") || b.includes("coupe") || b.includes("convertible")) return "sedan";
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
  type?: "CAR" | "BIKE" | "TRUCK" | "AUTO";
  className?: string;
}) {
  const kind = resolveSilhouetteKind(bodyType, type);

  if (kind === "scooter") {
    return (
      <svg viewBox="0 0 120 64" fill="none" className={className} aria-hidden="true">
        <circle cx="28" cy="48" r="9.5" stroke="currentColor" strokeWidth="3.8" />
        <circle cx="90" cy="48" r="9.5" stroke="currentColor" strokeWidth="3.8" />
        <path
          d="M28 48h16l10-16h20l6-14h11M46 32c-10 0-16 6-18 16M74 32l16 16"
          stroke="currentColor"
          strokeWidth="3.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (kind === "cruiser") {
    return (
      <svg viewBox="0 0 128 64" fill="none" className={className} aria-hidden="true">
        <circle cx="28" cy="46" r="10.5" stroke="currentColor" strokeWidth="3.6" />
        <circle cx="98" cy="46" r="10.5" stroke="currentColor" strokeWidth="3.6" />
        <path
          d="M28 46l18-12h20l14-14h10M46 34l12 12h36M42 26h14"
          stroke="currentColor"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (kind === "sports") {
    return (
      <svg viewBox="0 0 128 64" fill="none" className={className} aria-hidden="true">
        <circle cx="28" cy="46" r="10.5" stroke="currentColor" strokeWidth="3.6" />
        <circle cx="96" cy="46" r="10.5" stroke="currentColor" strokeWidth="3.6" />
        <path
          d="M28 46l20-20 26-4 14-8h8M48 26l14 20h34M68 22l18 14"
          stroke="currentColor"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (kind === "adventure") {
    return (
      <svg viewBox="0 0 128 64" fill="none" className={className} aria-hidden="true">
        <circle cx="26" cy="46" r="10.5" stroke="currentColor" strokeWidth="3.6" />
        <circle cx="98" cy="46" r="10.5" stroke="currentColor" strokeWidth="3.6" />
        <path
          d="M26 46l18-20h20l14-14 6-6m-6 6l16 8M44 26l14 20h34M84 22l14 24"
          stroke="currentColor"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (kind === "tourer") {
    return (
      <svg viewBox="0 0 128 64" fill="none" className={className} aria-hidden="true">
        <circle cx="28" cy="46" r="10" stroke="currentColor" strokeWidth="3.6" />
        <circle cx="96" cy="46" r="10" stroke="currentColor" strokeWidth="3.6" />
        <rect x="18" y="24" width="18" height="12" rx="3" stroke="currentColor" strokeWidth="3.2" />
        <path
          d="M36 30h30l14-14 8-8m-8 8l16 10v20H64l-14-16"
          stroke="currentColor"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (kind === "cafe") {
    return (
      <svg viewBox="0 0 124 64" fill="none" className={className} aria-hidden="true">
        <circle cx="28" cy="46" r="10.5" stroke="currentColor" strokeWidth="3.6" />
        <circle cx="94" cy="46" r="10.5" stroke="currentColor" strokeWidth="3.6" />
        <path
          d="M26 30h36l18-4h10M46 30l12 16h36M80 26l14 20"
          stroke="currentColor"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (kind === "moped") {
    return (
      <svg viewBox="0 0 120 64" fill="none" className={className} aria-hidden="true">
        <circle cx="28" cy="47" r="9.5" stroke="currentColor" strokeWidth="3.6" />
        <circle cx="92" cy="47" r="9.5" stroke="currentColor" strokeWidth="3.6" />
        <path
          d="M28 47l14-16h14l8 16h14l8-28h10"
          stroke="currentColor"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (kind === "bike") {
    return (
      <svg viewBox="0 0 120 64" fill="none" className={className} aria-hidden="true">
        <circle cx="28" cy="46" r="10.5" stroke="currentColor" strokeWidth="3.8" />
        <circle cx="92" cy="46" r="10.5" stroke="currentColor" strokeWidth="3.8" />
        <path
          d="M28 46l22-18h22l12-12h10M50 28l14 18h28"
          stroke="currentColor"
          strokeWidth="3.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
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
