import type { AmountSlab, CalcBase, CalcSpec, RuleComponent, Slab, WeightSlab } from "../types";

/** ₹ → paise (rule JSON amounts are rupees). */
export const rupees = (r: number) => Math.round(r * 100);

export type Bases = {
  exShowroomPaise: number;
  /** null when the GST rate is unknown — rules needing it cannot be evaluated. */
  exShowroomExclGstPaise: number | null;
  invoicePaise: number;
  cc: number | null;
  kw: number | null;
  /** Gross vehicle weight in kg; optional so callers without it simply cannot use gvw_slab. */
  gvwKg?: number | null;
  components: Partial<Record<RuleComponent, number>>;
};

export type CalcOutcome =
  | { ok: true; amountPaise: number; basePaise: number | null; rate: number | null }
  | { ok: false; reason: string };

export function baseValue(base: CalcBase, b: Bases): number | null {
  if (base === "EX_SHOWROOM") return b.exShowroomPaise;
  if (base === "INVOICE") return b.invoicePaise;
  return b.exShowroomExclGstPaise;
}

/** Whole-slab: the slab the base falls into sets the rate for the entire base. */
export function wholeSlab(basePaise: number, slabs: Slab[]): { amount: number; rate: number } {
  const slab = slabs.find((s) => s.upTo === null || basePaise <= rupees(s.upTo)) ?? slabs[slabs.length - 1];
  return { amount: Math.round(basePaise * slab.rate), rate: slab.rate };
}

/** Marginal: each band is taxed at its own rate (like income-tax brackets). */
export function marginalSlab(basePaise: number, slabs: Slab[]): number {
  let total = 0;
  let lower = 0;
  for (const s of slabs) {
    const upper = s.upTo === null ? Infinity : rupees(s.upTo);
    if (basePaise <= lower) break;
    const portion = Math.min(basePaise, upper) - lower;
    total += portion * s.rate;
    lower = upper;
  }
  return Math.round(total);
}

function amountSlab(value: number, slabs: AmountSlab[]): number {
  const slab = slabs.find((s) => s.upTo === null || value <= s.upTo) ?? slabs[slabs.length - 1];
  return rupees(slab.amount);
}

/** Fixed part plus ₹ per step of weight above a threshold; a part step counts as a whole step (as state schedules word it). */
export function weightSlab(gvwKg: number, slabs: WeightSlab[]): number {
  const slab = slabs.find((s) => s.upTo === null || gvwKg <= s.upTo) ?? slabs[slabs.length - 1];
  const steps = Math.ceil(Math.max(0, gvwKg - (slab.aboveKg ?? 0)) / (slab.stepKg ?? 1000));
  return rupees((slab.amount ?? 0) + (slab.perStep ?? 0) * steps);
}

export function evaluateCalc(calc: CalcSpec, b: Bases): CalcOutcome {
  switch (calc.type) {
    case "exempt":
      return { ok: true, amountPaise: 0, basePaise: null, rate: 0 };
    case "fixed":
      return { ok: true, amountPaise: rupees(calc.amount), basePaise: null, rate: null };
    case "percent": {
      const base = baseValue(calc.base, b);
      if (base === null) return { ok: false, reason: `GST rate unknown, cannot use base ${calc.base}` };
      return { ok: true, amountPaise: Math.round(base * calc.rate), basePaise: base, rate: calc.rate };
    }
    case "slab": {
      const base = baseValue(calc.base, b);
      if (base === null) return { ok: false, reason: `GST rate unknown, cannot use base ${calc.base}` };
      if (calc.mode === "MARGINAL") return { ok: true, amountPaise: marginalSlab(base, calc.slabs), basePaise: base, rate: null };
      const w = wholeSlab(base, calc.slabs);
      return { ok: true, amountPaise: w.amount, basePaise: base, rate: w.rate };
    }
    case "cc_slab":
      if (b.cc === null) return { ok: false, reason: "Engine capacity (cc) unknown" };
      return { ok: true, amountPaise: amountSlab(b.cc, calc.slabs), basePaise: null, rate: null };
    case "kw_slab":
      if (b.kw === null) return { ok: false, reason: "Motor power (kW) unknown" };
      return { ok: true, amountPaise: amountSlab(b.kw, calc.slabs), basePaise: null, rate: null };
    case "gvw_slab":
      if (b.gvwKg == null) return { ok: false, reason: "Gross vehicle weight (GVW) unknown" };
      return { ok: true, amountPaise: weightSlab(b.gvwKg, calc.slabs), basePaise: null, rate: null };
    case "percent_of_component": {
      const base = b.components[calc.component];
      if (base === undefined) return { ok: false, reason: `${calc.component} must be calculated first` };
      return { ok: true, amountPaise: Math.round(base * calc.rate), basePaise: base, rate: calc.rate };
    }
  }
}
