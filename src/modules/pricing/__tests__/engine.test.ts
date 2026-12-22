import { describe, expect, it } from "vitest";
import { calculateOnRoad } from "../engine";
import { insuranceZoneFor } from "../location-data";
import { evaluateCalc, marginalSlab, wholeSlab, rupees, type Bases } from "../rules/calc";
import { selectRules } from "../rules/select";
import type { CalculationInput, PricingRuleRecord } from "../types";

/** All rates here are TEST FIXTURES — not real government rates. */
const D = (s: string) => new Date(s);
let seq = 0;
function rule(p: Partial<PricingRuleRecord> & Pick<PricingRuleRecord, "component" | "calc">): PricingRuleRecord {
  return {
    id: p.id ?? `r${++seq}`,
    stateCode: "XX",
    vehicleType: "CAR",
    fuels: [],
    usage: "PRIVATE",
    conditions: {},
    label: null,
    effectiveFrom: D("2020-01-01"),
    effectiveTo: null,
    priority: 0,
    sourceTitle: "Test fixture",
    sourceUrl: null,
    notificationNo: null,
    isSample: false,
    status: "ACTIVE",
    verifiedAt: null,
    ...p,
  };
}

const insuranceData = (ratePct = 3): CalculationInput["insuranceData"] => ({
  quote: null,
  odRules: [
    {
      id: "od1",
      vehicleType: "CAR",
      stateCode: null,
      ccFrom: 0,
      ccTo: null,
      fuels: [],
      ratePct,
      depreciationPct: 0,
      includesTp: true,
      gstPct: 0,
      effectiveFrom: D("2020-01-01"),
      effectiveTo: null,
      source: "Test fixture",
      isSample: false,
    },
  ],
  tpRates: [],
  addonRates: [],
});

const baseRules = (): PricingRuleRecord[] => [
  rule({ id: "tax", component: "ROAD_TAX", calc: { type: "percent", base: "EX_SHOWROOM", rate: 0.1 } }),
  rule({ id: "reg", component: "REGISTRATION", calc: { type: "fixed", amount: 1000 } }),
  rule({ id: "tcs", component: "TCS", stateCode: null, vehicleType: null, conditions: { price_gt: 1_000_000 }, calc: { type: "percent", base: "EX_SHOWROOM", rate: 0.01 } }),
];

function input(over: Partial<CalculationInput> = {}): CalculationInput {
  return {
    vehicle: { variantId: "v1", type: "CAR", fuel: "Petrol", cc: 1200 },
    exShowroomPaise: rupees(800_000),
    exShowroomSource: { title: "Fixture", url: null, effectiveFrom: null, stateSpecific: false },
    location: { stateCode: "XX", rtoCode: "XX01" },
    usage: "PRIVATE",
    buyerType: "INDIVIDUAL",
    isFinanced: false,
    date: D("2026-06-01"),
    insurance: { type: "COMPREHENSIVE", addons: [] },
    accessories: [],
    offers: [],
    applyOffers: true,
    offerFlags: {},
    rules: baseRules(),
    insuranceData: insuranceData(),
    ...over,
  };
}

const bases = (exRupees: number, extra: Partial<Bases> = {}): Bases => ({
  exShowroomPaise: rupees(exRupees),
  exShowroomExclGstPaise: null,
  invoicePaise: rupees(exRupees),
  cc: 1200,
  kw: null,
  components: {},
  ...extra,
});

describe("calc types", () => {
  it("percent", () => {
    const r = evaluateCalc({ type: "percent", base: "EX_SHOWROOM", rate: 0.12 }, bases(500_000));
    expect(r).toMatchObject({ ok: true, amountPaise: rupees(60_000) });
  });
  it("fixed is in rupees", () => {
    expect(evaluateCalc({ type: "fixed", amount: 600 }, bases(1))).toMatchObject({ ok: true, amountPaise: 60_000 });
  });
  it("cc_slab and kw_slab pick the matching band; unknown size fails", () => {
    const slabs = [{ upTo: 150, amount: 300 }, { upTo: null, amount: 500 }];
    expect(evaluateCalc({ type: "cc_slab", slabs }, bases(1, { cc: 150 }))).toMatchObject({ amountPaise: rupees(300) });
    expect(evaluateCalc({ type: "cc_slab", slabs }, bases(1, { cc: 151 }))).toMatchObject({ amountPaise: rupees(500) });
    expect(evaluateCalc({ type: "kw_slab", slabs }, bases(1, { kw: null })).ok).toBe(false);
  });
  it("gvw_slab: fixed + per tonne (part tonne = whole tonne); unknown GVW fails", () => {
    const slabs = [{ upTo: 1000, amount: 8_000 }, { upTo: 3000, perStep: 6_500 }, { upTo: 16_200, amount: 100, perStep: 750 }, { upTo: null, amount: 6_560, perStep: 25, stepKg: 100, aboveKg: 16_200 }];
    const g = (gvwKg: number | null) => evaluateCalc({ type: "gvw_slab", slabs, period: "ANNUAL" }, bases(1, { gvwKg }));
    expect(g(1000)).toMatchObject({ amountPaise: rupees(8_000) });
    expect(g(2100)).toMatchObject({ amountPaise: rupees(3 * 6_500) });
    expect(g(16_200)).toMatchObject({ amountPaise: rupees(100 + 17 * 750) });
    expect(g(16_250)).toMatchObject({ amountPaise: rupees(6_560 + 25) });
    expect(g(null).ok).toBe(false);
  });
  it("percent_of_component needs the component first", () => {
    expect(evaluateCalc({ type: "percent_of_component", component: "ROAD_TAX", rate: 0.1 }, bases(1)).ok).toBe(false);
    expect(evaluateCalc({ type: "percent_of_component", component: "ROAD_TAX", rate: 0.1 }, bases(1, { components: { ROAD_TAX: 50_000 } }))).toMatchObject({ amountPaise: 5_000 });
  });
  it("EX_SHOWROOM_EXCL_GST without a GST rate is an error, not a guess", () => {
    expect(evaluateCalc({ type: "percent", base: "EX_SHOWROOM_EXCL_GST", rate: 0.1 }, bases(100)).ok).toBe(false);
  });
  it("exempt is zero", () => {
    expect(evaluateCalc({ type: "exempt" }, bases(1))).toMatchObject({ ok: true, amountPaise: 0 });
  });
});

describe("slabs", () => {
  const slabs = [{ upTo: 1_000_000, rate: 0.12 }, { upTo: null, rate: 0.14 }];
  it("whole slab: boundary ₹10,00,000 uses the lower rate, ₹10,00,001 the higher rate on everything", () => {
    expect(wholeSlab(rupees(1_000_000), slabs).amount).toBe(rupees(120_000));
    expect(wholeSlab(rupees(1_000_001), slabs).amount).toBe(Math.round(rupees(1_000_001) * 0.14));
  });
  it("marginal slab: only the part above ₹10 lakh is taxed at 14%", () => {
    // 10,00,000 × 12% + 2,00,000 × 14% = 1,20,000 + 28,000
    expect(marginalSlab(rupees(1_200_000), slabs)).toBe(rupees(148_000));
    expect(marginalSlab(rupees(1_000_000), slabs)).toBe(rupees(120_000));
  });
});

describe("TCS boundary", () => {
  it("exactly ₹10,00,000 → no TCS; ₹10,00,001 → 1%", () => {
    const at = calculateOnRoad(input({ exShowroomPaise: rupees(1_000_000) }));
    expect(at.tcsPaise).toBe(0);
    const above = calculateOnRoad(input({ exShowroomPaise: rupees(1_000_001) }));
    expect(above.tcsPaise).toBe(Math.round(rupees(1_000_001) * 0.01));
    expect(above.lines.find((l) => l.component === "TCS")?.refundable).toBe(true);
  });
});

describe("engine", () => {
  it("totals every component exactly once (₹8,00,000 car)", () => {
    const r = calculateOnRoad(input());
    // 8,00,000 + road tax 80,000 + registration 1,000 + insurance 3% = 24,000 → 9,05,000
    expect(r.status).toBe("ESTIMATE");
    expect(r.totalPaise).toBe(rupees(905_000));
    const comps = r.lines.map((l) => l.component);
    expect(new Set(comps).size).toBe(comps.length);
    expect(comps).toEqual(["EX_SHOWROOM", "ROAD_TAX", "REGISTRATION", "INSURANCE"]);
  });

  it("EV exemption beats the general rule via fuel + priority", () => {
    const rules = [...baseRules(), rule({ id: "ev", component: "ROAD_TAX", fuels: ["Electric"], priority: 10, calc: { type: "exempt" } })];
    const r = calculateOnRoad(input({ rules, vehicle: { variantId: "v", type: "CAR", fuel: "Electric", cc: 0 } }));
    const tax = r.lines.find((l) => l.component === "ROAD_TAX")!;
    expect(tax.amountPaise).toBe(0);
    expect(tax.ruleId).toBe("ev");
  });

  it("cess is computed on road tax, after it", () => {
    const rules = [...baseRules(), rule({ id: "cess", component: "CESS", calc: { type: "percent_of_component", component: "ROAD_TAX", rate: 0.1 } })];
    const r = calculateOnRoad(input({ rules }));
    expect(r.lines.find((l) => l.component === "CESS")?.amountPaise).toBe(rupees(8_000));
    expect(r.totalPaise).toBe(rupees(913_000));
  });

  it("conflicting rules (same component, same priority, same scope) → INCOMPLETE, never a guess", () => {
    const rules = [...baseRules(), rule({ id: "tax2", component: "ROAD_TAX", calc: { type: "percent", base: "EX_SHOWROOM", rate: 0.2 } })];
    const r = calculateOnRoad(input({ rules }));
    expect(r.status).toBe("INCOMPLETE");
    expect(r.totalPaise).toBeNull();
    expect(r.missing).toContain("ROAD_TAX");
    expect(r.errors.join(" ")).toMatch(/Conflicting/);
  });

  it("a state rule beats a national rule at the same priority", () => {
    const sel = selectRules(
      [rule({ id: "nat", stateCode: null, component: "REGISTRATION", calc: { type: "fixed", amount: 1 } }), rule({ id: "st", component: "REGISTRATION", calc: { type: "fixed", amount: 2 } })],
      { stateCode: "XX", vehicle: { variantId: "v", type: "CAR", fuel: "Petrol" }, exShowroomRupees: 1, usage: "PRIVATE", buyerType: "INDIVIDUAL", isFinanced: false, date: D("2026-01-01") }
    );
    expect(sel.chosen.REGISTRATION?.id).toBe("st");
    expect(sel.conflicts).toHaveLength(0);
  });

  it("missing mandatory rule for the state → INCOMPLETE with the missing list", () => {
    const r = calculateOnRoad(input({ location: { stateCode: "YY", rtoCode: null } }));
    expect(r.status).toBe("INCOMPLETE");
    expect(r.missing).toEqual(expect.arrayContaining(["ROAD_TAX", "REGISTRATION"]));
    expect(r.totalPaise).toBeNull();
    expect(r.lines[0].component).toBe("EX_SHOWROOM"); // known lines are still shown
  });

  it("missing insurance data → INCOMPLETE", () => {
    const r = calculateOnRoad(input({ insuranceData: { quote: null, odRules: [], tpRates: [], addonRates: [] } }));
    expect(r.missing).toContain("INSURANCE");
    expect(r.totalPaise).toBeNull();
  });

  it("effective dates: the rule in force on the calculation date is used", () => {
    const rules = [
      rule({ id: "old", component: "ROAD_TAX", effectiveTo: D("2026-04-01"), calc: { type: "percent", base: "EX_SHOWROOM", rate: 0.1 } }),
      rule({ id: "new", component: "ROAD_TAX", effectiveFrom: D("2026-04-01"), calc: { type: "percent", base: "EX_SHOWROOM", rate: 0.12 } }),
      ...baseRules().filter((r) => r.component !== "ROAD_TAX"),
    ];
    expect(calculateOnRoad(input({ rules, date: D("2026-03-31") })).lines.find((l) => l.component === "ROAD_TAX")?.ruleId).toBe("old");
    expect(calculateOnRoad(input({ rules, date: D("2026-04-01") })).lines.find((l) => l.component === "ROAD_TAX")?.ruleId).toBe("new");
  });

  it("DRAFT and RETIRED rules never apply", () => {
    const rules = baseRules().map((r) => (r.component === "ROAD_TAX" ? { ...r, status: "DRAFT" as const } : r));
    expect(calculateOnRoad(input({ rules })).missing).toContain("ROAD_TAX");
  });

  it("hypothecation applies only when financed", () => {
    const rules = [...baseRules(), rule({ id: "hyp", component: "HYPOTHECATION", conditions: { is_financed: true }, calc: { type: "fixed", amount: 1500 } })];
    expect(calculateOnRoad(input({ rules })).lines.some((l) => l.component === "HYPOTHECATION")).toBe(false);
    expect(calculateOnRoad(input({ rules, isFinanced: true })).lines.find((l) => l.component === "HYPOTHECATION")?.amountPaise).toBe(rupees(1500));
  });

  it("hypothecation is never charged on an unfinanced quote, even when the rule has no is_financed condition", () => {
    const rules = [...baseRules(), rule({ id: "hyp-open", component: "HYPOTHECATION", calc: { type: "fixed", amount: 1500 } })];
    const unfinanced = calculateOnRoad(input({ rules }));
    expect(unfinanced.lines.some((l) => l.component === "HYPOTHECATION")).toBe(false);
    expect(calculateOnRoad(input({ rules, isFinanced: true })).lines.find((l) => l.component === "HYPOTHECATION")?.amountPaise).toBe(rupees(1500));
  });

  it("offers: eligible only, single best non-stackable plus stackables", () => {
    const base = { validFrom: D("2026-01-01"), validTo: D("2026-12-31"), source: "Fixture", pct: null, eligibility: {} };
    const r = calculateOnRoad(
      input({
        offers: [
          { ...base, id: "a", type: "CASH", title: "Cash", amountPaise: rupees(10_000), stackable: false },
          { ...base, id: "b", type: "FESTIVAL", title: "Festival", amountPaise: rupees(15_000), stackable: false },
          { ...base, id: "c", type: "CORPORATE", title: "Corporate", amountPaise: rupees(5_000), stackable: true },
          { ...base, id: "d", type: "EXCHANGE", title: "Exchange", amountPaise: rupees(20_000), stackable: true, eligibility: { requires_exchange: true } },
        ],
      })
    );
    expect(r.discountsPaise).toBe(rupees(20_000)); // festival 15k + corporate 5k
    expect(r.ineligibleOffers.map((o) => o.id)).toEqual(["d"]);
    expect(r.totalPaise).toBe(rupees(905_000 - 20_000));
  });

  it("offers: pct is percent points (5 = 5% of ex-showroom)", () => {
    const base = { validFrom: D("2026-01-01"), validTo: D("2026-12-31"), source: "Fixture", amountPaise: null, eligibility: {}, stackable: false };
    const r = calculateOnRoad(
      input({
        offers: [{ ...base, id: "pct", type: "CASH", title: "5% cash", pct: 5 }],
      }),
    );
    expect(r.discountsPaise).toBe(rupees(40_000)); // 5% of ₹8L fixture ex-showroom
  });

  it("sample rules flag the result", () => {
    const rules = baseRules().map((r) => ({ ...r, isSample: true }));
    expect(calculateOnRoad(input({ rules })).usesSampleData).toBe(true);
  });

  it("third-party only is unavailable when only a combined estimate exists", () => {
    const r = calculateOnRoad(input({ insurance: { type: "THIRD_PARTY", addons: [] } }));
    expect(r.missing).toContain("INSURANCE");
  });

  it("add-ons without a configured rate are reported, not priced", () => {
    const r = calculateOnRoad(input({ insurance: { type: "COMPREHENSIVE", addons: ["ZERO_DEP"] } }));
    expect(r.unavailableAddons).toEqual(["Zero depreciation"]);
    expect(r.totalPaise).toBe(rupees(905_000));
  });

  it("colour priceDelta adjusts ex-showroom before road tax, insurance IDV, and TCS boundary", () => {
    const r = calculateOnRoad(
      input({
        exShowroomPaise: rupees(995_000),
        exShowroomDeltaPaise: rupees(15_000),
        exShowroomDeltaLabel: "Dual-tone Red",
      })
    );
    // Effective ex-showroom = 10,10,000 (> 10L → triggers 1% TCS = 10,100)
    // Road tax 10% = 1,01,000; Reg = 1,000; Insurance 3% = 30,300
    const exLine = r.lines.find((l) => l.component === "EX_SHOWROOM")!;
    expect(exLine.amountPaise).toBe(rupees(1_010_000));
    expect(exLine.label).toContain("Dual-tone Red");
    expect(exLine.details).toHaveLength(2);
    expect(r.tcsPaise).toBe(rupees(10_100));
    expect(r.totalPaise).toBe(rupees(1_010_000 + 101_000 + 1_000 + 30_300 + 10_100));
  });

  it("RTO-specific rule beats state-wide rule at equal priority", () => {
    const rules = [
      ...baseRules(),
      rule({ id: "rto-extra", component: "OTHER", stateCode: "XX", conditions: { rto_codes: ["XX01"] }, calc: { type: "fixed", amount: 5_000 } }),
      rule({ id: "state-extra", component: "OTHER", stateCode: "XX", calc: { type: "fixed", amount: 1_000 } }),
    ];
    expect(calculateOnRoad(input({ rules, location: { stateCode: "XX", rtoCode: "XX01" } })).lines.find((l) => l.component === "OTHER")?.amountPaise).toBe(rupees(5_000));
    expect(calculateOnRoad(input({ rules, location: { stateCode: "XX", rtoCode: "XX02" } })).lines.find((l) => l.component === "OTHER")?.amountPaise).toBe(rupees(1_000));
  });

  it("weight and length conditions filter accurately", () => {
    const rules = [
      ...baseRules().filter((r) => r.component !== "ROAD_TAX"),
      rule({ id: "sub4m", component: "ROAD_TAX", conditions: { length_max_mm: 3999, weight_max: 1500 }, calc: { type: "percent", base: "EX_SHOWROOM", rate: 0.08 } }),
      rule({ id: "big", component: "ROAD_TAX", conditions: { length_min_mm: 4000 }, calc: { type: "percent", base: "EX_SHOWROOM", rate: 0.14 } }),
    ];
    const small = calculateOnRoad(input({ rules, vehicle: { variantId: "v1", type: "CAR", fuel: "Petrol", cc: 1197, lengthMm: 3995, weightKg: 1100 } }));
    const big = calculateOnRoad(input({ rules, vehicle: { variantId: "v1", type: "CAR", fuel: "Petrol", cc: 1498, lengthMm: 4300, weightKg: 1350 } }));
    expect(small.lines.find((l) => l.component === "ROAD_TAX")?.ruleId).toBe("sub4m");
    expect(big.lines.find((l) => l.component === "ROAD_TAX")?.ruleId).toBe("big");
  });

  it("BH-series ignores state lifetime road tax and uses BH rules on ex-showroom excl GST", () => {
    const rules = [
      ...baseRules(),
      rule({
        id: "bh-tax",
        component: "ROAD_TAX",
        stateCode: null,
        conditions: { registration_type: ["BH"], price_max: 1_000_000 },
        calc: { type: "percent", base: "EX_SHOWROOM_EXCL_GST", rate: 0.08 },
      }),
    ];
    const bh = calculateOnRoad(
      input({
        rules,
        registrationType: "BH",
        exShowroomPaise: rupees(640_000),
        vehicle: { variantId: "v1", type: "CAR", fuel: "Petrol", cc: 1197, gstRatePct: 28 },
      })
    );
    // 6,40,000 / 1.28 = 5,00,000 excl GST -> 8% = 40,000
    expect(bh.status).toBe("ESTIMATE");
    expect(bh.lines.find((l) => l.component === "ROAD_TAX")?.amountPaise).toBe(rupees(40_000));

    // Without a BH rule, BH mode reports INCOMPLETE instead of falling back to state lifetime tax
    const noBhRule = calculateOnRoad(input({ registrationType: "BH" }));
    expect(noBhRule.status).toBe("INCOMPLETE");
    expect(noBhRule.missing).toContain("ROAD_TAX");
  });

  it("insurance Zone A vs Zone B selection prefers zone-matched OD rule", () => {
    expect(insuranceZoneFor({ stateCode: "MH", citySlug: "mumbai", rtoCode: "MH01" })).toBe("A");
    expect(insuranceZoneFor({ stateCode: "AP", citySlug: "kadapa", rtoCode: "AP04" })).toBe("B");
    const insData = {
      quote: null,
      odRules: [
        { id: "zone-b", vehicleType: "CAR" as const, stateCode: null, zone: "B", ccFrom: 0, ccTo: null, fuels: [], ratePct: 3.0, depreciationPct: 0, includesTp: true, gstPct: 0, effectiveFrom: D("2020-01-01"), effectiveTo: null, source: "Zone B", isSample: false },
        { id: "zone-a", vehicleType: "CAR" as const, stateCode: null, zone: "A", ccFrom: 0, ccTo: null, fuels: [], ratePct: 3.5, depreciationPct: 0, includesTp: true, gstPct: 0, effectiveFrom: D("2020-01-01"), effectiveTo: null, source: "Zone A", isSample: false },
      ],
      tpRates: [],
      addonRates: [],
    };
    const rA = calculateOnRoad(input({ insuranceData: insData, location: { stateCode: "XX", rtoCode: "MH01", insuranceZone: "A" } }));
    const rB = calculateOnRoad(input({ insuranceData: insData, location: { stateCode: "XX", rtoCode: "AP04", insuranceZone: "B" } }));
    expect(rA.lines.find((l) => l.component === "INSURANCE")?.amountPaise).toBe(rupees(28_000));
    expect(rB.lines.find((l) => l.component === "INSURANCE")?.amountPaise).toBe(rupees(24_000));
  });

  it("EV insurance OD rules match kW bands when configured", () => {
    const insData = {
      quote: null,
      odRules: [
        { id: "ev-low", vehicleType: "BIKE" as const, stateCode: null, zone: "ALL", ccFrom: 0, ccTo: null, kwFrom: 0, kwTo: 5, fuels: ["Electric"], ratePct: 2.0, depreciationPct: 0, includesTp: true, gstPct: 0, effectiveFrom: D("2020-01-01"), effectiveTo: null, source: "EV <=5kW", isSample: false },
        { id: "ev-high", vehicleType: "BIKE" as const, stateCode: null, zone: "ALL", ccFrom: 0, ccTo: null, kwFrom: 5.01, kwTo: null, fuels: ["Electric"], ratePct: 3.5, depreciationPct: 0, includesTp: true, gstPct: 0, effectiveFrom: D("2020-01-01"), effectiveTo: null, source: "EV >5kW", isSample: false },
      ],
      tpRates: [],
      addonRates: [],
    };
    const low = calculateOnRoad(input({ insuranceData: insData, exShowroomPaise: rupees(100_000), vehicle: { variantId: "ev1", type: "BIKE", fuel: "Electric", cc: 0, kw: 4 } }));
    const high = calculateOnRoad(input({ insuranceData: insData, exShowroomPaise: rupees(100_000), vehicle: { variantId: "ev2", type: "BIKE", fuel: "Electric", cc: 0, kw: 8 } }));
    expect(low.lines.find((l) => l.component === "INSURANCE")?.amountPaise).toBe(rupees(2_000));
    expect(high.lines.find((l) => l.component === "INSURANCE")?.amountPaise).toBe(rupees(3_500));
  });
});
