/**
 * Location-based on-road pricing — shared types.
 *
 * Money inside the engine and in API responses is always INTEGER PAISE.
 * Amounts written in rule JSON (calc.amount, slab.upTo, condition prices) are in RUPEES,
 * because admins type them; the engine converts once, at the edge.
 */

export const RULE_COMPONENTS = [
  "ROAD_TAX",
  "CESS",
  "GREEN_TAX",
  "REGISTRATION",
  "RC_CARD",
  "HSRP",
  "HYPOTHECATION",
  "TCS",
  "FASTAG",
  "OTHER",
] as const;
export type RuleComponent = (typeof RULE_COMPONENTS)[number];

/** Components without which a total must not be shown. */
export const MANDATORY_COMPONENTS: ReadonlyArray<RuleComponent | "INSURANCE"> = ["ROAD_TAX", "REGISTRATION", "INSURANCE"];

export type LineComponent = "EX_SHOWROOM" | RuleComponent | "INSURANCE" | "ACCESSORY" | "OFFER";

export type CalcBase = "EX_SHOWROOM" | "EX_SHOWROOM_EXCL_GST" | "INVOICE";

export type Slab = { upTo: number | null; rate: number };
export type AmountSlab = { upTo: number | null; amount: number };

export type CalcSpec =
  | { type: "percent"; base: CalcBase; rate: number }
  | { type: "slab"; base: CalcBase; slabs: Slab[]; mode: "WHOLE" | "MARGINAL" }
  | { type: "fixed"; amount: number }
  | { type: "cc_slab"; slabs: AmountSlab[] }
  | { type: "kw_slab"; slabs: AmountSlab[] }
  | { type: "percent_of_component"; component: RuleComponent; rate: number }
  | { type: "exempt" };

/** Extra rule conditions (vehicle type, fuel and usage are first-class rule columns). */
export type RuleConditions = {
  price_min?: number; // ex-showroom ≥ (₹)
  price_max?: number; // ex-showroom ≤ (₹)
  price_gt?: number; // ex-showroom > (₹)
  price_lt?: number; // ex-showroom < (₹)
  cc_min?: number;
  cc_max?: number;
  kw_min?: number;
  kw_max?: number;
  seating_min?: number;
  seating_max?: number;
  age_max_years?: number;
  buyer_type?: Array<"INDIVIDUAL" | "COMPANY">;
  is_financed?: boolean;
  body_types?: string[];
};

export type Usage = "PRIVATE" | "COMMERCIAL";
export type VehicleType = "CAR" | "BIKE";

export type PricingRuleRecord = {
  id: string;
  component: RuleComponent;
  stateCode: string | null;
  vehicleType: VehicleType | null;
  fuels: string[];
  usage: Usage;
  conditions: RuleConditions;
  calc: CalcSpec;
  label: string | null;
  effectiveFrom: Date;
  effectiveTo: Date | null;
  priority: number;
  sourceTitle: string;
  sourceUrl: string | null;
  notificationNo: string | null;
  isSample: boolean;
  status: "DRAFT" | "ACTIVE" | "RETIRED";
  verifiedAt: Date | null;
};

export type VehicleFacts = {
  variantId: string;
  type: VehicleType;
  fuel: string;
  transmission?: string;
  cc?: number | null;
  kw?: number | null;
  seating?: number | null;
  bodyType?: string | null;
  ageYears?: number;
  /** GST rate on the vehicle, needed only by rules using base EX_SHOWROOM_EXCL_GST. */
  gstRatePct?: number | null;
};

export type InsuranceChoice = { type: "COMPREHENSIVE" | "THIRD_PARTY"; addons: Array<"ZERO_DEP" | "ENGINE_PROTECT" | "RSA" | "PA_COVER"> };

export type InsuranceData = {
  /** A real insurer quote for this variant + location, if one exists and is valid. */
  quote: {
    insurer: string;
    idvPaise: number;
    odPaise: number;
    tpPaise: number;
    paCoverPaise: number;
    addonsPaise: Partial<Record<InsuranceChoice["addons"][number], number>>;
    gstPaise: number;
    totalPaise: number;
    validUntil: Date;
  } | null;
  odRules: Array<{
    id: string;
    vehicleType: VehicleType;
    stateCode: string | null;
    ccFrom: number;
    ccTo: number | null;
    fuels: string[];
    ratePct: number;
    depreciationPct: number;
    includesTp: boolean;
    gstPct: number;
    effectiveFrom: Date;
    effectiveTo: Date | null;
    source: string;
    isSample: boolean;
  }>;
  tpRates: Array<{
    id: string;
    vehicleType: VehicleType;
    unit: "CC" | "KW";
    rangeFrom: number;
    rangeTo: number | null;
    termYears: number;
    premiumPaise: number;
    effectiveFrom: Date;
    effectiveTo: Date | null;
    source: string;
  }>;
  addonRates: Array<{
    id: string;
    vehicleType: VehicleType;
    addon: InsuranceChoice["addons"][number];
    calc: CalcSpec;
    effectiveFrom: Date;
    effectiveTo: Date | null;
    source: string;
  }>;
};

export type OfferRecord = {
  id: string;
  type: "MANUFACTURER" | "DEALER" | "EXCHANGE" | "CORPORATE" | "FESTIVAL" | "CASH" | "SCRAPPAGE" | "EV_INCENTIVE";
  title: string;
  amountPaise: number | null;
  pct: number | null;
  eligibility: { requires_exchange?: boolean; requires_scrappage?: boolean; buyer_type?: Array<"INDIVIDUAL" | "COMPANY">; is_financed?: boolean };
  validFrom: Date;
  validTo: Date;
  stackable: boolean;
  source: string;
};

export type CalculationInput = {
  vehicle: VehicleFacts;
  exShowroomPaise: number;
  exShowroomSource: { title: string; url: string | null; effectiveFrom: Date | null; stateSpecific: boolean };
  location: { stateCode: string; rtoCode: string | null };
  usage: Usage;
  buyerType: "INDIVIDUAL" | "COMPANY";
  isFinanced: boolean;
  date: Date;
  insurance: InsuranceChoice;
  accessories: Array<{ id: string; name: string; pricePaise: number }>;
  offers: OfferRecord[];
  applyOffers: boolean;
  offerFlags: { exchange?: boolean; scrappage?: boolean };
  rules: PricingRuleRecord[];
  insuranceData: InsuranceData;
};

export type PriceLine = {
  component: LineComponent;
  label: string;
  amountPaise: number;
  basePaise: number | null;
  rate: number | null;
  ruleId: string | null;
  sourceTitle: string | null;
  sourceUrl: string | null;
  effectiveFrom: string | null;
  isSample: boolean;
  /** e.g. TCS is adjustable against income tax. */
  refundable?: boolean;
  details?: Array<{ label: string; amountPaise: number }>;
};

export type CalculationResult = {
  status: "ESTIMATE" | "INCOMPLETE";
  missing: string[];
  errors: string[];
  lines: PriceLine[];
  subtotalPaise: number;
  discountsPaise: number;
  totalPaise: number | null;
  tcsPaise: number;
  ruleIds: string[];
  usesSampleData: boolean;
  insuranceLabel: string | null;
  unavailableAddons: string[];
  ineligibleOffers: Array<{ id: string; title: string; reason: string }>;
};
