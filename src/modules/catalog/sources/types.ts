/**
 * Common interface for every catalogue data source (open datasets, free APIs, manual Excel, OEM uploads).
 * Adapters return NORMALISED records in the units below; matching, confidence and staging happen later.
 *
 * Units: power bhp, torque Nm, displacement cc, dimensions mm, boot L, fuel tank L, battery kWh,
 * range km, mileage kmpl (petrol/diesel) | km/kg (CNG) | km (EV range).
 */

export type SourceId = "VEHICLESDB" | "FLEETBYTE" | "CARSDATASET" | "DATAGOV_IN" | "API_SETU" | "MANUAL_EXCEL" | "OEM";

/** Highest first. A lower-confidence value never overwrites a higher one; disagreement creates a CONFLICT. */
export const CONFIDENCE_ORDER = ["ADMIN_VERIFIED", "OEM", "MANUAL_EXCEL", "OPEN_DATASET", "FREE_API"] as const;
export type Confidence = (typeof CONFIDENCE_ORDER)[number];

export type SourceLicence = {
  /** Shown on /credits and stored with every imported record; null when no credit is required. */
  attributionText: string | null;
  attributionUrl: string | null;
  licenceName: string;
  /** May data from this source be published on a commercial site? null = unknown → treated as NO. */
  allowsCommercialUse: boolean | null;
  /** May we store it in our database beyond a short cache? null = unknown → treated as NO. */
  allowsCaching: boolean | null;
  /** Max cache age when caching is limited (e.g. 24 h); null = no limit stated. */
  maxCacheHours: number | null;
  termsUrl: string;
  /** When a person last read the terms (ISO date). */
  verifiedAt: string;
  notes: string;
};

export type SourceMeta = {
  id: SourceId;
  name: string;
  confidence: Confidence;
  /** Off until its licence allows import AND an admin enables it in /admin/data. */
  enabledByDefault: boolean;
  licence: SourceLicence;
  rateLimitPerMinute: number | null;
  needsKey: boolean;
};

export type VehicleKind = "CAR" | "BIKE"; // BIKE covers motorcycles, scooters, mopeds (bodyType says which)

export type SourceRef = { source: SourceId; externalId: string; url?: string | null };

export type SourceBrand = { ref: SourceRef; name: string; country: string | null; kinds: VehicleKind[] };

export type SourceModel = {
  ref: SourceRef;
  brandRef: SourceRef;
  brandName: string;
  name: string;
  kind: VehicleKind;
  bodyTypes: string[];
  yearStart: number | null;
  yearEnd: number | null;
  /** ISO-3166 alpha-2 markets the source says it is sold/registered in (when known). */
  markets: string[];
};

export type Fuel = "PETROL" | "DIESEL" | "CNG" | "ELECTRIC" | "HYBRID" | "PLUGIN_HYBRID" | "LPG" | "OTHER";
export type Transmission = "MANUAL" | "AUTOMATIC" | "AMT" | "CVT" | "DCT" | "OTHER";

export type SourceSpecs = Partial<{
  engineCc: number;
  cylinders: number;
  powerBhp: number;
  torqueNm: number;
  gears: number;
  topSpeedKmh: number;
  zeroTo100Sec: number;
  lengthMm: number;
  widthMm: number;
  heightMm: number;
  wheelbaseMm: number;
  kerbWeightKg: number;
  bootLitres: number;
  fuelTankLitres: number;
  batteryKwh: number;
  rangeKm: number;
  seats: number;
  doors: number;
  /** kmpl for petrol/diesel, km/kg for CNG. */
  mileage: number;
}>;

export type SourceVariant = {
  ref: SourceRef;
  modelRef: SourceRef;
  name: string;
  year: number | null;
  fuel: Fuel | null;
  transmission: Transmission | null;
  bodyType: string | null;
  specs: SourceSpecs;
};

export type SourceColour = { ref: SourceRef; modelRef: SourceRef; name: string; hex: string | null; manufacturerCode: string | null };

export interface CatalogSource {
  readonly meta: SourceMeta;
  fetchBrands(opts?: { search?: string }): Promise<SourceBrand[]>;
  fetchModels(brand: SourceBrand, opts?: { search?: string }): Promise<SourceModel[]>;
  fetchVariants(model: SourceModel): Promise<SourceVariant[]>;
  fetchColours(model: SourceModel): Promise<SourceColour[]>;
  /** Full spec sheet for one variant when the list call returns only a summary. */
  fetchSpecs(variant: SourceVariant): Promise<SourceSpecs>;
}

/** May records from this source be imported into the catalogue (before admin approval)? */
export function licenceAllowsImport(l: SourceLicence): boolean {
  return l.allowsCommercialUse === true && l.allowsCaching === true && l.maxCacheHours === null;
}
