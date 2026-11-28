/**
 * VehiclesDB OPEN DATASET (CC BY 4.0), imported from the downloaded release file, never by crawling the API
 * (API terms §3.2 prohibit enumeration to reconstitute the dataset).
 *
 * File: dist/vehicles.csv of a pinned release (VEHICLESDB_CSV_URL).
 * Columns: kind, make_slug, make_name, model_slug, model_name, body_types, countries, regions,
 *   global_popularity_decile, aliases, former_ids, mass_popularity_decile, lifecycle_status,
 *   year_start, year_end, year_start_planned, year_end_planned.
 * Identity only: no variants, specs, fuel or colours (those layers are paid / unpopulated upstream).
 * India is not one of its 18 source registers; Indian models appear only where registered abroad.
 */
import { readFileSync } from "node:fs";
import { parseCsv } from "@/lib/csv";
import type { CatalogSource, SourceBrand, SourceMeta, SourceModel, VehicleKind } from "./types";

export const VEHICLESDB_VERSION = "2026.11.15";
export const VEHICLESDB_CSV_URL = `https://github.com/vehiclesdb/vehiclesdb/releases/download/v${VEHICLESDB_VERSION}/vehicles.csv`;

export const VEHICLESDB_META: SourceMeta = {
  id: "VEHICLESDB",
  name: "VehiclesDB open dataset",
  confidence: "OPEN_DATASET",
  enabledByDefault: true,
  rateLimitPerMinute: null,
  needsKey: false,
  licence: {
    attributionText: "Vehicle data by VehiclesDB",
    attributionUrl: "https://vehiclesdb.com",
    licenceName: "CC BY 4.0 (dataset files) + upstream register notices",
    allowsCommercialUse: true,
    allowsCaching: true,
    maxCacheHours: null,
    termsUrl: "https://vehiclesdb.com/legal/attribution",
    verifiedAt: "2026-11-28",
    notes:
      "Visible linked credit is a licence condition. The upstream notices in the release's ATTRIBUTION.md are unconditional and must be shown too. API responses, images and logos are NOT open data and are not used.",
  },
};

const KIND: Record<string, VehicleKind | undefined> = { car: "CAR", motorcycle: "BIKE", moped: "BIKE" }; // vans, trucks, buses: out of scope
const list = (v: string | undefined) => (v ? v.split("|").map((x) => x.trim()).filter(Boolean) : []);
const year = (v: string | undefined) => (v && /^\d{4}$/.test(v.trim()) ? Number(v) : null);

export function parseVehiclesDbCsv(text: string): { brands: SourceBrand[]; models: SourceModel[] } {
  const [header, ...rows] = parseCsv(text);
  if (!header) return { brands: [], models: [] };
  const col = Object.fromEntries(header.map((h, i) => [h.trim().replace(/^﻿/, ""), i]));
  for (const c of ["kind", "make_slug", "make_name", "model_slug", "model_name"]) if (!(c in col)) throw new Error(`VehiclesDB CSV: missing column "${c}"`);
  const get = (r: string[], c: string) => (c in col ? r[col[c]]?.trim() : undefined);

  const brands = new Map<string, SourceBrand>();
  const models: SourceModel[] = [];
  for (const r of rows) {
    const kindSlug = get(r, "kind") ?? "";
    const kind = KIND[kindSlug];
    if (!kind) continue;
    const makeSlug = get(r, "make_slug")!;
    const modelSlug = get(r, "model_slug")!;
    const brandRef = { source: "VEHICLESDB" as const, externalId: makeSlug, url: "https://vehiclesdb.com" };
    const b = brands.get(makeSlug) ?? { ref: brandRef, name: get(r, "make_name")!, country: null, kinds: [] };
    if (!b.kinds.includes(kind)) b.kinds.push(kind);
    brands.set(makeSlug, b);
    models.push({
      ref: { source: "VEHICLESDB", externalId: `${kindSlug}/${makeSlug}/${modelSlug}`, url: `https://vehiclesdb.com/${kindSlug}s/${makeSlug}/${modelSlug}` },
      brandRef,
      brandName: b.name,
      name: get(r, "model_name")!,
      kind,
      bodyTypes: list(get(r, "body_types")),
      yearStart: year(get(r, "year_start")),
      yearEnd: year(get(r, "year_end")),
      markets: list(get(r, "countries")).map((c) => c.toUpperCase()),
    });
  }
  return { brands: [...brands.values()], models };
}

/** Reads a local copy of the release CSV (scripts/coverage-test.ts downloads it into .cache/). */
export class VehiclesDbDataset implements CatalogSource {
  readonly meta = VEHICLESDB_META;
  private readonly data: ReturnType<typeof parseVehiclesDbCsv>;
  constructor(csvText: string) {
    this.data = parseVehiclesDbCsv(csvText);
  }
  static fromFile(path: string) {
    return new VehiclesDbDataset(readFileSync(path, "utf8"));
  }
  get size() {
    return { brands: this.data.brands.length, models: this.data.models.length };
  }
  async fetchBrands(opts: { search?: string } = {}) {
    const q = opts.search?.toLowerCase();
    return this.data.brands.filter((b) => !q || b.name.toLowerCase().includes(q));
  }
  async fetchModels(brand: SourceBrand, opts: { search?: string } = {}) {
    const q = opts.search?.toLowerCase();
    return this.data.models.filter((m) => m.brandRef.externalId === brand.ref.externalId && (!q || m.name.toLowerCase().includes(q)));
  }
  async fetchVariants() {
    return []; // not in the open dataset
  }
  async fetchColours() {
    return [];
  }
  async fetchSpecs() {
    return {};
  }
}
