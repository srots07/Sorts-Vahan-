import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { audit, bustPricing, pricingGuard } from "@/modules/pricing/server/admin";
import { json, zodError } from "@/modules/pricing/server/http";

const Body = z.object({
  variant_id: z.string().min(1),
  rto_code: z.string().regex(/^[A-Z]{2}\d{1,3}[A-Z]?$/),
  dealer_name: z.string().min(2).max(120),
  quote_date: z.coerce.date(),
  lines: z
    .array(z.object({ label: z.string().min(1).max(80), amount_rupees: z.number().nonnegative().max(50_000_000) }))
    .min(1)
    .max(20),
  notes: z.string().max(500).optional(),
});

/**
 * POST — record a dealer-confirmed on-road quotation for a variant at an RTO.
 * Stored as a DEALER_CONFIRMED price snapshot; for 30 days the calculator shows it with a
 * "Dealer confirmed" badge instead of the estimate.
 */
export async function POST(req: NextRequest) {
  const g = await pricingGuard("vehicles.price.approve");
  if (!g.ok) return g.res;
  const s = g.session;
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return zodError(parsed.error);
  const b = parsed.data;
  const [variant, rto] = await Promise.all([prisma.variant.findUnique({ where: { id: b.variant_id } }), prisma.rtoOffice.findUnique({ where: { code: b.rto_code } })]);
  if (!variant) return json({ error: "Unknown variant" }, 400);
  if (!rto) return json({ error: "Unknown RTO" }, 400);

  const totalRupees = b.lines.reduce((t, l) => t + l.amount_rupees, 0);
  const snap = await prisma.onroadPriceSnapshot.create({
    data: {
      variantId: variant.id,
      stateCode: rto.stateCode,
      rtoCode: rto.code,
      status: "DEALER_CONFIRMED",
      calculatedAt: b.quote_date,
      createdBy: s.userId,
      inputs: { dealer: b.dealer_name, notes: b.notes ?? null, entered_by: s.userId },
      lines: b.lines.map((l) => ({
        component: "OTHER",
        label: l.label,
        amount_paise: Math.round(l.amount_rupees * 100),
        base_paise: null,
        rate: null,
        rule_id: null,
        source_title: `Dealer quotation · ${b.dealer_name}`,
        source_url: null,
        effective_from: b.quote_date.toISOString(),
        status: "OK",
      })),
      totalPaise: BigInt(Math.round(totalRupees * 100)),
      ruleIds: [],
    },
  });
  await audit(s.userId, "DEALER_CONFIRMED_PRICE", "OnroadPriceSnapshot", snap.id, b);
  bustPricing();
  return json({ ok: true, id: snap.id, total_rupees: totalRupees });
}
