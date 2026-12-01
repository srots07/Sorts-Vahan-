/**
 * States / UTs keyed by vehicle-registration prefix.
 * `pinName` is how the India Post PIN directory spells the state.
 * Telangana uses "TG" (its registration code since 2024).
 */
export const STATES: Array<{ code: string; name: string; pinName: string }> = [
  { code: "AN", name: "Andaman and Nicobar Islands", pinName: "ANDAMAN AND NICOBAR ISLANDS" },
  { code: "AP", name: "Andhra Pradesh", pinName: "ANDHRA PRADESH" },
  { code: "AR", name: "Arunachal Pradesh", pinName: "ARUNACHAL PRADESH" },
  { code: "AS", name: "Assam", pinName: "ASSAM" },
  { code: "BR", name: "Bihar", pinName: "BIHAR" },
  { code: "CH", name: "Chandigarh", pinName: "CHANDIGARH" },
  { code: "CG", name: "Chhattisgarh", pinName: "CHHATTISGARH" },
  { code: "DD", name: "Dadra and Nagar Haveli and Daman and Diu", pinName: "THE DADRA AND NAGAR HAVELI AND DAMAN AND DIU" },
  { code: "DL", name: "Delhi", pinName: "DELHI" },
  { code: "GA", name: "Goa", pinName: "GOA" },
  { code: "GJ", name: "Gujarat", pinName: "GUJARAT" },
  { code: "HR", name: "Haryana", pinName: "HARYANA" },
  { code: "HP", name: "Himachal Pradesh", pinName: "HIMACHAL PRADESH" },
  { code: "JK", name: "Jammu and Kashmir", pinName: "JAMMU AND KASHMIR" },
  { code: "JH", name: "Jharkhand", pinName: "JHARKHAND" },
  { code: "KA", name: "Karnataka", pinName: "KARNATAKA" },
  { code: "KL", name: "Kerala", pinName: "KERALA" },
  { code: "LA", name: "Ladakh", pinName: "LADAKH" },
  { code: "LD", name: "Lakshadweep", pinName: "LAKSHADWEEP" },
  { code: "MP", name: "Madhya Pradesh", pinName: "MADHYA PRADESH" },
  { code: "MH", name: "Maharashtra", pinName: "MAHARASHTRA" },
  { code: "MN", name: "Manipur", pinName: "MANIPUR" },
  { code: "ML", name: "Meghalaya", pinName: "MEGHALAYA" },
  { code: "MZ", name: "Mizoram", pinName: "MIZORAM" },
  { code: "NL", name: "Nagaland", pinName: "NAGALAND" },
  { code: "OD", name: "Odisha", pinName: "ODISHA" },
  { code: "PY", name: "Puducherry", pinName: "PUDUCHERRY" },
  { code: "PB", name: "Punjab", pinName: "PUNJAB" },
  { code: "RJ", name: "Rajasthan", pinName: "RAJASTHAN" },
  { code: "SK", name: "Sikkim", pinName: "SIKKIM" },
  { code: "TN", name: "Tamil Nadu", pinName: "TAMIL NADU" },
  { code: "TG", name: "Telangana", pinName: "TELANGANA" },
  { code: "TR", name: "Tripura", pinName: "TRIPURA" },
  { code: "UP", name: "Uttar Pradesh", pinName: "UTTAR PRADESH" },
  { code: "UK", name: "Uttarakhand", pinName: "UTTARAKHAND" },
  { code: "WB", name: "West Bengal", pinName: "WEST BENGAL" },
];

export const stateCodeByName = (name: string) =>
  STATES.find((s) => s.name.toLowerCase() === name.trim().toLowerCase() || s.pinName === name.trim().toUpperCase())?.code ?? null;

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** "BENGALURU URBAN" → "Bengaluru Urban"; keeps dotted initials like "Y.S.R." upper-case. */
export function titleCase(s: string) {
  return s
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map((w) => (/^([a-z]\.)+[a-z]?\.?$/.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

/**
 * Existing app cities → their PIN-directory district (explicit, verified against the data).
 * Delhi is split into 11 districts; the city "Delhi" maps to New Delhi.
 */
export const CITY_DISTRICTS: Record<string, { stateCode: string; district: string }> = {
  mumbai: { stateCode: "MH", district: "MUMBAI" },
  pune: { stateCode: "MH", district: "PUNE" },
  delhi: { stateCode: "DL", district: "NEW DELHI" },
  bangalore: { stateCode: "KA", district: "BENGALURU URBAN" },
  hyderabad: { stateCode: "TG", district: "HYDERABAD" },
  chennai: { stateCode: "TN", district: "CHENNAI" },
  jaipur: { stateCode: "RJ", district: "JAIPUR" },
  kochi: { stateCode: "KL", district: "ERNAKULAM" },
  ahmedabad: { stateCode: "GJ", district: "AHMADABAD" },
  kolkata: { stateCode: "WB", district: "KOLKATA" },
  kadapa: { stateCode: "AP", district: "Y.S.R." },
};

/**
 * Demo RTO seeds for the cities above — marked "Demo seed — verify" so an admin confirms them.
 * The full RTO list is maintained in /admin/pricing.
 */
export const DEMO_RTOS: Array<{ code: string; name: string; stateCode: string; district: string }> = [
  { code: "MH01", name: "Mumbai (Central)", stateCode: "MH", district: "MUMBAI" },
  { code: "MH12", name: "Pune", stateCode: "MH", district: "PUNE" },
  { code: "DL01", name: "Delhi (North)", stateCode: "DL", district: "NORTH" },
  { code: "KA01", name: "Bengaluru (Central)", stateCode: "KA", district: "BENGALURU URBAN" },
  { code: "TG09", name: "Hyderabad (Central)", stateCode: "TG", district: "HYDERABAD" },
  { code: "TN01", name: "Chennai (Central)", stateCode: "TN", district: "CHENNAI" },
  { code: "RJ14", name: "Jaipur", stateCode: "RJ", district: "JAIPUR" },
  { code: "KL07", name: "Ernakulam", stateCode: "KL", district: "ERNAKULAM" },
  { code: "GJ01", name: "Ahmedabad", stateCode: "GJ", district: "AHMADABAD" },
  { code: "WB01", name: "Kolkata", stateCode: "WB", district: "KOLKATA" },
  { code: "AP04", name: "Kadapa", stateCode: "AP", district: "Y.S.R." },
];

/**
 * Indian Motor Tariff Zone A cities (8 metros) vs Zone B (rest of India).
 * Used for own-damage (OD) insurance estimates when Zone A / Zone B rules exist.
 */
const ZONE_A_CITY_SLUGS = new Set(["mumbai", "delhi", "new-delhi", "bangalore", "bengaluru", "hyderabad", "chennai", "kolkata", "ahmedabad", "pune"]);
const ZONE_A_RTO_PREFIXES = new Set([
  "MH01", "MH02", "MH03", "MH12", "MH14", "MH47",
  "KA01", "KA02", "KA03", "KA04", "KA05", "KA41", "KA50", "KA51", "KA53", "KA59",
  "TG09", "TG10", "TG11", "TG12", "TG13", "TG14", "TG15",
  "TN01", "TN02", "TN03", "TN04", "TN05", "TN06", "TN07", "TN09", "TN10", "TN14", "TN18", "TN22",
  "WB01", "WB02", "WB04", "WB05", "WB06", "WB07", "WB08", "WB09", "WB10",
  "GJ01", "GJ27",
]);

export function insuranceZoneFor(loc: { stateCode?: string | null; citySlug?: string | null; rtoCode?: string | null }): "A" | "B" {
  const rto = loc.rtoCode?.toUpperCase() ?? "";
  if (loc.stateCode === "DL" || rto.startsWith("DL") || ZONE_A_RTO_PREFIXES.has(rto)) return "A";
  if (loc.citySlug && ZONE_A_CITY_SLUGS.has(loc.citySlug.toLowerCase())) return "A";
  return "B";
}
