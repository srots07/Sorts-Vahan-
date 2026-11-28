import type { Fuel, Transmission } from "./types";

/** Lower-case alphanumerics only, accents stripped: "Thar ROXX" → "tharroxx". */
export const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "");

const FUELS: Array<[RegExp, Fuel]> = [
  [/plug.?in|phev/i, "PLUGIN_HYBRID"],
  [/hybrid|hev/i, "HYBRID"],
  [/electric|^ev$|bev/i, "ELECTRIC"],
  [/cng/i, "CNG"],
  [/lpg/i, "LPG"],
  [/diesel/i, "DIESEL"],
  [/petrol|gasoline/i, "PETROL"],
];
export function toFuel(v: string | null | undefined): Fuel | null {
  if (!v) return null;
  for (const [re, f] of FUELS) if (re.test(v)) return f;
  return "OTHER";
}

const GEARBOXES: Array<[RegExp, Transmission]> = [
  [/amt/i, "AMT"],
  [/cvt/i, "CVT"],
  [/dct|dual.?clutch/i, "DCT"],
  [/manual/i, "MANUAL"],
  [/auto/i, "AUTOMATIC"],
];
export function toTransmission(v: string | null | undefined): Transmission | null {
  if (!v) return null;
  for (const [re, t] of GEARBOXES) if (re.test(v)) return t;
  return "OTHER";
}

/** kW → bhp (1 kW = 1.341 bhp), rounded to 0.1. */
export const kwToBhp = (kw: number) => Math.round(kw * 1.341 * 10) / 10;

/** A finite number from a number or numeric string, else undefined. */
export const num = (v: unknown): number | undefined => {
  if (typeof v === "number") return Number.isFinite(v) ? v : undefined;
  if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) return Number(v);
  return undefined;
};

/** Drop undefined / null keys so "unknown" never looks like a value. */
export function compact<T extends Record<string, unknown>>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null)) as Partial<T>;
}
