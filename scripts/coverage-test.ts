/**
 * Coverage test: how well does each free source cover popular Indian models? Run BEFORE enabling any sync.
 *
 *   npx tsx scripts/coverage-test.ts                 (writes docs/DATA-COVERAGE.md)
 *   npx tsx scripts/coverage-test.ts --no-network    (VehiclesDB from the cached CSV only)
 *
 * - VehiclesDB: downloads the pinned open-dataset CSV (CC BY 4.0) into .cache/vehiclesdb/<version>/ once.
 * - FleetByte: documented GET search endpoints only, ≤ 50 req/min.
 * - CarsDataset: free preview endpoints only; only counts and matched names are written (its terms forbid
 *   publishing raw data), nothing is stored.
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { CarsDatasetPreviewSource, CARSDATASET_META } from "../src/modules/catalog/sources/carsdataset";
import { FleetByteSource, FLEETBYTE_META } from "../src/modules/catalog/sources/fleetbyte";
import { norm } from "../src/modules/catalog/sources/normalise";
import type { SourceMeta, SourceModel } from "../src/modules/catalog/sources/types";
import { VEHICLESDB_CSV_URL, VEHICLESDB_META, VEHICLESDB_VERSION, VehiclesDbDataset } from "../src/modules/catalog/sources/vehiclesdb";

type Category = "Car" | "Bike" | "Scooter" | "Electric car" | "Electric bike" | "Electric scooter";
type Target = { brand: string[]; model: string[]; kind: "CAR" | "BIKE"; category: Category };

/** First alias = the Indian market name; later ones are names other markets / sources may use. */
const TARGETS: Target[] = [
  { brand: ["Maruti Suzuki", "Maruti", "Suzuki"], model: ["Fronx"], kind: "CAR", category: "Car" },
  { brand: ["Maruti Suzuki", "Maruti", "Suzuki"], model: ["Swift"], kind: "CAR", category: "Car" },
  { brand: ["Tata", "Tata Motors"], model: ["Nexon"], kind: "CAR", category: "Car" },
  { brand: ["Tata", "Tata Motors"], model: ["Punch"], kind: "CAR", category: "Car" },
  { brand: ["Hyundai"], model: ["Creta"], kind: "CAR", category: "Car" },
  { brand: ["Mahindra"], model: ["Thar Roxx", "Thar"], kind: "CAR", category: "Car" },
  { brand: ["Mahindra"], model: ["Scorpio-N", "Scorpio N", "Scorpio"], kind: "CAR", category: "Car" },
  { brand: ["Kia"], model: ["Sonet"], kind: "CAR", category: "Car" },
  { brand: ["Honda"], model: ["City"], kind: "CAR", category: "Car" },
  { brand: ["Tata", "Tata Motors"], model: ["Nexon EV", "Nexon.ev"], kind: "CAR", category: "Electric car" },
  { brand: ["MG", "MG Motor"], model: ["Windsor EV", "Windsor"], kind: "CAR", category: "Electric car" },
  { brand: ["Hero", "Hero MotoCorp"], model: ["Splendor Plus", "Splendor"], kind: "BIKE", category: "Bike" },
  { brand: ["Royal Enfield"], model: ["Classic 350", "Classic"], kind: "BIKE", category: "Bike" },
  { brand: ["Bajaj"], model: ["Pulsar"], kind: "BIKE", category: "Bike" },
  { brand: ["Honda"], model: ["Activa"], kind: "BIKE", category: "Scooter" },
  { brand: ["TVS"], model: ["Jupiter"], kind: "BIKE", category: "Scooter" },
  { brand: ["Ather", "Ather Energy"], model: ["Rizta"], kind: "BIKE", category: "Electric scooter" },
  { brand: ["Ola Electric", "Ola"], model: ["S1 Pro", "S1"], kind: "BIKE", category: "Electric scooter" },
  { brand: ["TVS"], model: ["iQube"], kind: "BIKE", category: "Electric scooter" },
  { brand: ["Revolt"], model: ["RV400"], kind: "BIKE", category: "Electric bike" },
];

type Match = "exact" | "approx" | "none" | "unverifiable" | "error";
type Cell = { match: Match; name?: string; variants?: number | null; specs?: boolean | null; colours?: number | null; note?: string };

const label = (t: Target) => `${t.brand[0]} ${t.model[0]}`;

/** exact: the Indian model name; approx: an alias or a name containing it (needs a human check). */
function pickModel<T extends { name: string }>(items: T[], t: Target): { item: T; match: Match } | null {
  for (const [i, alias] of t.model.entries()) {
    const a = norm(alias);
    // Some sources repeat the brand in the model name ("Tata Nexon").
    const exact = items.find((m) => norm(m.name) === a || t.brand.some((b) => norm(m.name) === norm(b) + a));
    if (exact) return { item: exact, match: i === 0 ? "exact" : "approx" };
  }
  for (const alias of t.model) {
    const a = norm(alias);
    const loose = items.find((m) => norm(m.name).startsWith(a) || norm(m.name).includes(a));
    if (loose) return { item: loose, match: "approx" };
  }
  return null;
}

async function vehiclesDb(offline: boolean) {
  const file = join(".cache", "vehiclesdb", VEHICLESDB_VERSION, "vehicles.csv");
  if (!existsSync(file)) {
    if (offline) throw new Error(`${file} missing (run without --no-network once)`);
    console.log(`downloading ${VEHICLESDB_CSV_URL}`);
    const res = await fetch(VEHICLESDB_CSV_URL, { signal: AbortSignal.timeout(60_000) });
    if (!res.ok) throw new Error(`VehiclesDB download: HTTP ${res.status}`);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, await res.text());
  }
  const ds = VehiclesDbDataset.fromFile(file);
  console.log(`VehiclesDB ${VEHICLESDB_VERSION}: ${ds.size.brands} brands, ${ds.size.models} car/motorcycle/moped models`);
  return async (t: Target): Promise<Cell> => {
    const kind = t.kind;
    for (const b of t.brand) {
      const brands = (await ds.fetchBrands()).filter((x) => norm(x.name) === norm(b) && x.kinds.includes(kind));
      for (const brand of brands) {
        const models = (await ds.fetchModels(brand)).filter((m) => m.kind === kind);
        const hit = pickModel(models, t);
        if (hit) {
          const m = hit.item as SourceModel;
          const years = m.yearStart ? `${m.yearStart}–${m.yearEnd ?? ""}` : "years n/a";
          return { match: hit.match, name: `${m.brandName} ${m.name}`, variants: null, specs: false, colours: null, note: `${years}; markets ${m.markets.join(" ") || "n/a"}` };
        }
      }
    }
    return { match: "none" };
  };
}

function fleetByte() {
  const src = new FleetByteSource();
  return async (t: Target): Promise<Cell> => {
    try {
      for (const b of t.brand) {
        const brands = (await src.fetchBrands({ search: b })).filter((x) => norm(x.name) === norm(b) || norm(x.name) === norm(`${b} motors`) || norm(x.name).startsWith(norm(b)));
        for (const brand of brands.slice(0, 2)) {
          const models = await src.fetchModels(brand, { search: t.model[t.model.length - 1].split(/[\s.-]/)[0] });
          const hit = pickModel(models, t);
          if (!hit) continue;
          const variants = await src.fetchVariants(hit.item);
          const withSpecs = variants.filter((v) => v.specs.powerBhp !== undefined || v.specs.engineCc !== undefined).length;
          const colours = await src.fetchColours(hit.item);
          return { match: hit.match, name: `${brand.name} ${hit.item.name}`, variants: variants.length, specs: withSpecs > 0, colours: colours.length, note: variants.length ? `${withSpecs}/${variants.length} variants with power or cc` : undefined };
        }
      }
      return { match: "none" };
    } catch (e) {
      return { match: "error", note: (e as Error).message };
    }
  };
}

function carsDataset() {
  const src = new CarsDatasetPreviewSource();
  return async (t: Target): Promise<Cell> => {
    try {
      for (const b of t.brand) {
        for (const [i, m] of t.model.entries()) {
          const r = await src.search(t.kind, { brand: b, model: m });
          if (r.total > 0) {
            const sample = r.results[0];
            const exact = i === 0 && sample && norm(sample.model).startsWith(norm(m));
            return {
              match: exact ? "exact" : "approx",
              name: sample ? `${sample.brand} ${sample.model}` : `${b} ${m}`,
              variants: r.total,
              specs: sample ? sample.power_hp != null : null,
              colours: null,
              note: `preview shows ${r.results.length} of ${r.total}`,
            };
          }
        }
      }
      // The preview only exposes a short alphabetical slice per brand, so "0 rows" does not mean "not covered".
      for (const b of t.brand) {
        const r = await src.search(t.kind, { brand: b });
        if (r.total > 0) return { match: "unverifiable", note: `brand present; preview exposes only ${r.total} rows (alphabetical slice)` };
      }
      return { match: "none" };
    } catch (e) {
      return { match: "error", note: (e as Error).message };
    }
  };
}

const mark = (c: Cell) => ({ exact: "✅", approx: "≈", none: "—", unverifiable: "?", error: "⚠️" })[c.match];
const yesNo = (v: boolean | null | undefined) => (v === true ? "yes" : v === false ? "no" : "n/a");
const licenceCell = (m: SourceMeta) => (m.licence.allowsCommercialUse === true ? "✅ with attribution" : m.licence.allowsCommercialUse === false ? "❌ no" : "❓ unknown");

async function main() {
  const offline = process.argv.includes("--no-network");
  const sources: Array<{ meta: SourceMeta; run: (t: Target) => Promise<Cell> }> = [{ meta: VEHICLESDB_META, run: await vehiclesDb(offline) }];
  if (!offline) sources.push({ meta: FLEETBYTE_META, run: fleetByte() }, { meta: CARSDATASET_META, run: carsDataset() });

  const results: Array<{ t: Target; cells: Cell[] }> = [];
  for (const t of TARGETS) {
    const cells: Cell[] = [];
    for (const s of sources) cells.push(await s.run(t));
    results.push({ t, cells });
    console.log(`${label(t).padEnd(30)} ${cells.map((c, i) => `${sources[i].meta.id}:${mark(c)}${c.name ? ` (${c.name})` : ""}`).join("  ")}`);
  }

  const now = new Date().toISOString().slice(0, 10);
  const lines: string[] = [
    "# Data coverage — free sources vs popular Indian models",
    "",
    `Generated by \`npx tsx scripts/coverage-test.ts\` on ${now}. Re-run before enabling any source or scheduled sync.`,
    "",
    "Legend: ✅ exact model found · ≈ only a similar or older name found (a person must check) · ? cannot be verified with free access · — not found · ⚠️ request failed.",
    "Variants = variant or trim records; for CarsDataset, the number of matching preview rows. Only counts and matched names are recorded here.",
    "",
    "## Sources and licences",
    "",
    "| Source | Data | Commercial use | Storage | Terms checked |",
    "| --- | --- | --- | --- | --- |",
    ...sources.map(
      (s) =>
        `| ${s.meta.name} | ${s.meta.id === "VEHICLESDB" ? "make/model identity, body type, years, markets" : s.meta.id === "FLEETBYTE" ? "makes, models, variants + specs, colours" : "preview: model/trim, fuel, power (3 rows max)"} | ${licenceCell(s.meta)} | ${s.meta.licence.allowsCaching === true ? "allowed" : s.meta.licence.allowsCaching === false ? `no (≤ ${s.meta.licence.maxCacheHours} h cache)` : "unknown"} | [${s.meta.licence.verifiedAt}](${s.meta.licence.termsUrl}) |`,
    ),
    "",
    "## Results",
    "",
    `| Model | Category | ${sources.map((s) => s.meta.name).join(" | ")} |`,
    `| --- | --- | ${sources.map(() => "---").join(" | ")} |`,
    ...results.map(
      ({ t, cells }) =>
        `| ${label(t)} | ${t.category} | ${cells
          .map((c) => {
            if (c.match === "none") return "—";
            if (c.match === "error") return `⚠️ ${c.note ?? ""}`;
            if (c.match === "unverifiable") return `? ${c.note ?? ""}`;
            const bits = [`${mark(c)} ${c.name}`];
            if (c.variants != null) bits.push(`variants ${c.variants}`);
            if (c.specs != null) bits.push(`specs ${yesNo(c.specs)}`);
            if (c.colours != null) bits.push(`colours ${c.colours}`);
            if (c.note) bits.push(c.note);
            return bits.join("; ");
          })
          .join(" | ")} |`,
    ),
    "",
    "## Totals",
    "",
    "| Source | Exact | Approx | Unverifiable | Not found | With variants | With specs | With colours |",
    "| --- | --- | --- | --- | --- | --- | --- | --- |",
    ...sources.map((s, i) => {
      const cs = results.map((r) => r.cells[i]);
      const n = (f: (c: Cell) => boolean) => cs.filter(f).length;
      return `| ${s.meta.name} | ${n((c) => c.match === "exact")} | ${n((c) => c.match === "approx")} | ${n((c) => c.match === "unverifiable")} | ${n((c) => c.match === "none" || c.match === "error")} | ${n((c) => (c.variants ?? 0) > 0)} | ${n((c) => c.specs === true)} | ${n((c) => (c.colours ?? 0) > 0)} |`;
    }),
    "",
    ...(offline ? ["_Offline run: only VehiclesDB was checked._", ""] : DECISION),
  ];
  const out = offline ? "docs/DATA-COVERAGE.offline.md" : "docs/DATA-COVERAGE.md";
  writeFileSync(out, lines.join("\n"));
  console.log(`\nwrote ${out}`);
}

/** Reviewed by a person after the 2026-11-28 run; update it when the results change. */
const DECISION = [
  "## Decision (2026-11-28)",
  "",
  "- **VehiclesDB open dataset: enabled, for brand + model identity only.** CC BY 4.0, so commercial use is allowed with a visible linked credit and the upstream register notices. Only about a third of the sample is found, all cars plus Royal Enfield, and there are no variants, specs, fuel or colours. India is not one of its source registers. Imported rows are suggestions that need admin approval.",
  "- **FleetByte: disabled.** It finds a few Indian cars, with specs, but no colours and no two-wheelers. It publishes no data licence, so we must not store or publish its data until disturbingByte, Lda. confirms reuse terms in writing. The adapter is ready behind the switch in /admin/data.",
  "- **CarsDataset: disabled (not importable on the free tier).** The preview shows only a short alphabetical slice per brand, so coverage can't be checked. Its terms forbid storing beyond 24 h and publishing raw data. Reconsider only with a paid dataset licence (out of the ₹0 budget).",
  "- **data.gov.in:** already used for the India Post PIN directory (OGL-India). It has no vehicle catalogue data.",
  "- **API Setu (transport):** placeholder only; no calls until authorised access exists.",
  "- **Result:** the free sources don't cover the Indian market. Scooters, electric two-wheelers and electric cars are missing from every source. **Manual Excel/CSV import and OEM price lists and brochures are the primary sources** for Indian models, variants, specs, colours, prices and images.",
  "",
];

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
