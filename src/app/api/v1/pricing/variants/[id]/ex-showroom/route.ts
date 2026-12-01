import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getPricingDataset, resolveExShowroom } from "@/modules/pricing/server/data";
import { json, rateLimit } from "@/modules/pricing/server/http";

/** GET /api/v1/pricing/variants/:id/ex-showroom?state=AP[&city_id=...] */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const limited = await rateLimit(req, "price", 120);
  if (limited) return limited;
  const { id } = await params;
  const state = (req.nextUrl.searchParams.get("state") || "").toUpperCase();
  const cityId = req.nextUrl.searchParams.get("city_id") || null;
  if (!/^[A-Z]{2}$/.test(state)) return json({ error: "state must be a 2-letter state code" }, 400);
  const variant = await prisma.variant.findUnique({ where: { id }, select: { id: true, exShowroomPrice: true } });
  if (!variant) return json({ error: "Variant not found" }, 404);
  const ex = resolveExShowroom(await getPricingDataset(), id, state, new Date(), variant.exShowroomPrice, cityId);
  return json({
    variant_id: id,
    state_code: state,
    price_paise: ex?.pricePaise ?? null,
    source: ex?.source.title ?? null,
    source_url: ex?.source.url ?? null,
    state_specific: ex?.source.stateSpecific ?? false,
    effective_from: ex?.source.effectiveFrom?.toISOString() ?? null,
  });
}
