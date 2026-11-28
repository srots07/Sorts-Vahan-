/**
 * CarsDataset FREE PREVIEW endpoints only (https://api.carsdataset.com/docs):
 *   GET /api/v1/preview/search, GET /api/v1/preview/motorcycles/search. No key, 100 req/min, at most 3 rows returned.
 * NEVER importable: grants apply only to paid subscriptions, caching is limited to 24 h, persistent storage needs a
 * dataset licence and raw data may not be published (Terms §4, API Terms §4-6). Used for coverage tests only.
 * Keyed endpoints are not implemented.
 */
import { TokenBucket, fetchJson, type FetchJsonOptions } from "./http";
import { compact, num, toFuel, toTransmission } from "./normalise";
import type { CatalogSource, SourceBrand, SourceMeta, SourceModel, SourceSpecs, SourceVariant } from "./types";

export const CARSDATASET_BASE = "https://api.carsdataset.com";

export const CARSDATASET_META: SourceMeta = {
  id: "CARSDATASET",
  name: "CarsDataset (free preview)",
  confidence: "FREE_API",
  enabledByDefault: false,
  rateLimitPerMinute: 100,
  needsKey: false,
  licence: {
    attributionText: null,
    attributionUrl: "https://api.carsdataset.com",
    licenceName: "Proprietary (paid subscription or dataset licence)",
    allowsCommercialUse: false,
    allowsCaching: false,
    maxCacheHours: 24,
    termsUrl: "https://api.carsdataset.com/api-terms",
    verifiedAt: "2026-11-28",
    notes:
      "No preview-specific licence. Storage beyond 30 days needs a one-time dataset licence; publishing raw data is prohibited; liquidated damages of at least EUR 10,000 per violation. Coverage testing only.",
  },
};

export type CarsDatasetPreviewRow = {
  brand: string;
  model: string;
  year: number | null;
  trim: string | null;
  segment: string | null;
  fuel_type: string | null;
  cylinders: number | null;
  power_hp: number | null;
  transmission_type?: string | null;
} & Record<string, unknown>;
export type CarsDatasetPreview = { total: number; preview_limit?: number; full_dataset_total?: number; results: CarsDatasetPreviewRow[] };

export class CarsDatasetPreviewSource implements CatalogSource {
  readonly meta = CARSDATASET_META;
  private readonly bucket = TokenBucket.perMinute(60);
  constructor(private readonly http: Pick<FetchJsonOptions, "fetchImpl" | "sleep"> = {}) {}

  /** Preview search: `total` counts matches in the full dataset; `results` are capped by the preview. */
  search(kind: "CAR" | "BIKE", params: { brand?: string; model?: string }): Promise<CarsDatasetPreview> {
    const path = kind === "CAR" ? "/api/v1/preview/search" : "/api/v1/preview/motorcycles/search";
    const qs = new URLSearchParams();
    if (params.brand) qs.set("brand", params.brand);
    if (params.model) qs.set(kind === "CAR" ? "model" : "q", params.model); // motorcycles have no model filter
    qs.set("page_size", "100");
    return fetchJson<CarsDatasetPreview>(`${CARSDATASET_BASE}${path}?${qs}`, { ...this.http, bucket: this.bucket });
  }

  async fetchBrands(): Promise<SourceBrand[]> {
    return []; // the preview has no brand list
  }
  async fetchModels(): Promise<SourceModel[]> {
    return [];
  }
  async fetchVariants(model: SourceModel): Promise<SourceVariant[]> {
    const r = await this.search(model.kind, { brand: model.brandName, model: model.name });
    return r.results.map((x, i) => ({
      ref: { source: "CARSDATASET", externalId: `${x.brand}|${x.model}|${x.year ?? ""}|${x.trim ?? ""}|${i}` },
      modelRef: model.ref,
      name: [x.model, x.trim].filter(Boolean).join(" "),
      year: x.year ?? null,
      fuel: toFuel(x.fuel_type),
      transmission: toTransmission(x.transmission_type ?? null),
      bodyType: x.segment,
      specs: compact({ cylinders: num(x.cylinders), powerBhp: num(x.power_hp) }) as SourceSpecs,
    }));
  }
  async fetchColours() {
    return [];
  }
  async fetchSpecs() {
    return {};
  }
}
