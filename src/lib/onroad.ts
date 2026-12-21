export interface OnRoadRuleInput {
  state: string;
  type: "CAR" | "BIKE";
  fuel: string;
  priceFrom: number;
  priceTo: number;
  rtoPct: number;
  insurancePct: number;
  fixedFees: number;
}

export interface OnRoadBreakup {
  exShowroom: number;
  rto: number;
  insurance: number;
  tcs: number;
  otherFees: number;
  /** null when the state has no rule for a mandatory component — never show a made-up total. */
  onRoadTotal: number | null;
  rtoPct: number;
  insurancePct: number;
  /** Set by the location pricing engine (src/modules/pricing). */
  status?: "ESTIMATE" | "INCOMPLETE";
  missing?: string[];
  sample?: boolean;
}

/**
 * @deprecated Legacy flat-percentage calculator kept for its unit tests. The site now prices through
 * the rule engine in src/modules/pricing (see quoteBreakup in src/lib/queries.ts).
 *
 * Computes exact on-road price breakup from ex-showroom price and state/vehicle rules.
 * Single source of truth used on listing cards, model pages, and admin rule tester.
 */
export function calculateOnRoadPrice(
  exShowroom: number,
  type: "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS",
  fuel: string,
  state: string,
  rules: OnRoadRuleInput[]
): OnRoadBreakup {
  const normalizedFuel = fuel.toUpperCase();
  const isEv = normalizedFuel === "ELECTRIC" || normalizedFuel === "EV";

  // Find most specific rule: exact state + type + fuel/ALL + price slab
  const matched =
    rules.find(
      (r) =>
        r.state.toLowerCase() === state.toLowerCase() &&
        r.type === type &&
        (r.fuel.toUpperCase() === normalizedFuel || (isEv && r.fuel.toUpperCase() === "ELECTRIC")) &&
        exShowroom >= r.priceFrom &&
        exShowroom <= r.priceTo
    ) ??
    rules.find(
      (r) =>
        r.state.toLowerCase() === state.toLowerCase() &&
        r.type === type &&
        r.fuel.toUpperCase() === "ALL" &&
        exShowroom >= r.priceFrom &&
        exShowroom <= r.priceTo
    );

  // Sensible fallback if no explicit slab matches
  const defaultRtoPct = isEv ? (type === "CAR" ? 2 : 0) : type === "CAR" ? 10 : type === "TRUCK" || type === "BUS" ? 7.5 : type === "AUTO" ? 5.5 : 8;
  const defaultInsPct = type === "CAR" ? 4.2 : type === "TRUCK" || type === "BUS" ? 3.8 : type === "AUTO" ? 4.0 : 5.5;
  const defaultFixed = type === "CAR" ? 2500 : type === "TRUCK" || type === "BUS" ? 2650 : type === "AUTO" ? 1850 : 1200;

  const rtoPct = matched?.rtoPct ?? defaultRtoPct;
  const insurancePct = matched?.insurancePct ?? defaultInsPct;
  const otherFees = matched?.fixedFees ?? defaultFixed;

  const rto = Math.round((exShowroom * rtoPct) / 100);
  const insurance = Math.round((exShowroom * insurancePct) / 100);
  // 1% TCS applies on cars with ex-showroom > ₹10,00,000 in India
  const tcs = type === "CAR" && exShowroom > 1000000 ? Math.round(exShowroom * 0.01) : 0;
  const onRoadTotal = exShowroom + rto + insurance + tcs + otherFees;

  return {
    exShowroom,
    rto,
    insurance,
    tcs,
    otherFees,
    onRoadTotal,
    rtoPct,
    insurancePct,
  };
}

