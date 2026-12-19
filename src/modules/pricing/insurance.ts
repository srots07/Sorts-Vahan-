import type { InsuranceChoice, InsuranceData, PriceLine, VehicleFacts } from "./types";
import { evaluateCalc } from "./rules/calc";
import { isEffective } from "./rules/select";

/**
 * Insurance for the on-road price.
 * 1. A valid insurer quote (from an InsuranceQuoteProvider) is used as-is → "Insurer quote".
 * 2. Otherwise: OD = IDV × OD rate (IDV = ex-showroom less depreciation), + TP premium from the
 *    TP table, + add-ons from add-on rates, + GST → "Estimated insurance".
 * Nothing is invented: if a needed rate is missing, insurance is reported as unavailable.
 */

/** Adapter for a licensed broker/aggregator API, configured later. */
export interface InsuranceQuoteProvider {
  name: string;
  getQuote(req: {
    variantId: string;
    stateCode: string;
    rtoCode: string | null;
    exShowroomPaise: number;
    choice: InsuranceChoice;
  }): Promise<NonNullable<InsuranceData["quote"]> | null>;
}

/** No provider configured yet → always estimate. */
export const noInsuranceProvider: InsuranceQuoteProvider = { name: "none", getQuote: async () => null };

export type InsuranceOutcome =
  | { ok: true; line: PriceLine; label: string; unavailableAddons: string[]; ruleIds: string[]; isSample: boolean }
  | { ok: false; reason: string; unavailableAddons: string[] };

const ADDON_LABEL: Record<string, string> = {
  ZERO_DEP: "Zero depreciation",
  ENGINE_PROTECT: "Engine protection",
  RSA: "Roadside assistance",
  PA_COVER: "Personal accident cover",
};

export function computeInsurance(args: {
  vehicle: VehicleFacts;
  stateCode: string;
  zone?: "A" | "B";
  exShowroomPaise: number;
  choice: InsuranceChoice;
  data: InsuranceData;
  date: Date;
}): InsuranceOutcome {
  const { vehicle, stateCode, zone, exShowroomPaise, choice, data, date } = args;

  // 1. Real quote
  const q = data.quote;
  if (q && q.validUntil > date) {
    const addons = choice.addons.map((a) => ({ a, amt: q.addonsPaise[a] }));
    const unavailable = addons.filter((x) => x.amt === undefined).map((x) => ADDON_LABEL[x.a]);
    const addonTotal = addons.reduce((s, x) => s + (x.amt ?? 0), 0);
    const od = choice.type === "COMPREHENSIVE" ? q.odPaise : 0;
    const subtotal = od + q.tpPaise + addonTotal;
    const gst = q.totalPaise > 0 ? Math.round((q.gstPaise / Math.max(1, q.totalPaise - q.gstPaise)) * subtotal) : 0;
    return {
      ok: true,
      label: `Insurer quote · ${q.insurer}`,
      unavailableAddons: unavailable,
      ruleIds: [],
      isSample: false,
      line: {
        component: "INSURANCE",
        label: choice.type === "COMPREHENSIVE" ? "Insurance (comprehensive)" : "Insurance (third-party only)",
        amountPaise: subtotal + gst,
        basePaise: q.idvPaise,
        rate: null,
        ruleId: null,
        sourceTitle: `Insurer quote · ${q.insurer}`,
        sourceUrl: null,
        effectiveFrom: null,
        isSample: false,
        details: [
          ...(od ? [{ label: "Own damage", amountPaise: od }] : []),
          { label: "Third-party", amountPaise: q.tpPaise },
          ...addons.filter((x) => x.amt !== undefined).map((x) => ({ label: ADDON_LABEL[x.a], amountPaise: x.amt! })),
          { label: "GST", amountPaise: gst },
        ],
      },
    };
  }

  // 2. Estimate
  const fuel = vehicle.fuel.toUpperCase();
  const cc = vehicle.cc ?? 0;
  const kw = Math.ceil(vehicle.kw ?? 0);
  const isEv = fuel === "ELECTRIC";
  const hasKwBand = (r: { kwFrom?: number; kwTo?: number | null }) => (r.kwFrom ?? 0) > 0 || r.kwTo != null;
  const od = data.odRules
    .filter(
      (r) =>
        r.vehicleType === vehicle.type &&
        isEffective(r.effectiveFrom, r.effectiveTo, date) &&
        (r.stateCode === null || r.stateCode === stateCode) &&
        (!r.zone || r.zone === "ALL" || !zone || r.zone === zone) &&
        (r.fuels.length === 0 || r.fuels.some((f) => f.toUpperCase() === fuel)) &&
        cc >= r.ccFrom &&
        (r.ccTo === null || cc <= r.ccTo) &&
        (!hasKwBand(r) || (isEv && vehicle.kw != null && kw >= (r.kwFrom ?? 0) && (r.kwTo == null || kw <= r.kwTo)))
    )
    // most specific first: state rule, then Zone A/B, then kW-specific EV rule, then fuel-specific
    .sort(
      (a, b) =>
        Number(b.stateCode !== null) - Number(a.stateCode !== null) ||
        Number((b.zone ?? "ALL") !== "ALL") - Number((a.zone ?? "ALL") !== "ALL") ||
        Number(hasKwBand(b)) - Number(hasKwBand(a)) ||
        b.fuels.length - a.fuels.length
    )[0];

  if (!od) {
    // EV rules are banded by motor kW only; never guess a band when the variant has no verified motor power.
    const reason = isEv && vehicle.kw == null
      ? "Insurance needs this electric variant's motor power (kW), which is not on file yet"
      : "No insurance estimate rule for this vehicle and state";
    return { ok: false, reason, unavailableAddons: [] };
  }

  const idv = Math.round(exShowroomPaise * (1 - od.depreciationPct / 100));
  const details: Array<{ label: string; amountPaise: number }> = [];
  const ruleIds = [od.id];
  let subtotal = 0;

  if (choice.type === "THIRD_PARTY" && od.includesTp) {
    return { ok: false, reason: "Third-party-only premium not available (only a combined estimate exists)", unavailableAddons: [] };
  }

  if (choice.type === "COMPREHENSIVE") {
    const odAmt = Math.round(idv * (od.ratePct / 100));
    details.push({ label: od.includesTp ? "Premium (own damage + third-party)" : "Own damage", amountPaise: odAmt });
    subtotal += odAmt;
  }

  if (!od.includesTp) {
    const unit = vehicle.kw && fuel === "ELECTRIC" ? "KW" : "CC";
    const size = unit === "KW" ? kw : cc;
    const tp = data.tpRates.find(
      (t) =>
        t.vehicleType === vehicle.type &&
        t.unit === unit &&
        isEffective(t.effectiveFrom, t.effectiveTo, date) &&
        size >= t.rangeFrom &&
        (t.rangeTo === null || size <= t.rangeTo)
    );
    if (!tp) return { ok: false, reason: "No third-party premium rate for this vehicle", unavailableAddons: [] };
    details.push({ label: `Third-party (${tp.termYears}-year)`, amountPaise: tp.premiumPaise });
    subtotal += tp.premiumPaise;
    ruleIds.push(tp.id);
  }

  const unavailableAddons: string[] = [];
  for (const addon of choice.addons) {
    const rate = data.addonRates.find((r) => r.vehicleType === vehicle.type && r.addon === addon && isEffective(r.effectiveFrom, r.effectiveTo, date));
    if (!rate) {
      unavailableAddons.push(ADDON_LABEL[addon]);
      continue;
    }
    const res = evaluateCalc(rate.calc, { exShowroomPaise: idv, exShowroomExclGstPaise: idv, invoicePaise: idv, cc: vehicle.cc ?? null, kw: vehicle.kw ?? null, components: {} });
    if (!res.ok) {
      unavailableAddons.push(ADDON_LABEL[addon]);
      continue;
    }
    details.push({ label: ADDON_LABEL[addon], amountPaise: res.amountPaise });
    subtotal += res.amountPaise;
    ruleIds.push(rate.id);
  }

  const gst = Math.round(subtotal * (od.gstPct / 100));
  if (gst) details.push({ label: `GST (${od.gstPct}%)`, amountPaise: gst });

  const label = od.isSample ? "Estimated insurance · sample rate" : "Estimated insurance";
  return {
    ok: true,
    label,
    unavailableAddons,
    ruleIds,
    isSample: od.isSample,
    line: {
      component: "INSURANCE",
      label: choice.type === "COMPREHENSIVE" ? "Insurance (comprehensive)" : "Insurance (third-party only)",
      amountPaise: subtotal + gst,
      basePaise: idv,
      rate: od.ratePct / 100,
      ruleId: od.id,
      sourceTitle: od.source,
      sourceUrl: null,
      effectiveFrom: od.effectiveFrom.toISOString(),
      isSample: od.isSample,
      details,
    },
  };
}
