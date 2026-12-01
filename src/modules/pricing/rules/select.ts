import type { PricingRuleRecord, RegistrationType, RuleComponent, RuleConditions, Usage, VehicleFacts } from "../types";

export type SelectionContext = {
  stateCode: string;
  rtoCode?: string | null;
  cityId?: string | null;
  vehicle: VehicleFacts;
  exShowroomRupees: number;
  usage: Usage;
  buyerType: "INDIVIDUAL" | "COMPANY";
  registrationType?: RegistrationType;
  isFinanced: boolean;
  date: Date;
};

export const isEffective = (from: Date, to: Date | null, at: Date) => from <= at && (to === null || at < to);

const sameFuel = (a: string, b: string) => a.trim().toUpperCase() === b.trim().toUpperCase();

export function conditionsMatch(c: RuleConditions, ctx: SelectionContext): boolean {
  const p = ctx.exShowroomRupees;
  const v = ctx.vehicle;
  if (c.price_min !== undefined && p < c.price_min) return false;
  if (c.price_max !== undefined && p > c.price_max) return false;
  if (c.price_gt !== undefined && !(p > c.price_gt)) return false;
  if (c.price_lt !== undefined && !(p < c.price_lt)) return false;
  // A size condition with unknown vehicle data never matches (we don't guess).
  if ((c.cc_min !== undefined || c.cc_max !== undefined) && (v.cc == null)) return false;
  if (c.cc_min !== undefined && v.cc! < c.cc_min) return false;
  if (c.cc_max !== undefined && v.cc! > c.cc_max) return false;
  if ((c.kw_min !== undefined || c.kw_max !== undefined) && (v.kw == null)) return false;
  if (c.kw_min !== undefined && v.kw! < c.kw_min) return false;
  if (c.kw_max !== undefined && v.kw! > c.kw_max) return false;
  if ((c.seating_min !== undefined || c.seating_max !== undefined) && v.seating == null) return false;
  if (c.seating_min !== undefined && v.seating! < c.seating_min) return false;
  if (c.seating_max !== undefined && v.seating! > c.seating_max) return false;
  if ((c.weight_min !== undefined || c.weight_max !== undefined) && v.weightKg == null) return false;
  if (c.weight_min !== undefined && v.weightKg! < c.weight_min) return false;
  if (c.weight_max !== undefined && v.weightKg! > c.weight_max) return false;
  if ((c.length_min_mm !== undefined || c.length_max_mm !== undefined) && v.lengthMm == null) return false;
  if (c.length_min_mm !== undefined && v.lengthMm! < c.length_min_mm) return false;
  if (c.length_max_mm !== undefined && v.lengthMm! > c.length_max_mm) return false;
  if (c.age_max_years !== undefined && (v.ageYears ?? 0) > c.age_max_years) return false;
  if (c.buyer_type && !c.buyer_type.includes(ctx.buyerType)) return false;
  if (c.registration_type && !c.registration_type.includes(ctx.registrationType ?? "STATE")) return false;
  if (c.is_financed !== undefined && c.is_financed !== ctx.isFinanced) return false;
  if (c.body_types && !(v.bodyType && c.body_types.some((b) => b.toLowerCase() === v.bodyType!.toLowerCase()))) return false;
  if (c.rto_codes && !(ctx.rtoCode && c.rto_codes.some((r) => r.toUpperCase() === ctx.rtoCode!.toUpperCase()))) return false;
  if (c.city_ids && !(ctx.cityId && c.city_ids.includes(ctx.cityId))) return false;
  return true;
}

export function ruleApplies(r: PricingRuleRecord, ctx: SelectionContext): boolean {
  if (r.status !== "ACTIVE") return false;
  if (!isEffective(r.effectiveFrom, r.effectiveTo, ctx.date)) return false;
  if (r.stateCode !== null && r.stateCode !== ctx.stateCode) return false;
  if (r.vehicleType !== null && r.vehicleType !== ctx.vehicle.type) return false;
  if (r.fuels.length > 0 && !r.fuels.some((f) => sameFuel(f, ctx.vehicle.fuel))) return false;
  if (r.usage !== ctx.usage) return false;
  if (ctx.registrationType === "BH" && r.component === "ROAD_TAX" && !r.conditions.registration_type) return false;
  return conditionsMatch(r.conditions, ctx);
}

export type Selection = {
  chosen: Partial<Record<RuleComponent, PricingRuleRecord>>;
  conflicts: Array<{ component: RuleComponent; ruleIds: string[] }>;
};

/**
 * For each component pick the matching rule with the highest priority; an RTO/city-specific rule
 * beats a state-wide rule, which beats a national rule at equal priority. Two equally-ranked matches
 * are a CONFLICT — reported, never guessed.
 */
export function selectRules(rules: PricingRuleRecord[], ctx: SelectionContext): Selection {
  const byComponent = new Map<RuleComponent, PricingRuleRecord[]>();
  for (const r of rules) {
    if (!ruleApplies(r, ctx)) continue;
    byComponent.set(r.component, [...(byComponent.get(r.component) ?? []), r]);
  }
  const chosen: Selection["chosen"] = {};
  const conflicts: Selection["conflicts"] = [];
  const rank = (r: PricingRuleRecord) =>
    r.priority * 4 + (r.conditions.rto_codes?.length || r.conditions.city_ids?.length ? 2 : 0) + (r.stateCode !== null ? 1 : 0);
  for (const [component, list] of byComponent) {
    const sorted = [...list].sort((a, b) => rank(b) - rank(a));
    const top = sorted.filter((r) => rank(r) === rank(sorted[0]));
    if (top.length > 1) conflicts.push({ component, ruleIds: top.map((r) => r.id) });
    else chosen[component] = sorted[0];
  }
  return { chosen, conflicts };
}
