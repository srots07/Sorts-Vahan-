import { unstable_cache } from "next/cache";
import { z } from "zod";
import { prisma } from "./prisma";

/**
 * Admin-editable site settings (SiteSetting table, one JSON value per key).
 * Every value is validated with zod; an invalid or missing row falls back to the defaults below,
 * so the site never breaks because of a bad edit.
 */

/** Which catalogue models a pill matches. All provided conditions must hold. */
export const MatchRuleSchema = z.object({
  bodyTypes: z.array(z.string()).optional(),
  segments: z.array(z.string()).optional(),
  excludeBodyTypes: z.array(z.string()).optional(),
  excludeSegments: z.array(z.string()).optional(),
  fuels: z.array(z.string()).optional(),
});
export type MatchRule = z.infer<typeof MatchRuleSchema>;

const PillSchema = z.object({ label: z.string().min(1), match: MatchRuleSchema });
const RangeSchema = z.object({ label: z.string().min(1), min: z.number().int().min(0), max: z.number().int().positive().nullable() });

const BudgetGroupSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  /** Ex-showroom price ranges. One range = no tabs; several = underline tabs. */
  ranges: z.array(RangeSchema).min(1),
  pills: z.array(PillSchema).min(1),
});

export const BudgetSettingsSchema = z.object({
  CAR: z.array(BudgetGroupSchema).min(1),
  BIKE: z.array(BudgetGroupSchema).min(1),
});
export type BudgetSettings = z.infer<typeof BudgetSettingsSchema>;
export type BudgetGroup = z.infer<typeof BudgetGroupSchema>;

export const SocialSettingsSchema = z.object({
  instagram: z.string().url().nullable(),
  youtube: z.string().url().nullable(),
  x: z.string().url().nullable(),
  facebook: z.string().url().nullable(),
  linkedin: z.string().url().nullable(),
});
export type SocialSettings = z.infer<typeof SocialSettingsSchema>;

export const FeatureFlagsSchema = z.object({
  usedMarketplace: z.boolean(),
  usedPublicUploads: z.boolean(),
});
export type FeatureFlags = z.infer<typeof FeatureFlagsSchema>;

const SUB_COMPACT_SUV = ["Compact SUV", "Micro SUV"];

export const DEFAULT_SETTINGS = {
  budgets: {
    CAR: [
      {
        id: "car-under-10",
        label: "Under ₹10 Lakh",
        ranges: [{ label: "Under ₹10 Lakh", min: 0, max: 1_000_000 }],
        pills: [
          { label: "Sub-compact SUV", match: { bodyTypes: ["SUV"], segments: SUB_COMPACT_SUV } },
          { label: "Hatchback", match: { bodyTypes: ["Hatchback"] } },
          { label: "Sedan & others", match: { excludeBodyTypes: ["SUV", "Hatchback"] } },
        ],
      },
      {
        id: "car-above-10",
        label: "Above ₹10 Lakh",
        ranges: [
          { label: "10–20 Lakh", min: 1_000_000, max: 2_000_000 },
          { label: "20–30 Lakh", min: 2_000_000, max: 3_000_000 },
          { label: "Luxury", min: 3_000_000, max: null },
        ],
        pills: [
          { label: "SUV", match: { bodyTypes: ["SUV"], excludeSegments: SUB_COMPACT_SUV } },
          { label: "Sub-compact SUV", match: { bodyTypes: ["SUV"], segments: SUB_COMPACT_SUV } },
          { label: "Sedan & others", match: { excludeBodyTypes: ["SUV"] } },
        ],
      },
    ],
    BIKE: [
      {
        id: "bike-under-1",
        label: "Under ₹1 Lakh",
        ranges: [{ label: "Under ₹1 Lakh", min: 0, max: 100_000 }],
        pills: [
          { label: "Commuter", match: { bodyTypes: ["Commuter"] } },
          { label: "Scooter", match: { bodyTypes: ["Scooter", "Maxi-Scooter"] } },
          { label: "Electric", match: { fuels: ["Electric"] } },
        ],
      },
      {
        id: "bike-above-1",
        label: "Above ₹1 Lakh",
        ranges: [
          { label: "1–2 Lakh", min: 100_000, max: 200_000 },
          { label: "2–5 Lakh", min: 200_000, max: 500_000 },
          { label: "Premium", min: 500_000, max: null },
        ],
        pills: [
          { label: "Sports", match: { bodyTypes: ["Sports", "Super Bike"] } },
          { label: "Cruiser", match: { bodyTypes: ["Cruiser"] } },
          { label: "Adventure", match: { bodyTypes: ["Adventure", "Scrambler"] } },
          { label: "Street", match: { bodyTypes: ["Street", "Cafe Racer"] } },
        ],
      },
    ],
  } satisfies BudgetSettings,
  social: { instagram: null, youtube: null, x: null, facebook: null, linkedin: null } satisfies SocialSettings,
  features: {
    usedMarketplace: false,
    usedPublicUploads: false,
  } satisfies FeatureFlags,
};

export const SETTING_SCHEMAS = {
  budgets: BudgetSettingsSchema,
  social: SocialSettingsSchema,
  features: FeatureFlagsSchema,
} as const;
export type SettingKey = keyof typeof SETTING_SCHEMAS;
export type SettingValue<K extends SettingKey> = z.infer<(typeof SETTING_SCHEMAS)[K]>;

export const SETTINGS_TAG = "site-settings";

const loadAll = unstable_cache(
  async () => {
    const rows = await prisma.siteSetting.findMany();
    return Object.fromEntries(rows.map((r) => [r.key, r.value])) as Record<string, unknown>;
  },
  ["site-settings-v1"],
  { tags: [SETTINGS_TAG], revalidate: 3600 }
);

export async function getSetting<K extends SettingKey>(key: K): Promise<SettingValue<K>> {
  let raw: unknown;
  try {
    raw = (await loadAll())[key];
  } catch {
    raw = undefined; // DB unreachable: defaults keep the page rendering
  }
  const parsed = SETTING_SCHEMAS[key].safeParse(raw);
  return (parsed.success ? parsed.data : DEFAULT_SETTINGS[key]) as SettingValue<K>;
}

/** True when a catalogue model satisfies a pill's rule. */
export function matchesRule(
  m: { bodyType: string; segment: string; fuels: string[] },
  rule: MatchRule
): boolean {
  if (rule.bodyTypes && !rule.bodyTypes.includes(m.bodyType)) return false;
  if (rule.segments && !rule.segments.includes(m.segment)) return false;
  if (rule.excludeBodyTypes && rule.excludeBodyTypes.includes(m.bodyType)) return false;
  if (rule.excludeSegments && rule.excludeSegments.includes(m.segment)) return false;
  if (rule.fuels && !m.fuels.some((f) => rule.fuels!.some((x) => x.toLowerCase() === f.toLowerCase()))) return false;
  return true;
}
