import { z } from "zod";
import { RULE_COMPONENTS } from "../types";
import { httpUrl } from "@/lib/validation";

const base = z.enum(["EX_SHOWROOM", "EX_SHOWROOM_EXCL_GST", "INVOICE"]);
const rate = z.number().min(0).max(1);
const slabs = z
  .array(z.object({ upTo: z.number().positive().nullable(), rate }))
  .min(1)
  .refine((s) => s[s.length - 1].upTo === null, "The last slab must have upTo: null")
  .refine((s) => s.slice(0, -1).every((x, i, a) => x.upTo !== null && (i === 0 || x.upTo > a[i - 1].upTo!)), "Slab upTo values must increase");
const amountSlabs = z
  .array(z.object({ upTo: z.number().positive().nullable(), amount: z.number().min(0) }))
  .min(1)
  .refine((s) => s[s.length - 1].upTo === null, "The last slab must have upTo: null");
const weightSlabs = z
  .array(z.object({ upTo: z.number().positive().nullable(), amount: z.number().min(0).optional(), perStep: z.number().min(0).optional(), stepKg: z.number().positive().optional(), aboveKg: z.number().min(0).optional() }))
  .min(1)
  .refine((s) => s[s.length - 1].upTo === null, "The last slab must have upTo: null")
  .refine((s) => s.slice(0, -1).every((x, i, a) => x.upTo !== null && (i === 0 || x.upTo > a[i - 1].upTo!)), "Slab upTo values must increase")
  .refine((s) => s.every((x) => x.amount !== undefined || x.perStep !== undefined), "Each slab needs amount or perStep");

/** calc JSON (amounts in rupees, rates as fractions: 0.12 = 12%). */
export const CalcSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("percent"), base, rate }),
  z.object({ type: z.literal("slab"), base, slabs, mode: z.enum(["WHOLE", "MARGINAL"]) }),
  z.object({ type: z.literal("fixed"), amount: z.number().min(0) }),
  z.object({ type: z.literal("cc_slab"), slabs: amountSlabs }),
  z.object({ type: z.literal("kw_slab"), slabs: amountSlabs }),
  z.object({ type: z.literal("gvw_slab"), slabs: weightSlabs, period: z.enum(["ONE_TIME", "ANNUAL", "QUARTERLY"]) }),
  z.object({ type: z.literal("percent_of_component"), component: z.enum(RULE_COMPONENTS), rate }),
  z.object({ type: z.literal("exempt") }),
]);

export const ConditionsSchema = z
  .object({
    price_min: z.number().min(0),
    price_max: z.number().min(0),
    price_gt: z.number().min(0),
    price_lt: z.number().min(0),
    cc_min: z.number().min(0),
    cc_max: z.number().min(0),
    kw_min: z.number().min(0),
    kw_max: z.number().min(0),
    seating_min: z.number().int().min(1),
    seating_max: z.number().int().min(1),
    weight_min: z.number().min(0),
    weight_max: z.number().min(0),
    length_min_mm: z.number().int().min(0),
    length_max_mm: z.number().int().min(0),
    age_max_years: z.number().min(0),
    buyer_type: z.array(z.enum(["INDIVIDUAL", "COMPANY"])),
    registration_type: z.array(z.enum(["STATE", "BH"])),
    is_financed: z.boolean(),
    body_types: z.array(z.string()),
    rto_codes: z.array(z.string().regex(/^[A-Z]{2}\d{1,3}[A-Z]?$/)),
    city_ids: z.array(z.string().min(1)),
  })
  .partial()
  .strict();

export const RuleInputSchema = z
  .object({
    component: z.enum(RULE_COMPONENTS),
    stateCode: z.string().regex(/^[A-Z]{2}$/).nullable(),
    vehicleType: z.enum(["CAR", "BIKE", "TRUCK", "AUTO", "BUS"]).nullable(),
    fuels: z.array(z.string().min(1)).default([]),
    usage: z.enum(["PRIVATE", "COMMERCIAL"]).default("PRIVATE"),
    conditions: ConditionsSchema.default({}),
    calc: CalcSchema,
    label: z.string().max(120).nullable().default(null),
    effectiveFrom: z.coerce.date(),
    effectiveTo: z.coerce.date().nullable().default(null),
    priority: z.number().int().min(0).max(1000).default(0),
    sourceTitle: z.string().min(3, "Source title is required").max(300),
    sourceUrl: httpUrl.nullable().default(null),
    notificationNo: z.string().max(120).nullable().default(null),
  })
  .refine((r) => !r.effectiveTo || r.effectiveTo > r.effectiveFrom, { message: "effectiveTo must be after effectiveFrom", path: ["effectiveTo"] });
export type RuleInput = z.infer<typeof RuleInputSchema>;
