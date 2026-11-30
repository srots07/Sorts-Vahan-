import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { RuleInputSchema } from "@/modules/pricing/rules/schema";
import { audit, bustPricing, pricingGuard } from "@/modules/pricing/server/admin";
import { json, zodError } from "@/modules/pricing/server/http";

/** POST — create a DRAFT rule. Rules are versioned: active rules are never edited in place. */
export async function POST(req: NextRequest) {
  const g = await pricingGuard("pricing.rule.edit");
  if (!g.ok) return g.res;
  const s = g.session;
  const parsed = RuleInputSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return zodError(parsed.error);
  const r = parsed.data;
  const rule = await prisma.pricingRule.create({
    data: { ...r, conditions: r.conditions, calc: r.calc, status: "DRAFT", createdBy: s.userId },
  });
  await audit(s.userId, "PRICING_RULE_CREATE", "PricingRule", rule.id, r);
  return json({ ok: true, rule });
}

const Patch = z.discriminatedUnion("action", [
  z.object({ action: z.literal("update"), id: z.string(), data: z.unknown() }),
  z.object({ action: z.literal("verify"), id: z.string(), retireOverlapping: z.boolean().default(false) }),
  z.object({ action: z.literal("retire"), id: z.string() }),
  z.object({ action: z.literal("supersede"), id: z.string() }),
]);

const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.map((y) => y.toUpperCase()).includes(x.toUpperCase()));

export async function PATCH(req: NextRequest) {
  const g = await pricingGuard("pricing.rule.edit");
  if (!g.ok) return g.res;
  const s = g.session;
  const parsed = Patch.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return zodError(parsed.error);
  const body = parsed.data;
  const rule = await prisma.pricingRule.findUnique({ where: { id: body.id } });
  if (!rule) return json({ error: "Rule not found" }, 404);

  if (body.action === "update") {
    if (rule.status !== "DRAFT") return json({ error: "Only DRAFT rules can be edited. Use “New version” for an active rule." }, 409);
    const data = RuleInputSchema.safeParse(body.data);
    if (!data.success) return zodError(data.error);
    const updated = await prisma.pricingRule.update({ where: { id: rule.id }, data: { ...data.data, conditions: data.data.conditions, calc: data.data.calc } });
    await audit(s.userId, "PRICING_RULE_UPDATE", "PricingRule", rule.id, { before: rule, after: data.data });
    return json({ ok: true, rule: updated });
  }

  if (body.action === "supersede") {
    // Start a new DRAFT version from an existing rule (the original stays untouched until the new one is verified).
    const { id: _id, createdAt: _c, updatedAt: _u, verifiedAt: _va, verifiedBy: _vb, status: _st, createdBy: _cb, ...rest } = rule;
    void _id; void _c; void _u; void _va; void _vb; void _st; void _cb;
    const draft = await prisma.pricingRule.create({
      data: { ...rest, conditions: rule.conditions ?? {}, calc: rule.calc ?? {}, effectiveFrom: new Date(), effectiveTo: null, status: "DRAFT", isSample: false, createdBy: s.userId },
    });
    await audit(s.userId, "PRICING_RULE_NEW_VERSION", "PricingRule", draft.id, { from: rule.id });
    return json({ ok: true, rule: draft });
  }

  if (body.action === "retire") {
    // Retiring a live rule changes prices on the site: same level as verifying.
    if (rule.status === "ACTIVE" && !g.permissions.has("pricing.rule.approve")) {
      return json({ error: 'Retiring an active rule needs the "pricing.rule.approve" permission' }, 403);
    }
    const updated = await prisma.pricingRule.update({ where: { id: rule.id }, data: { status: "RETIRED", effectiveTo: rule.effectiveTo ?? new Date() } });
    await audit(s.userId, "PRICING_RULE_RETIRE", "PricingRule", rule.id);
    bustPricing();
    return json({ ok: true, rule: updated });
  }

  // verify → ACTIVE (second person)
  if (!g.permissions.has("pricing.rule.approve")) return json({ error: 'Verifying needs the "pricing.rule.approve" permission' }, 403);
  if (rule.status !== "DRAFT") return json({ error: "Only DRAFT rules can be verified" }, 409);
  if (rule.createdBy && rule.createdBy === s.userId) return json({ error: "A second person must verify this rule (you created it)" }, 409);

  const overlapping = (
    await prisma.pricingRule.findMany({
      where: {
        status: "ACTIVE",
        component: rule.component,
        stateCode: rule.stateCode,
        vehicleType: rule.vehicleType,
        usage: rule.usage,
        priority: rule.priority,
        OR: [{ effectiveTo: null }, { effectiveTo: { gt: rule.effectiveFrom } }],
      },
    })
  ).filter((o) => sameSet(o.fuels, rule.fuels) && (rule.effectiveTo === null || o.effectiveFrom < rule.effectiveTo) && JSON.stringify(o.conditions) === JSON.stringify(rule.conditions));

  if (overlapping.length && !body.retireOverlapping) {
    return json({ error: "An active rule with the same scope overlaps these dates. End it at this rule's start date?", overlapping: overlapping.map((o) => o.id) }, 409);
  }
  await prisma.$transaction([
    ...overlapping.map((o) =>
      o.effectiveFrom >= rule.effectiveFrom
        ? prisma.pricingRule.update({ where: { id: o.id }, data: { status: "RETIRED" } })
        : prisma.pricingRule.update({ where: { id: o.id }, data: { effectiveTo: rule.effectiveFrom } })
    ),
    prisma.pricingRule.update({ where: { id: rule.id }, data: { status: "ACTIVE", verifiedBy: s.userId, verifiedAt: new Date(), isSample: false } }),
  ]);
  await audit(s.userId, "PRICING_RULE_VERIFY", "PricingRule", rule.id, { closed: overlapping.map((o) => o.id) });
  bustPricing();
  return json({ ok: true });
}
