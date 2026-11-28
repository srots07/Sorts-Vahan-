/**
 * "Sorts Vahan India Vehicle Data Pack (Nov 2026)" → this app's Brand / Model / PricingRule rows.
 *
 * Pure mapping only (no database, no filesystem), so it can be unit-tested and dry-run.
 * scripts/import-data-pack.ts reads the pack and applies the result.
 *
 * What the pack contains: brands (+ logos, 30 of them placeholders), models with body type, fuel,
 * status and expected-launch text, and state road-tax / fee tables. It has NO variants, prices,
 * specs or photos, so models are imported as DRAFT for an admin to complete and publish, and
 * pricing rules as DRAFT for a second person to verify (the app's maker-checker rule).
 */
import { parseCsv } from "@/lib/csv";
import { RuleInputSchema, type RuleInput } from "@/modules/pricing/rules/schema";

export const PACK_TAG = "Sorts Vahan data pack (Nov 2026)";
/** Rules are dated to the pack's compilation date; they stay DRAFT until verified anyway. */
export const PACK_EFFECTIVE_FROM = new Date("2026-11-28T00:00:00.000Z");

// ---------- CSV ----------

export function csvObjects(text: string): Record<string, string>[] {
  const [header, ...rows] = parseCsv(text.replace(/^\uFEFF/, ""));
  return rows.map((r) => Object.fromEntries(header.map((h, i) => [h.trim(), (r[i] ?? "").trim()])));
}

export type PackBrand = { type: "car" | "bike"; brand: string; brand_slug: string; origin: string; official_site: string; logo_file: string; logo_source: string };
export type PackModel = { type: "car" | "bike"; status: "current" | "upcoming"; brand: string; model: string; model_slug: string; body_type: string; fuel: string; expected_launch: string };

// ---------- Brands ----------

/**
 * Pack brand → existing DB brand, where the DB already models the same maker differently.
 * The DB keeps separate two-wheeler brands for Honda and Suzuki, and calls Hero MotoCorp "hero".
 */
export const BRAND_ALIASES: Record<string, string> = {
  "bike:honda": "honda-bikes",
  "bike:suzuki": "suzuki-bikes",
  "bike:hero-motocorp": "hero",
};

export type DbBrand = { id: string; slug: string; type: "CAR" | "BIKE" | "BOTH"; logo: string };

export type BrandPlan =
  | { action: "update-logo"; packKey: string; slug: string; logo: string }
  | { action: "keep"; packKey: string; slug: string; reason: string }
  | { action: "create"; packKey: string; data: { name: string; slug: string; type: "CAR" | "BIKE"; logo: string; country: string; about: string; isActive: boolean } };

export const isPlaceholderLogo = (b: PackBrand) => /placeholder/i.test(b.logo_source);
const avatar = (name: string, type: "car" | "bike") =>
  `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=${type === "car" ? "1F3FD1" : "FF5A36"}&color=fff&bold=true`;

/**
 * @param publicLogo pack logo_file → public URL when the real logo was copied into public/, else null.
 * New brands are created inactive: their models arrive as DRAFT, so an active brand would publish an
 * empty brand page and home tile.
 */
export function planBrands(pack: PackBrand[], db: DbBrand[], publicLogo: (b: PackBrand) => string | null): BrandPlan[] {
  const bySlug = new Map(db.map((b) => [b.slug, b]));
  return pack.map((b) => {
    const packKey = `${b.type}:${b.brand_slug}`;
    const type = b.type === "car" ? "CAR" : "BIKE";
    let slug = BRAND_ALIASES[packKey] ?? b.brand_slug;
    // Same slug already used by a brand of the other kind: follow the DB's "<slug>-bikes" convention.
    const clash = bySlug.get(slug);
    if (clash && clash.type !== type && clash.type !== "BOTH") slug = `${b.brand_slug}-${b.type === "car" ? "cars" : "bikes"}`;
    const logo = isPlaceholderLogo(b) ? null : publicLogo(b);
    const existing = bySlug.get(slug);
    if (existing) {
      if (!logo) return { action: "keep", packKey, slug, reason: isPlaceholderLogo(b) ? "pack logo is a placeholder" : "logo file not found" };
      if (existing.logo === logo) return { action: "keep", packKey, slug, reason: "logo already set" };
      return { action: "update-logo", packKey, slug, logo };
    }
    return {
      action: "create",
      packKey,
      data: { name: b.brand, slug, type, logo: logo ?? avatar(b.brand, b.type), country: b.origin, about: "", isActive: false },
    };
  });
}

// ---------- Models ----------

export type ModelPlan = {
  packKey: string;
  brandSlug: string;
  data: {
    name: string;
    slug: string;
    type: "CAR" | "BIKE";
    bodyType: string;
    segment: string;
    status: "DRAFT";
    summary: string;
    dataSource: string;
    isSample: false;
  };
};

/** Brand slug a pack model belongs to, after aliasing (same rule as planBrands). */
export function brandSlugFor(plans: BrandPlan[], type: "car" | "bike", packBrandSlug: string): string | undefined {
  const p = plans.find((x) => x.packKey === `${type}:${packBrandSlug}`);
  return p ? (p.action === "create" ? p.data.slug : p.slug) : undefined;
}

/** Slug from a model name; "+" is kept as "plus" ("Roadster X+" → "roadster-x-plus"). */
export const nameSlug = (name: string) =>
  name.toLowerCase().replace(/\+/g, " plus ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export function planModels(pack: PackModel[], packBrands: PackBrand[], brandPlans: BrandPlan[]): ModelPlan[] {
  const brandSlugByName = new Map(packBrands.map((b) => [`${b.type}:${b.brand}`, b.brand_slug]));
  // Model.slug is unique across the catalogue. A slug shared by models of different brands gets a brand
  // prefix; a slug shared within one brand (pack data error, e.g. "Roadster X+" listed as "roadster-x")
  // is rebuilt from the model name.
  const bySlug = new Map<string, PackModel[]>();
  for (const m of pack) bySlug.set(m.model_slug, [...(bySlug.get(m.model_slug) ?? []), m]);

  const plans = pack.map((m): ModelPlan => {
    const packBrandSlug = brandSlugByName.get(`${m.type}:${m.brand}`);
    if (!packBrandSlug) throw new Error(`Model "${m.model}" references unknown ${m.type} brand "${m.brand}"`);
    const brandSlug = brandSlugFor(brandPlans, m.type, packBrandSlug);
    if (!brandSlug) throw new Error(`No brand plan for ${m.type}:${packBrandSlug}`);
    const sharing = bySlug.get(m.model_slug)!;
    const prefix = new Set(sharing.map((x) => x.brand)).size > 1 ? `${packBrandSlug}-` : "";
    const sameBrand = sharing.filter((x) => x.brand === m.brand).length > 1;
    const slug = prefix + (sameBrand ? nameSlug(m.model) || m.model_slug : m.model_slug);
    const upcoming = m.status === "upcoming";
    const launch = upcoming && m.expected_launch ? ` Expected launch: ${m.expected_launch}.` : "";
    return {
      packKey: `${m.type}:${packBrandSlug}/${m.model_slug}`,
      brandSlug,
      data: {
        name: m.model,
        slug,
        type: m.type === "car" ? "CAR" : "BIKE",
        bodyType: m.body_type,
        segment: m.body_type,
        status: "DRAFT",
        summary: `${m.brand} ${m.model}: ${m.body_type.toLowerCase()}, ${m.fuel || "fuel not listed"}.${launch}`,
        // Tells the admin what the pack listed it as, so they publish it with the right status.
        dataSource: `${PACK_TAG}; listed as ${upcoming ? `UPCOMING${m.expected_launch ? ` (${m.expected_launch})` : ""}` : "LAUNCHED"}; fuel ${m.fuel || "n/a"}`,
        isSample: false,
      },
    };
  });
  // Fail before writing anything rather than letting the database silently drop a row.
  const seen = new Map<string, string>();
  for (const p of plans) {
    const other = seen.get(p.data.slug);
    if (other) throw new Error(`Slug "${p.data.slug}" would be used by both ${other} and ${p.packKey}`);
    seen.set(p.data.slug, p.packKey);
  }
  return plans;
}

// ---------- Pricing rules ----------

type Slabs = Array<[number | null, number]>;
export type PackState = {
  car: Slabs;
  bike: Slabs;
  car_diesel?: Slabs;
  car_cng?: Slabs;
  car_electric?: Slabs;
  cess?: number;
  fees_car: number;
  fees_bike: number;
  verified?: string;
  notes?: string;
};
export type PackPricing = { states: Record<string, PackState>; fastag?: number };

/** Pack "North-East (others)" covers every NE state except Assam (listed separately). */
const NE_OTHERS = ["AR", "MN", "ML", "MZ", "NL", "SK", "TR"];
const normName = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z]/g, "");

/** Pack state name → state codes, resolved against the DB's State table. */
export function stateCodesFor(packName: string, dbStates: Array<{ code: string; name: string }>): string[] {
  if (/north-east/i.test(packName)) return NE_OTHERS.filter((c) => dbStates.some((s) => s.code === c));
  const hit = dbStates.find((s) => normName(s.name) === normName(packName));
  return hit ? [hit.code] : [];
}

/** Pack slabs [[upToRupees|null, percent]] → calc (whole-value slab: the bracket's rate applies to the full price). */
export function slabCalc(slabs: Slabs): RuleInput["calc"] {
  const rate = (pct: number) => Math.round((pct / 100) * 1e6) / 1e6;
  if (slabs.length === 1 && slabs[0][0] === null) return { type: "percent", base: "EX_SHOWROOM", rate: rate(slabs[0][1]) };
  return { type: "slab", base: "EX_SHOWROOM", mode: "WHOLE", slabs: slabs.map(([upTo, pct]) => ({ upTo, rate: rate(pct) })) };
}

export function planStateRules(packName: string, st: PackState, stateCode: string): RuleInput[] {
  const src = st.verified ? `${PACK_TAG}: ${st.verified}`.slice(0, 300) : `${PACK_TAG}: approximate public road-tax table, verify against a real quote`;
  const note = st.notes ? ` (pack note: ${st.notes})` : "";
  const label = (s: string) => `${s}${note}`.slice(0, 120);
  const rule = (r: Partial<RuleInput> & Pick<RuleInput, "component" | "vehicleType" | "calc">): RuleInput =>
    RuleInputSchema.parse({
      stateCode,
      fuels: [],
      usage: "PRIVATE",
      conditions: {},
      label: null,
      effectiveFrom: PACK_EFFECTIVE_FROM,
      effectiveTo: null,
      priority: 10,
      sourceTitle: src,
      sourceUrl: null,
      notificationNo: null,
      ...r,
    });

  const rules: RuleInput[] = [
    rule({ component: "ROAD_TAX", vehicleType: "CAR", calc: slabCalc(st.car), label: label(`${packName} car road tax`) }),
    rule({ component: "ROAD_TAX", vehicleType: "BIKE", calc: slabCalc(st.bike), label: label(`${packName} two-wheeler road tax`) }),
    rule({ component: "REGISTRATION", vehicleType: "CAR", calc: { type: "fixed", amount: st.fees_car }, label: "Registration & other fees" }),
    rule({ component: "REGISTRATION", vehicleType: "BIKE", calc: { type: "fixed", amount: st.fees_bike }, label: "Registration & other fees" }),
  ];
  // Fuel-specific car tables override the default one (higher priority, as the existing EV rules do).
  const fuelTables: Array<[keyof PackState, string, number]> = [["car_diesel", "Diesel", 15], ["car_cng", "CNG", 15], ["car_electric", "Electric", 20]];
  for (const [key, fuel, priority] of fuelTables) {
    const t = st[key] as Slabs | undefined;
    if (t) rules.push(rule({ component: "ROAD_TAX", vehicleType: "CAR", fuels: [fuel], priority, calc: slabCalc(t), label: label(`${packName} ${fuel.toLowerCase()} car road tax`) }));
  }
  // The pack applies cess as a percentage of the road tax, for cars and bikes.
  if (st.cess) rules.push(rule({ component: "CESS", vehicleType: null, calc: { type: "percent_of_component", component: "ROAD_TAX", rate: st.cess / 100 }, label: `${packName} cess on road tax (${st.cess}%)` }));
  return rules;
}

export function planNationalRules(p: PackPricing): RuleInput[] {
  if (!p.fastag) return [];
  return [
    RuleInputSchema.parse({
      component: "FASTAG",
      stateCode: null,
      vehicleType: "CAR",
      calc: { type: "fixed", amount: p.fastag },
      label: "FASTag",
      effectiveFrom: PACK_EFFECTIVE_FROM,
      priority: 10,
      sourceTitle: `${PACK_TAG}: FASTag charge for cars`,
    }),
  ];
}
