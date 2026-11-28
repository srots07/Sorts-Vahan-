import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getPricingDataset, offersFor } from "@/modules/pricing/server/data";
import { json, rateLimit } from "@/modules/pricing/server/http";

/** GET /api/v1/pricing/offers?variant=<id>&rto=AP04 (or &state=AP) — offers valid for that location, with conditions. */
export async function GET(req: NextRequest) {
  const limited = await rateLimit(req, "price", 120);
  if (limited) return limited;
  const variantId = req.nextUrl.searchParams.get("variant") || "";
  const rtoCode = req.nextUrl.searchParams.get("rto");
  const cityId = req.nextUrl.searchParams.get("city");
  let state = (req.nextUrl.searchParams.get("state") || "").toUpperCase();
  const variant = await prisma.variant.findUnique({ where: { id: variantId }, select: { id: true, modelId: true } });
  if (!variant) return json({ error: "Variant not found" }, 404);
  if (rtoCode) state = (await prisma.rtoOffice.findUnique({ where: { code: rtoCode.toUpperCase() } }))?.stateCode ?? state;
  if (!/^[A-Z]{2}$/.test(state)) return json({ error: "Provide rto or state" }, 400);
  const offers = offersFor(await getPricingDataset(), { modelId: variant.modelId, variantId: variant.id, stateCode: state, cityId }).filter(
    (o) => o.validTo >= new Date()
  );
  return json({ state_code: state, offers });
}
