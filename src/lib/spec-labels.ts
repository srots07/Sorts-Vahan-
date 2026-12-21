/** Display rules for the free-form `Variant.specs` JSON: labels, hidden internal fields and which value "wins". */

const LABELS: Record<string, string> = {
  abs: "ABS",
  axleConfig: "Axle configuration",
  batteryKwh: "Battery (kWh)",
  bootLitres: "Boot space (L)",
  bootSpaceL: "Boot space (L)",
  boreStrokeMm: "Bore × stroke (mm)",
  chargeAcHours: "AC charging time (hours)",
  chargingHours: "Charging time (hours)",
  chargeTime: "Charging time",
  engineCc: "Engine (cc)",
  fuelTankL: "Fuel tank (L)",
  fuelTankLitres: "Fuel tank (L)",
  gcwKg: "GCW (kg)",
  gvwKg: "GVW (kg)",
  groundClearanceMm: "Ground clearance (mm)",
  heightMm: "Height (mm)",
  ipRating: "IP rating",
  kerbWeightKg: "Kerb weight (kg)",
  dryWeightKg: "Dry weight (kg)",
  lengthMm: "Length (mm)",
  mileageArai: "Mileage, ARAI (kmpl)",
  mileageKmpl: "Mileage (kmpl)",
  motorKw: "Motor power (kW)",
  motorContinuousKw: "Continuous motor power (kW)",
  payloadKg: "Payload (kg)",
  powerBhp: "Power (bhp)",
  powerPs: "Power (PS)",
  rangeKm: "Range (km)",
  seatHeightMm: "Seat height (mm)",
  deckLengthFt: "Deck length (ft)",
  storageL: "Storage (L)",
  topSpeedKmh: "Top speed (km/h)",
  topSpeedKmph: "Top speed (km/h)",
  torqueNm: "Torque (Nm)",
  wheelTorqueNm: "Wheel torque (Nm)",
  wheelbaseMm: "Wheelbase (mm)",
  widthMm: "Width (mm)",
  zeroTo40s: "0–40 km/h (seconds)",
  zeroTo50s: "0–50 km/h (seconds)",
  zeroTo100s: "0–100 km/h (seconds)",
};

/** Bookkeeping fields, and tax data that belongs in the price breakup rather than the spec sheet. */
const HIDDEN = new Set(["sourceUrl", "specSourceUrl", "gstRatePct", "mileageNote", "mileageUnit"]);

export const isPublicSpec = (key: string) => !HIDDEN.has(key);

export function specLabel(key: string): string {
  if (LABELS[key]) return LABELS[key];
  const words = key.replace(/([A-Z])/g, " $1").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function specValue(value: unknown): string {
  if (value === true) return "Yes";
  if (value === false) return "No";
  if (value === undefined || value === null || value === "" || value === 0) return "—";
  return String(value);
}

const HIGHER_IS_BETTER = new Set([
  "batteryKwh", "bootLitres", "bootSpaceL", "groundClearanceMm", "mileageArai", "mileageKmpl", "motorKw",
  "payloadKg", "powerBhp", "powerPs", "rangeKm", "storageL", "topSpeedKmh", "topSpeedKmph", "torqueNm",
]);
const LOWER_IS_BETTER = new Set(["chargeAcHours", "chargingHours", "zeroTo40s", "zeroTo50s", "zeroTo100s"]);

/**
 * Indexes of the winning values. Empty unless the field has a clear "better" direction,
 * at least two vehicles have a number to compare, and those numbers differ.
 */
export function specWinners(key: string, values: unknown[]): number[] {
  const higher = HIGHER_IS_BETTER.has(key);
  if (!higher && !LOWER_IS_BETTER.has(key)) return [];
  const numbers = values.map((v) => (typeof v === "number" && v > 0 ? v : null));
  const known = numbers.filter((v): v is number => v !== null);
  if (known.length < 2 || new Set(known).size < 2) return [];
  const best = higher ? Math.max(...known) : Math.min(...known);
  return numbers.flatMap((v, i) => (v === best ? [i] : []));
}
