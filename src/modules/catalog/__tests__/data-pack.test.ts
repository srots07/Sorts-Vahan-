import { describe, expect, it } from "vitest";
import {
  PACK_TAG,
  csvObjects,
  planBrands,
  planModels,
  planNationalRules,
  planStateRules,
  slabCalc,
  stateCodesFor,
  type DbBrand,
  type PackBrand,
  type PackModel,
  type PackState,
} from "@/modules/catalog/data-pack";
import { evaluateCalc, rupees, type Bases } from "@/modules/pricing/rules/calc";
import type { CalcSpec } from "@/modules/pricing/types";

const pb = (type: "car" | "bike", brand: string, brand_slug: string, placeholder = false): PackBrand => ({
  type,
  brand,
  brand_slug,
  origin: "India",
  official_site: "https://example.com",
  logo_file: `${type}s/logos/${brand_slug}.${type === "car" ? "png" : "svg"}`,
  logo_source: placeholder ? "PLACEHOLDER - replace with official logo" : "car-logos-dataset",
});
const pm = (type: "car" | "bike", brand: string, model: string, model_slug: string, status: "current" | "upcoming" = "current", expected_launch = ""): PackModel => ({
  type,
  status,
  brand,
  model,
  model_slug,
  body_type: type === "car" ? "SUV" : "Naked",
  fuel: "Petrol/CNG",
  expected_launch,
});
const db: DbBrand[] = [
  { id: "1", slug: "tata", types: ["CAR"], logo: "https://ui-avatars.com/api/?name=Tata" },
  { id: "2", slug: "honda", types: ["CAR"], logo: "https://ui-avatars.com/api/?name=Honda" },
  { id: "3", slug: "honda-bikes", types: ["BIKE"], logo: "https://ui-avatars.com/api/?name=Honda%20Two-Wheelers" },
  { id: "4", slug: "hero", types: ["BIKE"], logo: "https://ui-avatars.com/api/?name=Hero" },
  { id: "5", slug: "bajaj", types: ["BIKE"], logo: "https://ui-avatars.com/api/?name=Bajaj" },
];
const logo = (b: PackBrand) => `/brand-logos/${b.type}s/${b.brand_slug}.${b.type === "car" ? "png" : "svg"}`;

describe("csvObjects", () => {
  it("maps header → values and strips a UTF-8 BOM", () => {
    expect(csvObjects("\uFEFFtype,brand\ncar,Tata\n")).toEqual([{ type: "car", brand: "Tata" }]);
  });
});

describe("planBrands", () => {
  const plans = planBrands(
    [pb("car", "Tata", "tata"), pb("bike", "Honda", "honda"), pb("bike", "Hero MotoCorp", "hero-motocorp", true), pb("bike", "Bajaj", "bajaj", true), pb("car", "Audi", "audi"), pb("bike", "Revolt", "revolt", true)],
    db,
    logo
  );
  const by = (k: string) => plans.find((p) => p.packKey === k)!;

  it("replaces generated avatars with real logos on existing brands", () => {
    expect(by("car:tata")).toEqual({ action: "update-logo", packKey: "car:tata", slug: "tata", logo: "/brand-logos/cars/tata.png" });
  });
  it("aliases the pack's Honda / Hero two-wheeler brands onto the existing DB brands", () => {
    expect(by("bike:honda")).toMatchObject({ action: "update-logo", slug: "honda-bikes" });
    expect(by("bike:hero-motocorp")).toMatchObject({ action: "keep", slug: "hero", reason: "pack logo is a placeholder" });
  });
  it("never uses placeholder logos", () => {
    expect(by("bike:bajaj")).toMatchObject({ action: "keep", reason: "pack logo is a placeholder" });
    const revolt = by("bike:revolt");
    expect(revolt.action === "create" && revolt.data.logo).toMatch(/^https:\/\/ui-avatars\.com\/api\/\?name=Revolt/);
  });
  it("creates new brands inactive, with the real logo when there is one", () => {
    expect(by("car:audi")).toEqual({
      action: "create",
      packKey: "car:audi",
      data: { name: "Audi", slug: "audi", types: ["CAR"], logo: "/brand-logos/cars/audi.png", country: "India", about: "", isActive: false },
    });
  });
  it("gives a slug used by a brand of the other kind the -bikes / -cars suffix", () => {
    const [p] = planBrands([pb("bike", "Tata", "tata")], db, logo);
    expect(p).toMatchObject({ action: "create", data: { slug: "tata-bikes", types: ["BIKE"] } });
  });
});

describe("planModels", () => {
  const brands = [pb("car", "Tata", "tata"), pb("bike", "Honda", "honda"), pb("bike", "Aprilia", "aprilia"), pb("bike", "Hero MotoCorp", "hero-motocorp")];
  const plans = planBrands(brands, db, logo);
  const models = planModels(
    [pm("car", "Tata", "Nexon", "nexon"), pm("bike", "Honda", "Shine", "shine"), pm("bike", "Aprilia", "SR 125", "sr-125"), pm("bike", "Hero MotoCorp", "SR 125", "sr-125"), pm("car", "Tata", "Sierra", "sierra", "upcoming", "Late 2026")],
    brands,
    plans
  );

  it("imports every model as a non-sample DRAFT under the resolved brand", () => {
    expect(models.every((m) => m.data.status === "DRAFT" && m.data.isSample === false)).toBe(true);
    expect(models.find((m) => m.data.name === "Shine")!.brandSlug).toBe("honda-bikes");
  });
  it("prefixes slugs that two pack models share", () => {
    expect(models.filter((m) => m.data.name === "SR 125").map((m) => m.data.slug).sort()).toEqual(["aprilia-sr-125", "hero-motocorp-sr-125"]);
    expect(models.find((m) => m.data.name === "Nexon")!.data.slug).toBe("nexon");
  });
  it("rebuilds a slug shared within one brand from the model name (pack lists Roadster X+ as roadster-x)", () => {
    const ola = [pb("bike", "Ola Electric", "ola-electric")];
    const out = planModels([pm("bike", "Ola Electric", "Roadster X", "roadster-x"), pm("bike", "Ola Electric", "Roadster X+", "roadster-x")], ola, planBrands(ola, db, logo));
    expect(out.map((m) => m.data.slug)).toEqual(["roadster-x", "roadster-x-plus"]);
  });
  it("refuses a plan whose slugs still collide instead of letting the DB drop a row", () => {
    const ola = [pb("bike", "Ola Electric", "ola-electric")];
    expect(() => planModels([pm("bike", "Ola Electric", "S1", "s1"), pm("bike", "Ola Electric", "S1", "s1")], ola, planBrands(ola, db, logo))).toThrow(/Slug "s1" would be used by both/);
  });
  it("records what the pack listed the model as, and the expected launch", () => {
    const sierra = models.find((m) => m.data.name === "Sierra")!.data;
    expect(sierra.dataSource).toBe(`${PACK_TAG}; listed as UPCOMING (Late 2026); fuel Petrol/CNG`);
    expect(sierra.summary).toBe("Tata Sierra: suv, Petrol/CNG. Expected launch: Late 2026.");
    expect(models.find((m) => m.data.name === "Nexon")!.data.dataSource).toContain("listed as LAUNCHED");
  });
  it("fails loudly on a model whose brand is not in the pack", () => {
    expect(() => planModels([pm("car", "Nope", "X", "x")], brands, plans)).toThrow(/unknown car brand "Nope"/);
  });
});

describe("pricing rules", () => {
  const states = [
    { code: "AP", name: "Andhra Pradesh" },
    { code: "JK", name: "Jammu and Kashmir" },
    { code: "AS", name: "Assam" },
    ...["AR", "MN", "ML", "MZ", "NL", "SK", "TR"].map((code) => ({ code, name: code })),
  ];

  it("resolves pack state names, including '&' and the shared North-East entry", () => {
    expect(stateCodesFor("Jammu & Kashmir", states)).toEqual(["JK"]);
    expect(stateCodesFor("North-East (others)", states)).toEqual(["AR", "MN", "ML", "MZ", "NL", "SK", "TR"]);
    expect(stateCodesFor("Atlantis", states)).toEqual([]);
  });

  it("converts pack slabs to fractions; a single open slab becomes a flat percent", () => {
    expect(slabCalc([[null, 12]])).toEqual({ type: "percent", base: "EX_SHOWROOM", rate: 0.12 });
    expect(slabCalc([[600000, 5], [1000000, 8.75], [null, 12.5]])).toEqual({
      type: "slab",
      base: "EX_SHOWROOM",
      mode: "WHOLE",
      slabs: [{ upTo: 600000, rate: 0.05 }, { upTo: 1000000, rate: 0.0875 }, { upTo: null, rate: 0.125 }],
    });
  });

  // Andhra Pradesh as in the pack (calibrated to real Kadapa quotes).
  const AP: PackState = { car: [[1000000, 13], [2000000, 17], [null, 18]], bike: [[null, 12]], fees_car: 8000, fees_bike: 2592, verified: "Calibrated to Kadapa quotes", notes: "Lifetime tax; +2% for second vehicle" };

  it("reproduces the pack's real Kadapa RTO quotes through this app's pricing engine", () => {
    const rules = planStateRules("Andhra Pradesh", AP, "AP");
    const rto = (vehicleType: "CAR" | "BIKE", exShowroom: number) => {
      const b: Bases = { exShowroomPaise: rupees(exShowroom), exShowroomExclGstPaise: null, invoicePaise: rupees(exShowroom), cc: null, kw: null, components: {} };
      let paise = 0;
      for (const component of ["ROAD_TAX", "REGISTRATION"] as const) {
        const r = rules.find((x) => x.component === component && x.vehicleType === vehicleType && x.fuels.length === 0)!;
        const out = evaluateCalc(r.calc as CalcSpec, b);
        if (!out.ok) throw new Error(out.reason);
        paise += out.amountPaise;
      }
      return Math.round(paise / 100);
    };
    expect(rto("CAR", 1032000)).toBe(183440); // README: car quote RTO ₹1,83,440
    expect(rto("BIKE", 137640)).toBe(19109); // README: bike quote RTO ₹19,109
  });

  it("builds schema-valid rules: fuel overrides, cess, fees and source", () => {
    const MP: PackState = { car: [[1000000, 8], [null, 10]], car_diesel: [[1000000, 9], [null, 11]], bike: [[null, 8]], cess: 5, fees_car: 6000, fees_bike: 1500 };
    const rules = planStateRules("Madhya Pradesh", MP, "MP");
    expect(rules.map((r) => `${r.component}/${r.vehicleType ?? "*"}/${r.fuels.join("+") || "any"}/p${r.priority}`)).toEqual([
      "ROAD_TAX/CAR/any/p10",
      "ROAD_TAX/BIKE/any/p10",
      "REGISTRATION/CAR/any/p10",
      "REGISTRATION/BIKE/any/p10",
      "ROAD_TAX/CAR/Diesel/p15",
      "CESS/*/any/p10",
    ]);
    expect(rules.find((r) => r.component === "CESS")!.calc).toEqual({ type: "percent_of_component", component: "ROAD_TAX", rate: 0.05 });
    expect(rules.every((r) => r.sourceTitle.startsWith(PACK_TAG) && r.stateCode === "MP")).toBe(true);
    expect(planStateRules("Andhra Pradesh", AP, "AP")[0]).toMatchObject({ sourceTitle: `${PACK_TAG}: Calibrated to Kadapa quotes`, label: "Andhra Pradesh car road tax (pack note: Lifetime tax; +2% for second vehicle)" });
  });

  it("adds a national FASTag rule for cars only when the pack has one", () => {
    expect(planNationalRules({ states: {}, fastag: 500 })).toMatchObject([{ component: "FASTAG", stateCode: null, vehicleType: "CAR", calc: { type: "fixed", amount: 500 } }]);
    expect(planNationalRules({ states: {} })).toEqual([]);
  });
});
