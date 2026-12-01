import { describe, expect, it } from "vitest";
import { computeModelPriceRange, quoteBreakup, type PricingCtx } from "../queries";
import { rupees } from "@/modules/pricing/rules/calc";
import { isBaselineQuoteRequest, type CalculateRequest } from "@/modules/pricing/server/calculate";
import type { PricingRuleRecord } from "@/modules/pricing/types";

const D = (s: string) => new Date(s);

function makeCtx(rules: PricingRuleRecord[], exShowroom: PricingCtx["ds"]["exShowroom"] = []): PricingCtx {
  return {
    loc: { stateCode: "KA", stateName: "Karnataka", city: { id: "c1", name: "Bengaluru", slug: "bangalore" }, pin: null, rto: null },
    ds: {
      version: "test",
      rules,
      insurance: {
        odRules: [
          {
            id: "od1",
            vehicleType: "CAR",
            stateCode: null,
            ccFrom: 0,
            ccTo: null,
            fuels: [],
            ratePct: 3,
            depreciationPct: 0,
            includesTp: false,
            gstPct: 0,
            effectiveFrom: D("2020-01-01"),
            effectiveTo: null,
            source: "Test",
            isSample: false,
          },
          {
            id: "od-bike",
            vehicleType: "BIKE",
            stateCode: null,
            ccFrom: 0,
            ccTo: null,
            fuels: [],
            ratePct: 3,
            depreciationPct: 0,
            includesTp: false,
            gstPct: 0,
            effectiveFrom: D("2020-01-01"),
            effectiveTo: null,
            source: "Test",
            isSample: false,
          },
        ],
        tpRates: [
          {
            id: "tp-cc-small",
            vehicleType: "CAR",
            unit: "CC",
            rangeFrom: 0,
            rangeTo: 1200,
            termYears: 3,
            premiumPaise: rupees(3_000),
            effectiveFrom: D("2020-01-01"),
            effectiveTo: null,
            source: "Test",
          },
          {
            id: "tp-cc-big",
            vehicleType: "CAR",
            unit: "CC",
            rangeFrom: 1201,
            rangeTo: null,
            termYears: 3,
            premiumPaise: rupees(10_000),
            effectiveFrom: D("2020-01-01"),
            effectiveTo: null,
            source: "Test",
          },
          {
            id: "tp-ev",
            vehicleType: "BIKE",
            unit: "KW",
            rangeFrom: 1,
            rangeTo: 10,
            termYears: 5,
            premiumPaise: rupees(2_500),
            effectiveFrom: D("2020-01-01"),
            effectiveTo: null,
            source: "Test",
          },
        ],
        addonRates: [],
      },
      exShowroom,
      offers: [],
    },
  };
}

const baseRule = (over: Partial<PricingRuleRecord> & Pick<PricingRuleRecord, "component" | "calc">): PricingRuleRecord => ({
  id: `r-${over.component}-${Math.random()}`,
  stateCode: "KA",
  vehicleType: "CAR",
  fuels: [],
  usage: "PRIVATE",
  conditions: {},
  label: null,
  effectiveFrom: D("2020-01-01"),
  effectiveTo: null,
  priority: 0,
  sourceTitle: "Test",
  sourceUrl: null,
  notificationNo: null,
  isSample: false,
  status: "ACTIVE",
  verifiedAt: null,
  ...over,
});

describe("pricing wiring", () => {
  it("prices each variant using its own specs instead of copying base variant cc onto top variant", () => {
    const ctx = makeCtx([
      baseRule({ id: "rt-small", component: "ROAD_TAX", conditions: { cc_max: 1200 }, calc: { type: "percent", base: "EX_SHOWROOM", rate: 0.1 } }),
      baseRule({ id: "rt-big", component: "ROAD_TAX", conditions: { cc_min: 1201 }, calc: { type: "percent", base: "EX_SHOWROOM", rate: 0.2 } }),
      baseRule({ id: "reg", component: "REGISTRATION", calc: { type: "fixed", amount: 1_000 } }),
    ]);

    const variants = [
      { id: "v-base", exShowroomPrice: 800_000, fuel: "Petrol", specs: { engineCc: 1197, seating: 5 } },
      { id: "v-top", exShowroomPrice: 1_200_000, fuel: "Diesel", specs: { engineCc: 1493, seating: 5 } },
    ];

    const range = computeModelPriceRange(variants, "CAR", "KA", ctx, {
      modelId: "m1",
      cc: 1197,
      seating: 5,
      bodyType: "SUV",
    });

    // Base: 8,00,000 + 80,000 (10%) + 1,000 + (24,000 + 3,000) = 9,08,000
    expect(range?.onRoadMin).toBe(908_000);
    // Top: 12,00,000 + 2,40,000 (20%) + 1,000 + (36,000 + 10,000) = 14,87,000 (would be wrong if 1197cc was reused)
    expect(range?.onRoadMax).toBe(1_487_000);
  });

  it("propagates motorKw and gstRatePct through quoteBreakup for EVs", () => {
    const ctx = makeCtx([
      baseRule({ id: "ev-tax", component: "ROAD_TAX", vehicleType: "BIKE", calc: { type: "kw_slab", slabs: [{ upTo: 5, amount: 1_000 }, { upTo: null, amount: 4_000 }] } }),
      baseRule({ id: "ev-reg", component: "REGISTRATION", vehicleType: "BIKE", calc: { type: "percent", base: "EX_SHOWROOM_EXCL_GST", rate: 0.01 } }),
    ]);

    const b = quoteBreakup(
      ctx,
      { id: "v-ev", exShowroomPrice: 105_000, fuel: "Electric", specs: { motorKw: 4, gstRatePct: 5 } },
      "BIKE",
      "KA",
      { modelId: "m-ev" }
    );

    expect(b.status).toBe("ESTIMATE");
    expect(b.rto).toBe(1_000);
    // 1,05,000 / 1.05 = 1,00,000 excl GST -> 1% = 1,000
    expect(b.otherFees).toBe(1_000);
    // TP 5-yr kW band = 2,500; OD 3% of 1,05,000 = 3,150 -> 5,650
    expect(b.insurance).toBe(5_650);
    expect(b.onRoadTotal).toBe(112_650);
  });

  it("uses state-specific ExShowroomPrice when computing model price range", () => {
    const ctx = makeCtx(
      [
        baseRule({ component: "ROAD_TAX", calc: { type: "percent", base: "EX_SHOWROOM", rate: 0.1 } }),
        baseRule({ component: "REGISTRATION", calc: { type: "fixed", amount: 1_000 } }),
      ],
      [
        { variantId: "v1", stateCode: "KA", cityId: null, pricePaise: rupees(850_000), effectiveFrom: D("2020-01-01"), effectiveTo: null, source: "OEM KA", sourceUrl: null },
        { variantId: "v1", stateCode: "KA", cityId: "c-mysore", pricePaise: rupees(860_000), effectiveFrom: D("2020-01-01"), effectiveTo: null, source: "OEM Mysuru", sourceUrl: null },
      ]
    );

    const stateRange = computeModelPriceRange(
      [{ id: "v1", exShowroomPrice: 800_000, fuel: "Petrol", specs: { engineCc: 1197 } }],
      "CAR",
      "KA",
      ctx,
      { modelId: "m1" }
    );
    expect(stateRange?.exMin).toBe(850_000);
    expect(stateRange?.exMax).toBe(850_000);

    const cityRange = computeModelPriceRange(
      [{ id: "v1", exShowroomPrice: 800_000, fuel: "Petrol", specs: { engineCc: 1197 } }],
      "CAR",
      "KA",
      ctx,
      { modelId: "m1", cityId: "c-mysore" }
    );
    expect(cityRange?.exMin).toBe(860_000);
    expect(cityRange?.exMax).toBe(860_000);
  });

  it("applies dealer-confirmed override only for baseline configuration", () => {
    const baseReq: CalculateRequest = {
      vehicle_variant_id: "v1",
      registration_location: { state_code: "MH", rto_code: "MH01" },
      usage: "PRIVATE",
      buyer_type: "INDIVIDUAL",
      registration_type: "STATE",
      insurance: { type: "COMPREHENSIVE", addons: [] },
      accessories: [],
      apply_offers: true,
      offer_flags: {},
      is_financed: false,
      snapshot: false,
      save_to_account: false,
    };
    expect(isBaselineQuoteRequest(baseReq, 0)).toBe(true);
    expect(isBaselineQuoteRequest(baseReq, 1_500_000)).toBe(false);
    expect(isBaselineQuoteRequest({ ...baseReq, is_financed: true }, 0)).toBe(false);
    expect(isBaselineQuoteRequest({ ...baseReq, insurance: { type: "THIRD_PARTY", addons: [] } }, 0)).toBe(false);
    expect(isBaselineQuoteRequest({ ...baseReq, insurance: { type: "COMPREHENSIVE", addons: ["ZERO_DEP"] } }, 0)).toBe(false);
    expect(isBaselineQuoteRequest({ ...baseReq, accessories: ["acc1"] }, 0)).toBe(false);
    expect(isBaselineQuoteRequest({ ...baseReq, offer_flags: { exchange: true } }, 0)).toBe(false);
  });
});
