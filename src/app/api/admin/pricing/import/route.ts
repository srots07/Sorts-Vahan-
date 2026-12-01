import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { RuleInputSchema } from "@/modules/pricing/rules/schema";
import { getPricingDataset, resolveExShowroom } from "@/modules/pricing/server/data";
import { audit, bustPricing, pricingGuard } from "@/modules/pricing/server/admin";
import { json, zodError } from "@/modules/pricing/server/http";
import { httpUrl } from "@/lib/validation";

/**
 * POST { kind: "ex_showroom" | "rules", rows: [...], apply: boolean }
 * Rows come from an XLSX parsed in the browser. apply=false → diff preview; apply=true → write.
 * Ex-showroom: new versioned rows; the previous open row for the same variant+state is closed.
 * Rules: created as DRAFT (they still need a second person to verify).
 */
const Body = z.object({ kind: z.enum(["ex_showroom", "rules"]), rows: z.array(z.record(z.string(), z.unknown())).min(1).max(5000), apply: z.boolean().default(false) });

const ExRow = z.object({
  variant_id: z.string().min(1),
  state_code: z.string().regex(/^[A-Z]{2}$/).nullable().optional(),
  city_slug: z.string().min(1).nullable().optional(),
  price_rupees: z.coerce.number().int().positive(),
  effective_from: z.coerce.date(),
  source: z.string().min(3),
  source_url: httpUrl.nullable().optional(),
});

const parseJson = (v: unknown) => (typeof v === "string" && v.trim() ? JSON.parse(v) : v ?? undefined);

export async function POST(req: NextRequest) {
  const g = await pricingGuard("pricing.rule.edit");
  if (!g.ok) return g.res;
  const s = g.session;
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return zodError(parsed.error);
  const { kind, rows, apply } = parsed.data;

  if (kind === "ex_showroom") {
    const ds = await getPricingDataset();
    const [variantsList, citiesList] = await Promise.all([
      prisma.variant.findMany({ select: { id: true, name: true, exShowroomPrice: true, model: { select: { name: true } } } }),
      prisma.city.findMany({ select: { id: true, slug: true, stateCode: true } }),
    ]);
    const variants = new Map(variantsList.map((v) => [v.id, v]));
    const cityBySlug = new Map(citiesList.map((c) => [c.slug, c]));
    const preview: Array<{ row: number; variant: string; state: string; current: number | null; next: number; change: number | null; error?: string }> = [];
    const valid: Array<z.infer<typeof ExRow> & { cityId: string | null }> = [];
    rows.forEach((raw, i) => {
      const r = ExRow.safeParse({ ...raw, state_code: raw.state_code || null, city_slug: raw.city_slug ? String(raw.city_slug).trim().toLowerCase() : null });
      if (!r.success) return preview.push({ row: i + 2, variant: String(raw.variant_id ?? ""), state: String(raw.state_code ?? "ALL"), current: null, next: 0, change: null, error: r.error.issues[0]?.message });
      const v = variants.get(r.data.variant_id);
      if (!v) return preview.push({ row: i + 2, variant: r.data.variant_id, state: r.data.state_code ?? "ALL", current: null, next: r.data.price_rupees, change: null, error: "Unknown variant_id" });
      const city = r.data.city_slug ? cityBySlug.get(r.data.city_slug) : null;
      if (r.data.city_slug && !city) return preview.push({ row: i + 2, variant: `${v.model.name} ${v.name}`, state: r.data.state_code ?? "ALL", current: null, next: r.data.price_rupees, change: null, error: `Unknown city_slug "${r.data.city_slug}"` });
      const effectiveState = r.data.state_code ?? city?.stateCode ?? null;
      if (city && city.stateCode && effectiveState !== city.stateCode) return preview.push({ row: i + 2, variant: `${v.model.name} ${v.name}`, state: effectiveState ?? "ALL", current: null, next: r.data.price_rupees, change: null, error: `city_slug "${r.data.city_slug}" belongs to ${city.stateCode}` });
      const cur = resolveExShowroom(ds, v.id, effectiveState ?? "XX", r.data.effective_from, null, city?.id ?? null);
      const current = cur && (effectiveState ? cur.source.stateSpecific : !cur.source.stateSpecific) ? Math.round(cur.pricePaise / 100) : null;
      preview.push({ row: i + 2, variant: `${v.model.name} ${v.name}`, state: city ? `${effectiveState}/${city.slug}` : effectiveState ?? "ALL", current, next: r.data.price_rupees, change: current === null ? null : r.data.price_rupees - current });
      valid.push({ ...r.data, state_code: effectiveState, cityId: city?.id ?? null });
    });
    const errors = preview.filter((p) => p.error).length;
    if (!apply || errors) return json({ preview, errors, applied: false });

    for (const r of valid) {
      const stateCode = r.state_code ?? null;
      const cityId = r.cityId;
      await prisma.$transaction([
        prisma.exShowroomPrice.updateMany({
          where: { variantId: r.variant_id, stateCode, cityId, effectiveTo: null, effectiveFrom: { lt: r.effective_from } },
          data: { effectiveTo: r.effective_from },
        }),
        prisma.exShowroomPrice.create({
          data: { variantId: r.variant_id, stateCode, cityId, pricePaise: BigInt(r.price_rupees) * BigInt(100), effectiveFrom: r.effective_from, source: r.source, sourceUrl: r.source_url ?? null, updatedBy: s.userId },
        }),
        // An all-India price already in force is also the catalogue price (search, admin tables, fallbacks).
        ...(stateCode === null && cityId === null && r.effective_from <= new Date()
          ? [prisma.variant.update({ where: { id: r.variant_id }, data: { exShowroomPrice: r.price_rupees } })]
          : []),
      ]);
    }
    await audit(s.userId, "EX_SHOWROOM_IMPORT", "ExShowroomPrice", `${valid.length} rows`, preview);
    bustPricing();
    return json({ preview, errors: 0, applied: true });
  }

  // rules
  const preview: Array<{ row: number; summary: string; error?: string }> = [];
  const valid: Array<z.infer<typeof RuleInputSchema>> = [];
  rows.forEach((raw, i) => {
    try {
      const r = RuleInputSchema.safeParse({
        component: raw.component,
        stateCode: raw.state_code || null,
        vehicleType: raw.vehicle_type || null,
        fuels: typeof raw.fuels === "string" && raw.fuels ? raw.fuels.split(",").map((f) => f.trim()) : [],
        usage: raw.usage || "PRIVATE",
        conditions: parseJson(raw.conditions_json) ?? {},
        calc: parseJson(raw.calc_json),
        label: raw.label || null,
        effectiveFrom: raw.effective_from,
        effectiveTo: raw.effective_to || null,
        priority: raw.priority ? Number(raw.priority) : 0,
        sourceTitle: raw.source_title,
        sourceUrl: raw.source_url || null,
        notificationNo: raw.notification_no || null,
      });
      if (!r.success) throw new Error(`${r.error.issues[0]?.path.join(".")}: ${r.error.issues[0]?.message}`);
      preview.push({ row: i + 2, summary: `${r.data.stateCode ?? "National"} · ${r.data.component} · ${r.data.vehicleType ?? "any"} · ${r.data.calc.type} from ${r.data.effectiveFrom.toISOString().slice(0, 10)}` });
      valid.push(r.data);
    } catch (e) {
      preview.push({ row: i + 2, summary: "", error: e instanceof Error ? e.message : "Invalid row" });
    }
  });
  const errors = preview.filter((p) => p.error).length;
  if (!apply || errors) return json({ preview, errors, applied: false });
  await prisma.pricingRule.createMany({ data: valid.map((r) => ({ ...r, conditions: r.conditions, calc: r.calc, status: "DRAFT" as const, createdBy: s.userId })) });
  await audit(s.userId, "PRICING_RULE_IMPORT", "PricingRule", `${valid.length} drafts`, preview);
  return json({ preview, errors: 0, applied: true });
}
