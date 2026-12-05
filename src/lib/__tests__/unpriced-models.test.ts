import { describe, expect, it } from "vitest";
import { packDataSource, packListedFuels, packListedStatus } from "@/modules/catalog/pack-meta";
import { passesBudget, sortByPrice } from "../listing-filters";
import { toVehicleCard, type PricingCtx } from "../queries";
import type { CatalogModel } from "../catalog";

describe("data-pack line", () => {
  it("round-trips what the importer writes", () => {
    const line = packDataSource({ upcoming: true, expectedLaunch: "Mar 2027", fuel: "Petrol/CNG" });
    expect(line).toBe("Sorts Vahan data pack (Nov 2026); listed as UPCOMING (Mar 2027); fuel Petrol/CNG");
    expect(packListedStatus(line)).toBe("UPCOMING");
    expect(packListedFuels(line)).toEqual(["Petrol", "CNG"]);
  });

  it("reads LAUNCHED, unknown fuel and non-pack sources safely", () => {
    expect(packListedStatus("Sorts Vahan data pack (Nov 2026); listed as LAUNCHED; fuel Electric")).toBe("LAUNCHED");
    expect(packListedFuels(packDataSource({ upcoming: false, fuel: "" }))).toEqual([]);
    expect(packListedStatus("Official Manufacturer Brochure")).toBeNull();
    expect(packListedFuels(null)).toEqual([]);
  });
});

describe("listing budget + price sort with unpriced models", () => {
  const priced = (onRoadMin: number, exMin = onRoadMin * 0.9) => ({ priced: true, onRoadMin, exMin });
  const unpriced = { priced: false, onRoadMin: 0, exMin: 0 };
  const any = { maxBudget: 1_500_000, sliderMax: 1_500_000, exRange: null };

  it('keeps unpriced models when the budget is "Any"', () => {
    expect(passesBudget(unpriced, any)).toBe(true);
    expect(passesBudget(priced(90_000), any)).toBe(true);
  });

  it("excludes unpriced models once a budget is set (slider or URL range)", () => {
    expect(passesBudget(unpriced, { ...any, maxBudget: 100_000 })).toBe(false);
    expect(passesBudget(priced(90_000), { ...any, maxBudget: 100_000 })).toBe(true);
    expect(passesBudget(priced(120_000), { ...any, maxBudget: 100_000 })).toBe(false);
    // "Under ₹1 lakh" from the home card is 0–100000: ₹0 must not count as "under"
    expect(passesBudget(unpriced, { ...any, exRange: [0, 100_000] })).toBe(false);
    expect(passesBudget(priced(95_000, 85_000), { ...any, exRange: [0, 100_000] })).toBe(true);
  });

  it("sorts by price with unpriced models last in both directions", () => {
    const list = [
      { id: "u1", ...unpriced },
      { id: "b", ...priced(200) },
      { id: "u2", ...unpriced },
      { id: "a", ...priced(100) },
    ];
    expect(sortByPrice(list, "asc").map((x) => x.id)).toEqual(["a", "b", "u1", "u2"]);
    expect(sortByPrice(list, "desc").map((x) => x.id)).toEqual(["b", "a", "u1", "u2"]);
  });
});

describe("card for a published model without variants", () => {
  const model = (over: Partial<CatalogModel> = {}): CatalogModel => ({
    id: "m1",
    brandId: "b1",
    name: "Nexon",
    slug: "nexon",
    type: "CAR",
    bodyType: "Compact SUV",
    segment: "Compact SUV",
    status: "LAUNCHED",
    heroFeatured: false,
    popularity: 50,
    expertScore: null,
    isSample: false,
    expectedPriceMin: null,
    expectedPriceMax: null,
    launchDateMs: null,
    createdAtMs: 0,
    updatedAtMs: 0,
    brand: { name: "Tata", slug: "tata", logo: "/brand-logos/cars/tata.png" },
    image: "",
    variants: [],
    fuels: ["Petrol", "Diesel", "CNG"],
    transmissions: [],
    baseFuel: null,
    baseTransmission: null,
    baseSpecs: {},
    seating: null,
    ...over,
  });
  const city = { name: "Hyderabad", stateCode: "TG" };
  const ctx = {} as PricingCtx; // never read: no variants → no pricing

  it('is "Price coming soon" (NONE) with the brand logo and the listed fuels, not a guessed Petrol', () => {
    const card = toVehicleCard(model(), city, ctx);
    expect(card).toMatchObject({ priceBasis: "NONE", onRoadMin: 0, exMin: 0, brandLogo: "/brand-logos/cars/tata.png", image: "", fuel: "Petrol / Diesel / CNG" });
  });

  it("keeps the expected price for an upcoming model that has one", () => {
    expect(toVehicleCard(model({ status: "UPCOMING", expectedPriceMin: 800_000, expectedPriceMax: 1_200_000 }), city, ctx)).toMatchObject({ priceBasis: "EXPECTED", onRoadMin: 800_000 });
  });

  it("shows no fuel at all when nothing is known", () => {
    expect(toVehicleCard(model({ fuels: [] }), city, ctx).fuel).toBe("");
  });
});

describe("planPublish", () => {
  const row = (id: string, over: Partial<import("@/modules/catalog/publish").PublishCandidate> = {}) => ({
    id,
    name: id,
    status: "DRAFT",
    deletedAt: null,
    dataSource: "Sorts Vahan data pack (Nov 2026); listed as LAUNCHED; fuel Petrol",
    brandName: "Tata",
    ...over,
  });

  it("publishes drafts with the status the pack listed, skips everything else, de-duplicates ids", async () => {
    const { planPublish } = await import("@/modules/catalog/publish");
    const plan = planPublish(
      ["a", "b", "c", "d", "missing", "a"],
      [
        row("a"),
        row("b", { dataSource: "Sorts Vahan data pack (Nov 2026); listed as UPCOMING (Mar 2027); fuel Electric" }),
        row("c", { status: "LAUNCHED" }),
        row("d", { deletedAt: new Date() }),
      ],
    );
    expect(plan.publish).toEqual([
      { id: "a", name: "Tata a", target: "LAUNCHED" },
      { id: "b", name: "Tata b", target: "UPCOMING" },
    ]);
    expect(plan.skipped.map((s) => [s.id, s.reason])).toEqual([
      ["c", "already LAUNCHED"],
      ["d", "deleted"],
      ["missing", "not found"],
    ]);
  });

  it("defaults to LAUNCHED for drafts that didn't come from the pack", async () => {
    const { planPublish } = await import("@/modules/catalog/publish");
    expect(planPublish(["x"], [row("x", { dataSource: "Official Manufacturer Brochure" })]).publish[0].target).toBe("LAUNCHED");
  });
});
