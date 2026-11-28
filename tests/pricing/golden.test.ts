import { describe, expect, it } from "vitest";
import golden from "../fixtures/pricing/golden.json";
import dealerQuotes from "../fixtures/pricing/dealer-quotes.json";
import { calculateOnRoad } from "@/modules/pricing/engine";
import { rupees } from "@/modules/pricing/rules/calc";
import type { CalcSpec, CalculationInput, PricingRuleRecord, RuleComponent, RuleConditions } from "@/modules/pricing/types";

/**
 * Golden tests: the same variant priced in Kadapa (AP04), Hyderabad (TG09), Bengaluru (KA01) and
 * Mumbai (MH01). Fixture rules + hand-worked expected values live in tests/fixtures/pricing.
 * Admin-verified dealer quotes (dealer-quotes.json) are checked too; the suite fails if the engine differs.
 */

type FixtureRule = { id: string; component: string; conditions?: RuleConditions; calc: CalcSpec };

const toRule = (r: FixtureRule, stateCode: string | null): PricingRuleRecord => ({
  id: r.id,
  component: r.component as RuleComponent,
  stateCode,
  vehicleType: null,
  fuels: [],
  usage: "PRIVATE",
  conditions: r.conditions ?? {},
  calc: r.calc,
  label: null,
  effectiveFrom: new Date("2020-01-01"),
  effectiveTo: null,
  priority: 0,
  sourceTitle: "Golden fixture",
  sourceUrl: null,
  notificationNo: null,
  isSample: false,
  status: "ACTIVE",
  verifiedAt: null,
});

const insuranceData = (ratePct: number, includesTp: boolean): CalculationInput["insuranceData"] => ({
  quote: null,
  odRules: [
    { id: "ins", vehicleType: "CAR", stateCode: null, ccFrom: 0, ccTo: null, fuels: [], ratePct, depreciationPct: 0, includesTp, gstPct: 0, effectiveFrom: new Date("2020-01-01"), effectiveTo: null, source: "Golden fixture", isSample: false },
  ],
  tpRates: [],
  addonRates: [],
});

function run(c: { stateCode: string; rtoCode: string; rules: FixtureRule[] }, vehicle: CalculationInput["vehicle"], exRupees: number, date: Date, ins: { ratePct: number; includesTp: boolean }, national: FixtureRule[]) {
  return calculateOnRoad({
    vehicle,
    exShowroomPaise: rupees(exRupees),
    exShowroomSource: { title: "Golden fixture", url: null, effectiveFrom: null, stateSpecific: false },
    location: { stateCode: c.stateCode, rtoCode: c.rtoCode },
    usage: "PRIVATE",
    buyerType: "INDIVIDUAL",
    isFinanced: false,
    date,
    insurance: { type: "COMPREHENSIVE", addons: [] },
    accessories: [],
    offers: [],
    applyOffers: false,
    offerFlags: {},
    rules: [...national.map((r) => toRule(r, null)), ...c.rules.map((r) => toRule(r, c.stateCode))],
    insuranceData: insuranceData(ins.ratePct, ins.includesTp),
  });
}

describe("golden: same variant across four RTOs", () => {
  for (const c of golden.cases) {
    it(c.name, () => {
      const r = run(c as never, golden.vehicle as CalculationInput["vehicle"], golden.exShowroomRupees, new Date(golden.date), golden.insurance, golden.nationalRules as FixtureRule[]);
      expect(r.status).toBe("ESTIMATE");
      const lines = Object.fromEntries(r.lines.map((l) => [l.component, l.amountPaise / 100]));
      expect(lines).toEqual(c.expected.lines);
      expect(r.totalPaise).toBe(rupees(c.expected.totalRupees));
    });
  }

  it("the four RTOs produce four different totals (location actually matters)", () => {
    const totals = golden.cases.map((c) => c.expected.totalRupees);
    expect(new Set(totals).size).toBe(totals.length);
  });
});

describe("golden: admin-verified dealer quotes", () => {
  const quotes = (dealerQuotes.quotes ?? []) as Array<{
    name: string;
    verified_by?: string;
    quote_date: string;
    state_code: string;
    rto_code: string;
    vehicle: CalculationInput["vehicle"];
    ex_showroom_rupees: number;
    insurance_rupees: number;
    rules: FixtureRule[];
    dealer_total_rupees: number;
  }>;

  it.skipIf(quotes.length === 0)("engine matches every verified dealer quote", () => {
    for (const q of quotes) {
      expect(q.verified_by, `${q.name} must be admin-verified`).toBeTruthy();
      const ratePct = (q.insurance_rupees / q.ex_showroom_rupees) * 100;
      const r = run({ stateCode: q.state_code, rtoCode: q.rto_code, rules: q.rules }, q.vehicle, q.ex_showroom_rupees, new Date(q.quote_date), { ratePct, includesTp: true }, []);
      expect(r.totalPaise, q.name).toBe(rupees(q.dealer_total_rupees));
    }
  });
});
