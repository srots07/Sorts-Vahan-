/**
 * Canonical car & bike transmission options and filter matching helpers.
 * Used across the admin vehicle wizard, home quick-filters, and listing filters.
 */

export const CAR_TRANSMISSIONS = [
  { value: "Manual (MT)", label: "Manual (MT) — Manual Transmission" },
  { value: "AMT", label: "AMT — Automated Manual Transmission" },
  { value: "Automatic (AT)", label: "Automatic (AT) — Torque Converter" },
  { value: "CVT", label: "CVT — Continuously Variable Transmission" },
  { value: "DCT", label: "DCT — Dual-Clutch Transmission" },
  { value: "DSG", label: "DSG — Direct-Shift Gearbox" },
  { value: "iMT", label: "iMT — Intelligent Manual Transmission" },
  { value: "e-CVT", label: "e-CVT — Electronic CVT (Hybrid)" },
  { value: "Single-Speed", label: "Single-Speed — Electric Vehicle (EV)" },
] as const;

export const BIKE_TRANSMISSIONS = [
  { value: "Manual", label: "Manual — Geared Motorcycle" },
  { value: "CVT", label: "CVT — Automatic Scooter" },
  { value: "Automatic", label: "Automatic — AMT / DCT" },
  { value: "Single-Speed", label: "Single-Speed — Electric Two-Wheeler" },
] as const;

const AUTOMATIC_TOKENS = new Set([
  "Automatic",
  "AMT",
  "Automatic (AT)",
  "CVT",
  "DCT",
  "DSG",
  "e-CVT",
  "Single-Speed",
]);

/**
 * Normalizes a stored transmission label (or variant/txLabel string) into one of
 * the canonical car transmission types when possible.
 */
export function normalizeTransmission(
  raw: string | null | undefined,
  vehicleType: "CAR" | "BIKE" | "TRUCK" | "AUTO",
  hint?: string | null,
): string {
  const combined = `${raw ?? ""} ${hint ?? ""}`.trim();
  const low = combined.toLowerCase();

  if (vehicleType === "TRUCK" || vehicleType === "AUTO") {
    if (!low) return "Manual";
    if (low.includes("amt") || low.includes("automated")) return "AMT";
    if (low.includes("automatic") || /\bat\b/.test(low)) return "Automatic";
    if (low.includes("single-speed") || low.includes("ev")) return "Single-Speed";
    return "Manual";
  }

  if (vehicleType === "BIKE") {
    if (!low) return "Manual";
    if (low.includes("single-speed") || low.includes("single speed") || low.includes("ev")) return "Single-Speed";
    if (low.includes("cvt") || low.includes("variomatic")) return "CVT";
    if (low.includes("amt") || low.includes("dct") || low.includes("automatic")) return "Automatic";
    return "Manual";
  }

  if (!low) return "Manual (MT)";
  if (low.includes("e-cvt") || low.includes("ecvt")) return "e-CVT";
  if (low.includes("single-speed") || low.includes("single speed")) return "Single-Speed";
  if (low.includes("dsg")) return "DSG";
  if (low.includes("dct") || low.includes("dca")) return "DCT";
  if (low.includes("cvt") || low.includes("ivt")) return "CVT";
  if (low.includes("amt") || low.includes("ags") || low.includes("ez-shift")) return "AMT";
  if (low.includes("imt")) return "iMT";
  if (low.includes("torque converter") || /\b\d-speed at\b|\bat\b/.test(low) || raw?.trim() === "Automatic") {
    return "Automatic (AT)";
  }
  if (low.includes("manual") || /\bmt\b/.test(low)) return "Manual (MT)";
  return raw?.trim() || "Manual (MT)";
}

/**
 * Matches a model's list of normalized transmissions against a selected filter value.
 * Supports `"All Automatics"` / `"Automatic"` as a group match for any automatic gearbox.
 */
export function matchesTransmissionFilter(modelTransmissions: string[], filterValue: string): boolean {
  if (!filterValue || filterValue === "all") return true;
  if (filterValue === "All Automatics" || filterValue === "Automatic") {
    return modelTransmissions.some((t) => AUTOMATIC_TOKENS.has(t) || t.toLowerCase().includes("auto"));
  }
  if (filterValue === "Manual" || filterValue === "Manual (MT)") {
    return modelTransmissions.some((t) => t === "Manual" || t === "Manual (MT)");
  }
  return modelTransmissions.some((t) => t.toLowerCase() === filterValue.toLowerCase());
}
