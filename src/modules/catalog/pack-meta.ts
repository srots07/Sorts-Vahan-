/**
 * The data pack has no variants, so a model's listed status and fuels live only in its `dataSource` line:
 *   "Sorts Vahan data pack (Nov 2026); listed as UPCOMING (Mar 2027); fuel Petrol/CNG"
 * This module writes that line (scripts/import-data-pack.ts via data-pack.ts) and reads it back
 * (publishing, listing cards, the electric filter). No dependencies: safe to import anywhere.
 */
export const PACK_TAG = "Sorts Vahan data pack (Nov 2026)";

export function packDataSource(m: { upcoming: boolean; expectedLaunch?: string | null; fuel?: string | null }): string {
  const listed = m.upcoming ? `UPCOMING${m.expectedLaunch ? ` (${m.expectedLaunch})` : ""}` : "LAUNCHED";
  return `${PACK_TAG}; listed as ${listed}; fuel ${m.fuel || "n/a"}`;
}

/** Status the pack listed the model as, or null if this isn't a pack line. */
export function packListedStatus(dataSource: string | null | undefined): "LAUNCHED" | "UPCOMING" | null {
  const m = dataSource?.match(/; listed as (LAUNCHED|UPCOMING)\b/);
  return m ? (m[1] as "LAUNCHED" | "UPCOMING") : null;
}

/** Fuels the pack listed ("Petrol/Diesel/CNG" → ["Petrol", "Diesel", "CNG"]); [] when unknown. */
export function packListedFuels(dataSource: string | null | undefined): string[] {
  const m = dataSource?.match(/; fuel ([^;]+)$/);
  if (!m || m[1].trim() === "n/a") return [];
  return [...new Set(m[1].split("/").map((f) => f.trim()).filter(Boolean))];
}
