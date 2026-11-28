import { describe, expect, it } from "vitest";
import { CarsDatasetPreviewSource, CARSDATASET_META } from "../carsdataset";
import { FleetByteSource, FLEETBYTE_META, fleetbyteSpecs } from "../fleetbyte";
import { TokenBucket, fetchJson, retryAfterMs, SourceHttpError } from "../http";
import { norm, toFuel, toTransmission } from "../normalise";
import { licenceAllowsImport } from "../types";
import { parseVehiclesDbCsv, VEHICLESDB_META } from "../vehiclesdb";

/** Fake fetch: routes by URL substring, records calls. No network in CI. */
function fakeFetch(routes: Array<[string, () => Response]>) {
  const calls: string[] = [];
  const impl = (async (input: RequestInfo | URL) => {
    const url = String(input);
    calls.push(url);
    const hit = routes.find(([k]) => url.includes(k));
    if (!hit) return new Response("not found", { status: 404 });
    return hit[1]();
  }) as typeof fetch;
  return { impl, calls };
}
const json = (body: unknown, status = 200, headers: Record<string, string> = {}) => () => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });
const noSleep = { sleep: async () => {} };

describe("normalise", () => {
  it("maps fuels and gearboxes from every source's wording", () => {
    expect(["gasoline", "Petrol", "Diesel", "PlugInHybrid", "Hybrid", "Electric", "CNG", "Lpg", "Hydrogen"].map(toFuel)).toEqual([
      "PETROL",
      "PETROL",
      "DIESEL",
      "PLUGIN_HYBRID",
      "HYBRID",
      "ELECTRIC",
      "CNG",
      "LPG",
      "OTHER",
    ]);
    expect(["manual", "Automatic", "Cvt", "Dct", "AMT"].map(toTransmission)).toEqual(["MANUAL", "AUTOMATIC", "CVT", "DCT", "AMT"]);
    expect(norm("Scorpio-N")).toBe(norm("scorpio n"));
  });
});

describe("licence gate", () => {
  it("only VehiclesDB's open dataset may be imported", () => {
    expect(licenceAllowsImport(VEHICLESDB_META.licence)).toBe(true);
    expect(licenceAllowsImport(FLEETBYTE_META.licence)).toBe(false); // unknown → no
    expect(licenceAllowsImport(CARSDATASET_META.licence)).toBe(false);
    expect([FLEETBYTE_META.enabledByDefault, CARSDATASET_META.enabledByDefault]).toEqual([false, false]);
  });
});

describe("VehiclesDB open dataset", () => {
  const csv = [
    "kind,make_slug,make_name,model_slug,model_name,body_types,countries,regions,global_popularity_decile,aliases,former_ids,mass_popularity_decile,lifecycle_status,year_start,year_end,year_start_planned,year_end_planned",
    'car,suzuki,Suzuki,swift,Swift,hatchback,gb|nz,eu|oc,9,,,8,in_production,1983,,,',
    "motorcycle,royal-enfield,Royal Enfield,classic-350,Classic 350,,gb|au,eu|oc,7,,,6,in_production,2009,,,",
    'truck,volvo,Volvo,fh,FH,,se,eu,5,,,4,in_production,1993,,,',
  ].join("\n");

  it("keeps cars and two-wheelers, drops trucks, and keys models by kind/make/model", () => {
    const { brands, models } = parseVehiclesDbCsv(csv);
    expect(brands.map((b) => b.name)).toEqual(["Suzuki", "Royal Enfield"]);
    expect(models).toHaveLength(2);
    expect(models[0]).toMatchObject({ ref: { source: "VEHICLESDB", externalId: "car/suzuki/swift" }, kind: "CAR", bodyTypes: ["hatchback"], yearStart: 1983, yearEnd: null, markets: ["GB", "NZ"] });
    expect(models[1]).toMatchObject({ kind: "BIKE", name: "Classic 350" });
  });

  it("rejects a file without the identity columns", () => {
    expect(() => parseVehiclesDbCsv("make,model\nx,y")).toThrow(/missing column "kind"/);
  });
});

describe("FleetByte adapter", () => {
  it("normalises the spec sheet (kW → bhp, L/100 km → kmpl) and leaves unknowns out", () => {
    expect(fleetbyteSpecs({ powerKw: 100, engineDisplacementCc: 1197, fuelEconomyCombinedL100: 5, torqueNm: null })).toEqual({ powerBhp: 134.1, engineCc: 1197, mileage: 20 });
  });

  it("refuses to enumerate all makes", async () => {
    await expect(new FleetByteSource().fetchBrands()).rejects.toThrow(/search term is required/);
  });

  it("pages through one model's variants using only documented GET endpoints", async () => {
    const page = (n: number, items: unknown[]) => json({ total: 3, page: n, pageSize: 100, items });
    const f = fakeFetch([
      ["/v1/makes?search=Tata", json({ total: 1, page: 1, pageSize: 100, items: [{ id: "mk1", name: "TATA MOTORS", country: null }] })],
      ["/v1/makes/mk1/models", json({ total: 1, page: 1, pageSize: 100, items: [{ id: "md1", name: "Tata Nexon", makeId: "mk1" }] })],
      ["/v1/models/md1/variants?page=1", page(1, [{ id: "v1", name: "1.2 Turbo", yearFrom: 2023, fuelType: "Petrol", gearboxType: "Manual", powerBhp: 118, engineDisplacementCc: 1199 }, { id: "v2", name: "1.5 D", yearFrom: 2023, fuelType: "Diesel", gearboxType: "Automatic" }])],
      ["/v1/models/md1/variants?page=2", page(2, [{ id: "v3", name: "EV", yearFrom: 2024, fuelType: "Electric", gearboxType: "Automatic", powerKw: 106 }])],
    ]);
    const src = new FleetByteSource({ fetchImpl: f.impl, ...noSleep });
    const [brand] = await src.fetchBrands({ search: "Tata" });
    const [model] = await src.fetchModels(brand, { search: "Nexon" });
    const variants = await src.fetchVariants(model);
    expect(variants.map((v) => [v.name, v.fuel, v.transmission, v.specs.powerBhp])).toEqual([
      ["1.2 Turbo", "PETROL", "MANUAL", 118],
      ["1.5 D", "DIESEL", "AUTOMATIC", undefined],
      ["EV", "ELECTRIC", "AUTOMATIC", 142.1],
    ]);
    expect(f.calls.every((u) => u.startsWith("https://fleetcatalog.disturbingbyte.pt/v1/"))).toBe(true);
  });
});

describe("CarsDataset preview adapter", () => {
  it("uses only the preview endpoints and maps rows", async () => {
    const f = fakeFetch([
      ["/api/v1/preview/search", json({ total: 1, results: [{ brand: "Tata", model: "Altroz", year: 2024, trim: "XZ", segment: "Hatchback", fuel_type: "gasoline", cylinders: 3, power_hp: 88, transmission_type: "manual" }] })],
      ["/api/v1/preview/motorcycles/search", json({ total: 0, results: [] })],
    ]);
    const src = new CarsDatasetPreviewSource({ fetchImpl: f.impl, ...noSleep });
    const v = await src.fetchVariants({ ref: { source: "CARSDATASET", externalId: "x" }, brandRef: { source: "CARSDATASET", externalId: "tata" }, brandName: "Tata", name: "Altroz", kind: "CAR", bodyTypes: [], yearStart: null, yearEnd: null, markets: [] });
    expect(v[0]).toMatchObject({ name: "Altroz XZ", fuel: "PETROL", transmission: "MANUAL", specs: { powerBhp: 88, cylinders: 3 } });
    await src.search("BIKE", { brand: "Royal Enfield", model: "Classic" });
    expect(f.calls[0]).toContain("/api/v1/preview/search?brand=Tata&model=Altroz");
    expect(f.calls[1]).toContain("/api/v1/preview/motorcycles/search?brand=Royal+Enfield&q=Classic"); // no model filter for motorcycles
  });
});

describe("http: retries, Retry-After, rate limit", () => {
  it("retries 429 honouring Retry-After, then succeeds", async () => {
    let n = 0;
    const waits: number[] = [];
    const impl = (async () => (++n === 1 ? new Response("slow down", { status: 429, headers: { "retry-after": "3" } }) : new Response('{"ok":true}', { status: 200 }))) as unknown as typeof fetch;
    const r = await fetchJson<{ ok: boolean }>("https://x.test/a", { fetchImpl: impl, sleep: async (ms) => void waits.push(ms) });
    expect(r.ok).toBe(true);
    expect(waits).toEqual([3000]);
  });

  it("does not retry client errors", async () => {
    let n = 0;
    const impl = (async () => (n++, new Response("no", { status: 404 }))) as unknown as typeof fetch;
    await expect(fetchJson("https://x.test/b", { fetchImpl: impl, ...noSleep })).rejects.toBeInstanceOf(SourceHttpError);
    expect(n).toBe(1);
  });

  it("gives up after the retry budget on 5xx", async () => {
    let n = 0;
    const impl = (async () => (n++, new Response("down", { status: 503 }))) as unknown as typeof fetch;
    await expect(fetchJson("https://x.test/c", { fetchImpl: impl, retries: 2, ...noSleep })).rejects.toThrow("HTTP 503");
    expect(n).toBe(3);
  });

  it("parses Retry-After seconds and caps it", () => {
    expect(retryAfterMs("2", 1)).toBe(2000);
    expect(retryAfterMs("9999", 1)).toBe(120_000);
    expect(retryAfterMs(null, 500)).toBe(500);
  });

  it("token bucket spaces requests to the configured rate", async () => {
    const bucket = TokenBucket.perMinute(60); // 1 per second, burst 1
    const waits: number[] = [];
    const sleep = async (ms: number) => void waits.push(ms);
    await bucket.take(sleep); // burst token
    // Next take must wait about 1 s; our fake sleep doesn't advance the clock, so the loop must not spin forever.
    let calls = 0;
    await Promise.race([
      bucket.take(async (ms) => {
        calls++;
        waits.push(ms);
        if (calls > 2) throw new Error("stop");
      }),
    ]).catch(() => {});
    expect(waits[0]).toBeGreaterThan(900);
  });
});
