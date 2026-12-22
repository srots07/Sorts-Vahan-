import { MANDATORY_COMPONENTS, type CalculationInput, type CalculationResult, type PriceLine, type RuleComponent } from "./types";
import { evaluateCalc, type Bases } from "./rules/calc";
import { selectRules } from "./rules/select";
import { computeInsurance } from "./insurance";

/**
 * On-road price engine (pure — no I/O; everything it needs is in the input).
 *
 * Order: ex-showroom → road tax (+cess, green tax) → registration / RC / HSRP / hypothecation →
 * insurance → TCS → FASTag → other → accessories → discounts.
 * Each component is calculated exactly once. If a mandatory component has no rule (or two rules
 * conflict), the result is INCOMPLETE with the missing parts listed and NO total.
 */

const COMPONENT_LABEL: Record<RuleComponent, string> = {
  ROAD_TAX: "Road tax",
  CESS: "Cess on road tax",
  GREEN_TAX: "Green tax",
  REGISTRATION: "Registration",
  RC_CARD: "RC / smart card",
  HSRP: "HSRP number plates",
  HYPOTHECATION: "Hypothecation",
  TCS: "TCS (1%)",
  FASTAG: "FASTag",
  OTHER: "Other charges",
};

/** Calculation order (insurance is inserted after HYPOTHECATION). */
const ORDER: RuleComponent[] = ["ROAD_TAX", "CESS", "GREEN_TAX", "REGISTRATION", "RC_CARD", "HSRP", "HYPOTHECATION", "TCS", "FASTAG", "OTHER"];

export function calculateOnRoad(input: CalculationInput): CalculationResult {
  const { vehicle, location, date } = input;
  const lines: PriceLine[] = [];
  const missing: string[] = [];
  const errors: string[] = [];
  const ruleIds: string[] = [];
  let usesSampleData = false;

  const colourDeltaPaise = input.exShowroomDeltaPaise ?? 0;
  const effectiveExShowroomPaise = Math.max(0, input.exShowroomPaise + colourDeltaPaise);
  const accessoriesPaise = input.accessories.reduce((s, a) => s + a.pricePaise, 0);
  const bases: Bases = {
    exShowroomPaise: effectiveExShowroomPaise,
    exShowroomExclGstPaise: vehicle.gstRatePct ? Math.round(effectiveExShowroomPaise / (1 + vehicle.gstRatePct / 100)) : null,
    invoicePaise: effectiveExShowroomPaise + accessoriesPaise,
    cc: vehicle.cc ?? null,
    kw: vehicle.kw ?? null,
    gvwKg: vehicle.gvwKg ?? null,
    components: {},
  };

  lines.push({
    component: "EX_SHOWROOM",
    label: colourDeltaPaise && input.exShowroomDeltaLabel ? `Ex-showroom price (${input.exShowroomDeltaLabel})` : "Ex-showroom price",
    amountPaise: effectiveExShowroomPaise,
    basePaise: null,
    rate: null,
    ruleId: null,
    sourceTitle: input.exShowroomSource.title,
    sourceUrl: input.exShowroomSource.url,
    effectiveFrom: input.exShowroomSource.effectiveFrom?.toISOString() ?? null,
    isSample: false,
    ...(colourDeltaPaise !== 0
      ? {
          details: [
            { label: "Base ex-showroom", amountPaise: input.exShowroomPaise },
            { label: input.exShowroomDeltaLabel ? `Colour · ${input.exShowroomDeltaLabel}` : "Colour price difference", amountPaise: colourDeltaPaise },
          ],
        }
      : {}),
  });

  const { chosen, conflicts } = selectRules(input.rules, {
    stateCode: location.stateCode,
    rtoCode: location.rtoCode,
    cityId: location.cityId,
    vehicle,
    exShowroomRupees: effectiveExShowroomPaise / 100,
    usage: input.usage,
    buyerType: input.buyerType,
    registrationType: input.registrationType,
    isFinanced: input.isFinanced,
    date,
  });
  const conflicted = new Set(conflicts.map((c) => c.component));
  for (const c of conflicts) errors.push(`Conflicting ${COMPONENT_LABEL[c.component]} rules (${c.ruleIds.join(", ")}) — an admin must resolve this`);

  const done = new Set<string>();
  const runComponent = (component: RuleComponent) => {
    if (done.has(component)) throw new Error(`Component ${component} calculated twice`); // guarded by unit test
    done.add(component);
    // Hypothecation endorsement only applies when the vehicle is financed, whatever the rule's own conditions say.
    if (component === "HYPOTHECATION" && !input.isFinanced) return;
    if (conflicted.has(component)) {
      if (MANDATORY_COMPONENTS.includes(component)) missing.push(component);
      return;
    }
    const rule = chosen[component];
    if (!rule) {
      if (MANDATORY_COMPONENTS.includes(component)) missing.push(component);
      return;
    }
    const out = evaluateCalc(rule.calc, bases);
    if (!out.ok) {
      errors.push(`${COMPONENT_LABEL[component]}: ${out.reason}`);
      if (MANDATORY_COMPONENTS.includes(component)) missing.push(component);
      return;
    }
    bases.components[component] = out.amountPaise;
    ruleIds.push(rule.id);
    if (rule.isSample) usesSampleData = true;
    const exempt = rule.calc.type === "exempt";
    lines.push({
      component,
      label: rule.label ?? (exempt ? `${COMPONENT_LABEL[component]} (exempt)` : COMPONENT_LABEL[component]),
      amountPaise: out.amountPaise,
      basePaise: out.basePaise,
      rate: out.rate,
      ruleId: rule.id,
      sourceTitle: rule.sourceTitle,
      sourceUrl: rule.sourceUrl,
      effectiveFrom: rule.effectiveFrom.toISOString(),
      isSample: rule.isSample,
      ...(component === "TCS" ? { refundable: true } : {}),
    });
  };

  let insuranceLabel: string | null = null;
  let unavailableAddons: string[] = [];
  for (const component of ORDER) {
    runComponent(component);
    if (component === "HYPOTHECATION") {
      // Insurance sits between registration charges and TCS.
      const ins = computeInsurance({
        vehicle,
        stateCode: location.stateCode,
        zone: location.insuranceZone,
        exShowroomPaise: effectiveExShowroomPaise,
        choice: input.insurance,
        data: input.insuranceData,
        date,
      });
      unavailableAddons = ins.unavailableAddons;
      if (ins.ok) {
        lines.push(ins.line);
        insuranceLabel = ins.label;
        ruleIds.push(...ins.ruleIds);
        if (ins.isSample) usesSampleData = true;
      } else {
        missing.push("INSURANCE");
        errors.push(`Insurance: ${ins.reason}`);
      }
    }
  }

  for (const a of input.accessories) {
    lines.push({
      component: "ACCESSORY",
      label: a.name,
      amountPaise: a.pricePaise,
      basePaise: null,
      rate: null,
      ruleId: null,
      sourceTitle: "Accessory price list",
      sourceUrl: null,
      effectiveFrom: null,
      isSample: false,
    });
  }

  // Offers: eligible ones only. Non-stackable offers → only the single best one applies.
  const ineligibleOffers: CalculationResult["ineligibleOffers"] = [];
  let discountsPaise = 0;
  if (input.applyOffers) {
    const eligible: Array<{ o: CalculationInput["offers"][number]; amount: number }> = [];
    for (const o of input.offers) {
      if (!(o.validFrom <= date && date <= o.validTo)) continue;
      const e = o.eligibility;
      const reason =
        e.requires_exchange && !input.offerFlags.exchange
          ? "Requires exchanging an old vehicle"
          : e.requires_scrappage && !input.offerFlags.scrappage
            ? "Requires a scrappage certificate"
            : e.buyer_type && !e.buyer_type.includes(input.buyerType)
              ? `Only for ${e.buyer_type.join(" / ").toLowerCase()} buyers`
              : e.is_financed !== undefined && e.is_financed !== input.isFinanced
                ? e.is_financed
                  ? "Only when financed"
                  : "Not with financing"
                : null;
      if (reason) {
        ineligibleOffers.push({ id: o.id, title: o.title, reason });
        continue;
      }
      // Admin UI stores pct as percent points (e.g. 5 = 5%), same as insurance rates.
      const amount = o.amountPaise ?? (o.pct ? Math.round(effectiveExShowroomPaise * (o.pct / 100)) : 0);
      if (amount > 0) eligible.push({ o, amount });
    }
    const stackable = eligible.filter((x) => x.o.stackable);
    const best = eligible.filter((x) => !x.o.stackable).sort((a, b) => b.amount - a.amount)[0];
    for (const x of [...(best ? [best] : []), ...stackable]) {
      discountsPaise += x.amount;
      lines.push({
        component: "OFFER",
        label: x.o.title,
        amountPaise: -x.amount,
        basePaise: null,
        rate: x.o.pct,
        ruleId: x.o.id,
        sourceTitle: x.o.source,
        sourceUrl: null,
        effectiveFrom: x.o.validFrom.toISOString(),
        isSample: false,
      });
    }
  }

  const tcsPaise = lines.find((l) => l.component === "TCS")?.amountPaise ?? 0;
  const subtotalPaise = lines.filter((l) => l.component !== "OFFER").reduce((s, l) => s + l.amountPaise, 0);
  const uniqueMissing = [...new Set(missing)];
  const complete = uniqueMissing.length === 0;

  return {
    status: complete ? "ESTIMATE" : "INCOMPLETE",
    missing: uniqueMissing,
    errors,
    lines,
    subtotalPaise,
    discountsPaise,
    totalPaise: complete ? subtotalPaise - discountsPaise : null,
    tcsPaise,
    ruleIds,
    usesSampleData,
    insuranceLabel,
    unavailableAddons,
    ineligibleOffers,
  };
}
