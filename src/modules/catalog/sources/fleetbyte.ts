/**
 * FleetByte / appByte "Garage" public catalogue API (https://disturbingbyte.pt/en/garagem).
 * Documented GET endpoints only; no key; 60 reads/min per IP (we stay at 50); 429 = wait a minute.
 * DISABLED by default: no data licence is published, so commercial reuse and storage rights are unknown
 * until the vendor confirms them in writing (then an admin records that and enables it in /admin/data).
 */
import { TokenBucket, fetchJson, type FetchJsonOptions } from "./http";
import { compact, kwToBhp, num, toFuel, toTransmission } from "./normalise";
import type { CatalogSource, SourceBrand, SourceColour, SourceMeta, SourceModel, SourceSpecs, SourceVariant } from "./types";

export const FLEETBYTE_BASE = "https://fleetcatalog.disturbingbyte.pt";

export const FLEETBYTE_META: SourceMeta = {
  id: "FLEETBYTE",
  name: "FleetByte Garage catalogue",
  confidence: "FREE_API",
  enabledByDefault: false,
  rateLimitPerMinute: 60,
  needsKey: false,
  licence: {
    attributionText: null,
    attributionUrl: "https://disturbingbyte.pt/en/garagem",
    licenceName: "Not published",
    allowsCommercialUse: null,
    allowsCaching: null,
    maxCacheHours: null,
    termsUrl: "https://disturbingbyte.pt/en/termos",
    verifiedAt: "2026-11-28",
    notes:
      "The page says it is a free, public API to use in your projects, but publishes no data licence; the general ToS do not cover the catalogue. Ask disturbingByte, Lda. before storing or publishing.",
  },
};

type Paged<T> = { total: number; page: number; pageSize: number; items: T[] };
type FbMake = { id: string; name: string; country: string | null };
type FbModel = { id: string; name: string; makeId: string };
type FbVariant = { id: string; name: string; yearFrom: number | null; bodyType: string | null; fuelType: string | null; gearboxType: string | null } & Record<string, unknown>;
type FbColour = { id: string; name: string; manufacturerCode: string | null; hexCode: string | null };

/** Safety cap: we page through one model's variants/colours, never the whole catalogue. */
const MAX_PAGES = 20;

export function fleetbyteSpecs(v: Record<string, unknown>): SourceSpecs {
  const kw = num(v.powerKw);
  const l100 = num(v.fuelEconomyCombinedL100);
  return compact({
    engineCc: num(v.engineDisplacementCc),
    cylinders: num(v.engineCylinders),
    powerBhp: num(v.powerBhp) ?? (kw !== undefined ? kwToBhp(kw) : undefined),
    torqueNm: num(v.torqueNm),
    gears: num(v.gears),
    topSpeedKmh: num(v.topSpeedKph),
    zeroTo100Sec: num(v.acceleration0100Kph),
    lengthMm: num(v.lengthMm),
    widthMm: num(v.widthMm),
    heightMm: num(v.heightMm),
    wheelbaseMm: num(v.wheelbaseMm),
    kerbWeightKg: num(v.weightKg),
    bootLitres: num(v.bootLitres),
    fuelTankLitres: num(v.fuelTankLitres),
    batteryKwh: num(v.batteryKwh),
    rangeKm: num(v.electricRangeKm),
    seats: num(v.numberOfSeats),
    doors: num(v.numberOfDoors),
    mileage: l100 ? Math.round((100 / l100) * 10) / 10 : undefined, // L/100 km → kmpl
  }) as SourceSpecs;
}

export class FleetByteSource implements CatalogSource {
  readonly meta = FLEETBYTE_META;
  private readonly bucket = TokenBucket.perMinute(50);
  constructor(private readonly http: Pick<FetchJsonOptions, "fetchImpl" | "sleep"> = {}) {}

  private get<T>(path: string) {
    return fetchJson<T>(`${FLEETBYTE_BASE}${path}`, { ...this.http, bucket: this.bucket });
  }
  private async all<T>(path: string): Promise<T[]> {
    const out: T[] = [];
    for (let page = 1; page <= MAX_PAGES; page++) {
      const r = await this.get<Paged<T>>(`${path}${path.includes("?") ? "&" : "?"}page=${page}&pageSize=100`);
      out.push(...r.items);
      if (out.length >= r.total || r.items.length === 0) break;
    }
    return out;
  }

  async fetchBrands(opts: { search?: string } = {}): Promise<SourceBrand[]> {
    if (!opts.search) throw new Error("FleetByte: a brand search term is required (no full-catalogue enumeration)");
    const makes = await this.all<FbMake>(`/v1/makes?search=${encodeURIComponent(opts.search)}`);
    return makes.map((m) => ({ ref: { source: "FLEETBYTE", externalId: m.id }, name: m.name, country: m.country, kinds: ["CAR"] }));
  }
  async fetchModels(brand: SourceBrand, opts: { search?: string } = {}): Promise<SourceModel[]> {
    const q = opts.search ? `?search=${encodeURIComponent(opts.search)}` : "";
    const models = await this.all<FbModel>(`/v1/makes/${brand.ref.externalId}/models${q}`);
    return models.map((m) => ({
      ref: { source: "FLEETBYTE", externalId: m.id },
      brandRef: brand.ref,
      brandName: brand.name,
      name: m.name,
      kind: "CAR",
      bodyTypes: [],
      yearStart: null,
      yearEnd: null,
      markets: [],
    }));
  }
  async fetchVariants(model: SourceModel): Promise<SourceVariant[]> {
    const items = await this.all<FbVariant>(`/v1/models/${model.ref.externalId}/variants`);
    return items.map((v) => ({
      ref: { source: "FLEETBYTE", externalId: v.id },
      modelRef: model.ref,
      name: v.name,
      year: v.yearFrom ?? null,
      fuel: toFuel(v.fuelType),
      transmission: toTransmission(v.gearboxType),
      bodyType: v.bodyType,
      specs: fleetbyteSpecs(v),
    }));
  }
  async fetchColours(model: SourceModel): Promise<SourceColour[]> {
    const items = await this.all<FbColour>(`/v1/models/${model.ref.externalId}/colors`);
    return items.map((c) => ({ ref: { source: "FLEETBYTE", externalId: c.id }, modelRef: model.ref, name: c.name, hex: c.hexCode, manufacturerCode: c.manufacturerCode }));
  }
  async fetchSpecs(variant: SourceVariant): Promise<SourceSpecs> {
    return fleetbyteSpecs(await this.get<Record<string, unknown>>(`/v1/variants/${variant.ref.externalId}`));
  }
}
