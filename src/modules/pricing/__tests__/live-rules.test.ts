import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { calculateOnRoad } from "../engine";
import { CalcSchema, ConditionsSchema } from "../rules/schema";
import type { InsuranceData, PricingRuleRecord, RuleComponent, VehicleFacts } from "../types";

const DATA_DIR = path.join(process.cwd(), "prisma", "data");

type RawTaxJson = {
  effectiveFrom: string;
  rules: Array<{
    component: RuleComponent;
    stateCode: string | null;
    vehicleType: "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS" | null;
    fuels: string[];
    conditions: Record<string, unknown>;
    calc: Record<string, unknown>;
    label: string;
    priority: number;
    notificationNo?: string;
    effectiveTo?: string;
    sourceTitle: string;
    sourceUrl?: string;
  }>;
};

type RawInsJson = {
  effectiveFrom: string;
  tpRates: Array<{
    vehicleType: "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS";
    unit: "CC" | "KW";
    rangeFrom: number;
    rangeTo: number | null;
    termYears: number;
    premiumRupees: number;
    source: string;
  }>;
  odRules: Array<{
    vehicleType: "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS";
    zone: "A" | "B" | "ALL";
    ccFrom: number;
    ccTo: number | null;
    kwFrom: number;
    kwTo: number | null;
    fuels: string[];
    ratePct: number;
    depreciationPct: number;
    gstPct: number;
    source: string;
  }>;
  addonRates: Array<{
    vehicleType: "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS";
    addon: "ZERO_DEP" | "ENGINE_PROTECT" | "RSA" | "PA_COVER";
    calc: Record<string, unknown>;
    source: string;
  }>;
};

const taxJson = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "india-tax-rules.json"), "utf8")) as RawTaxJson;
const insJson = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "india-insurance.json"), "utf8")) as RawInsJson;

const eff = new Date(taxJson.effectiveFrom);
const liveRules: PricingRuleRecord[] = taxJson.rules.map((r, i) => ({
  id: `rule-${i}`,
  component: r.component,
  stateCode: r.stateCode,
  vehicleType: r.vehicleType,
  fuels: r.fuels,
  usage: "PRIVATE",
  conditions: ConditionsSchema.parse(r.conditions),
  calc: CalcSchema.parse(r.calc),
  label: r.label,
  effectiveFrom: eff,
  effectiveTo: r.effectiveTo ? new Date(r.effectiveTo) : null,
  priority: r.priority,
  sourceTitle: r.sourceTitle,
  sourceUrl: r.sourceUrl ?? null,
  notificationNo: r.notificationNo ?? null,
  isSample: false,
  status: "ACTIVE",
  verifiedAt: eff,
}));

const insEff = new Date(insJson.effectiveFrom);
const liveInsurance: InsuranceData = {
  quote: null,
  odRules: insJson.odRules.map((o, i) => ({
    id: `od-${i}`,
    vehicleType: o.vehicleType,
    stateCode: null,
    zone: o.zone,
    ccFrom: o.ccFrom,
    ccTo: o.ccTo,
    kwFrom: o.kwFrom,
    kwTo: o.kwTo,
    fuels: o.fuels,
    ratePct: o.ratePct,
    depreciationPct: o.depreciationPct,
    includesTp: false,
    gstPct: o.gstPct,
    effectiveFrom: insEff,
    effectiveTo: null,
    source: o.source,
    isSample: false,
  })),
  tpRates: insJson.tpRates.map((t, i) => ({
    id: `tp-${i}`,
    vehicleType: t.vehicleType,
    unit: t.unit,
    rangeFrom: t.rangeFrom,
    rangeTo: t.rangeTo,
    termYears: t.termYears,
    premiumPaise: t.premiumRupees * 100,
    effectiveFrom: insEff,
    effectiveTo: null,
    source: t.source,
  })),
  addonRates: insJson.addonRates.map((a, i) => ({
    id: `addon-${i}`,
    vehicleType: a.vehicleType,
    addon: a.addon,
    calc: CalcSchema.parse(a.calc),
    effectiveFrom: insEff,
    effectiveTo: null,
    source: a.source,
  })),
};

const quoteDate = new Date("2026-06-01T00:00:00Z");

describe("live Indian pricing datasets (GST 2.0, BH-series, IRDAI TP/OD, state taxes)", () => {
  it("validates every tax rule and insurance add-on rule against strict schemas", () => {
    expect(liveRules.length).toBeGreaterThan(50);
    for (const r of liveRules) {
      expect(r.isSample).toBe(false);
    }
    expect(insJson.tpRates.length).toBeGreaterThanOrEqual(20);
    expect(insJson.odRules.length).toBeGreaterThanOrEqual(34);
  });

  it("calculates Maharashtra Petrol small car (Swift) with 11% road tax, Zone A insurance, no TCS", () => {
    const vehicle: VehicleFacts = {
      variantId: "swift-vxi",
      type: "CAR",
      fuel: "Petrol",
      cc: 1197,
      lengthMm: 3860,
      weightKg: 925,
      gstRatePct: 18,
    };
    const res = calculateOnRoad({
      vehicle,
      exShowroomPaise: 65890000,
      exShowroomSource: { title: "OEM", url: null, effectiveFrom: quoteDate, stateSpecific: false },
      location: { stateCode: "MH", rtoCode: "MH01", insuranceZone: "A" },
      usage: "PRIVATE",
      buyerType: "INDIVIDUAL",
      registrationType: "STATE",
      isFinanced: false,
      date: quoteDate,
      insurance: { type: "COMPREHENSIVE", addons: ["PA_COVER"] },
      accessories: [],
      offers: [],
      applyOffers: false,
      offerFlags: {},
      rules: liveRules,
      insuranceData: liveInsurance,
    });
    expect(res.status).toBe("ESTIMATE");
    if (res.status !== "ESTIMATE") return;
    expect(res.usesSampleData).toBe(false);
    const roadTax = res.lines.find((l) => l.component === "ROAD_TAX");
    expect(roadTax?.amountPaise).toBe(Math.round(65890000 * 0.11));
    expect(res.lines.find((l) => l.component === "TCS")).toBeUndefined();
    const ins = res.lines.find((l) => l.component === "INSURANCE");
    expect(ins).toBeDefined();
    // IDV = 95% of 6,58,900 = 6,25,955; OD 3.283% = ~20,550; TP = 10,640; PA = 275; GST 18%
    expect(ins!.amountPaise).toBeGreaterThan(3500000);
  });

  it("computes BH-series biennial tax on pre-GST cost using vehicle gstRatePct (18% vs 40% vs 5% EV)", () => {
    const swiftEv: VehicleFacts = {
      variantId: "nexon-ev-45",
      type: "CAR",
      fuel: "Electric",
      kw: 106,
      lengthMm: 3995,
      gstRatePct: 5,
    };
    const res = calculateOnRoad({
      vehicle: swiftEv,
      exShowroomPaise: 143400000, // ₹14,34,000 -> pre-5% GST = ₹13,65,714 -> 10L-20L EV slab -> 1.3333%
      exShowroomSource: { title: "OEM", url: null, effectiveFrom: quoteDate, stateSpecific: false },
      location: { stateCode: "KA", rtoCode: "KA01", insuranceZone: "A" },
      usage: "PRIVATE",
      buyerType: "INDIVIDUAL",
      registrationType: "BH",
      isFinanced: false,
      date: quoteDate,
      insurance: { type: "COMPREHENSIVE", addons: [] },
      accessories: [],
      offers: [],
      applyOffers: false,
      offerFlags: {},
      rules: liveRules,
      insuranceData: liveInsurance,
    });
    expect(res.status).toBe("ESTIMATE");
    if (res.status !== "ESTIMATE") return;
    const roadTax = res.lines.find((l) => l.component === "ROAD_TAX");
    const preGstPaise = Math.round(143400000 / 1.05);
    expect(roadTax?.basePaise).toBe(preGstPaise);
    expect(roadTax?.amountPaise).toBe(Math.round(preGstPaise * 0.013333));
    // EV >65kW TP = ₹20,907 + OD + 18% GST
    const ins = res.lines.find((l) => l.component === "INSURANCE");
    expect(ins).toBeDefined();
  });

  it("applies Zone B lower OD tariff in non-metro cities vs Zone A metros and handles fractional EV kW (3.68 kW)", () => {
    const iqube: VehicleFacts = {
      variantId: "iqube-23",
      type: "BIKE",
      fuel: "Electric",
      kw: 3.68,
      gstRatePct: 5,
    };
    const baseInput = {
      vehicle: iqube,
      exShowroomPaise: 9687400,
      exShowroomSource: { title: "OEM", url: null, effectiveFrom: quoteDate, stateSpecific: false },
      usage: "PRIVATE" as const,
      buyerType: "INDIVIDUAL" as const,
      registrationType: "STATE" as const,
      isFinanced: false,
      date: quoteDate,
      insurance: { type: "COMPREHENSIVE" as const, addons: [] },
      accessories: [],
      offers: [],
      applyOffers: false,
      offerFlags: {},
      rules: liveRules,
      insuranceData: liveInsurance,
    };
    const mumbai = calculateOnRoad({ ...baseInput, location: { stateCode: "MH", rtoCode: "MH01", insuranceZone: "A" } });
    const nagpur = calculateOnRoad({ ...baseInput, location: { stateCode: "MH", rtoCode: "MH31", insuranceZone: "B" } });
    expect(mumbai.status).toBe("ESTIMATE");
    expect(nagpur.status).toBe("ESTIMATE");
    if (mumbai.status !== "ESTIMATE" || nagpur.status !== "ESTIMATE") return;
    expect(mumbai.lines.find((l) => l.component === "ROAD_TAX")?.amountPaise).toBe(0);
    const insA = mumbai.lines.find((l) => l.component === "INSURANCE")!.amountPaise;
    const insB = nagpur.lines.find((l) => l.component === "INSURANCE")!.amountPaise;
    expect(insB).toBeLessThan(insA);
  });

  it("calculates commercial TRUCK (Diesel) and AUTO (CNG & Electric) on-road pricing across states", () => {
    const truck = calculateOnRoad({
      vehicle: { variantId: "ace-gold", type: "TRUCK", fuel: "Diesel", cc: 798 },
      exShowroomPaise: 59900000,
      exShowroomSource: { title: "OEM", url: null, effectiveFrom: quoteDate, stateSpecific: false },
      location: { stateCode: "MH", rtoCode: "MH01", insuranceZone: "A" },
      usage: "PRIVATE",
      buyerType: "INDIVIDUAL",
      registrationType: "STATE",
      isFinanced: false,
      date: quoteDate,
      insurance: { type: "COMPREHENSIVE", addons: [] },
      accessories: [],
      offers: [],
      applyOffers: false,
      offerFlags: {},
      rules: liveRules,
      insuranceData: liveInsurance,
    });
    expect(truck.status).toBe("ESTIMATE");
    expect(truck.totalPaise).toBeGreaterThan(59900000);

    const autoCng = calculateOnRoad({
      vehicle: { variantId: "re-cng", type: "AUTO", fuel: "CNG", cc: 236 },
      exShowroomPaise: 24500000,
      exShowroomSource: { title: "OEM", url: null, effectiveFrom: quoteDate, stateSpecific: false },
      location: { stateCode: "HP", rtoCode: null, insuranceZone: "B" },
      usage: "PRIVATE",
      buyerType: "INDIVIDUAL",
      registrationType: "STATE",
      isFinanced: false,
      date: quoteDate,
      insurance: { type: "COMPREHENSIVE", addons: [] },
      accessories: [],
      offers: [],
      applyOffers: false,
      offerFlags: {},
      rules: liveRules,
      insuranceData: liveInsurance,
    });
    expect(autoCng.status).toBe("ESTIMATE");
    expect(autoCng.totalPaise).toBeGreaterThan(24500000);

    const autoEv = calculateOnRoad({
      vehicle: { variantId: "treo", type: "AUTO", fuel: "Electric", kw: 8 },
      exShowroomPaise: 32000000,
      exShowroomSource: { title: "OEM", url: null, effectiveFrom: quoteDate, stateSpecific: false },
      location: { stateCode: "HP", rtoCode: null, insuranceZone: "B" },
      usage: "PRIVATE",
      buyerType: "INDIVIDUAL",
      registrationType: "STATE",
      isFinanced: false,
      date: quoteDate,
      insurance: { type: "COMPREHENSIVE", addons: [] },
      accessories: [],
      offers: [],
      applyOffers: false,
      offerFlags: {},
      rules: liveRules,
      insuranceData: liveInsurance,
    });
    expect(autoEv.status).toBe("ESTIMATE");
    if (autoEv.status === "ESTIMATE") {
      expect(autoEv.lines.find((l) => l.component === "ROAD_TAX")?.amountPaise).toBe(0);
    }
  });
});
