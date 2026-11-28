import { NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { CalculateError, CalculateSchema, calculateForRequest } from "@/modules/pricing/server/calculate";
import { json, rateLimit, zodError } from "@/modules/pricing/server/http";

/**
 * POST /api/v1/pricing/on-road/calculate
 * Body: { vehicle_variant_id, registration_location:{state_code, city_id?, pin?, rto_code?}, usage,
 *         insurance:{type, addons[]}, accessories[], apply_offers, is_financed, buyer_type?, offer_flags? }
 * Returns every line with its rule and source, TCS separately, and status ESTIMATE | DEALER_CONFIRMED | INCOMPLETE.
 */
export async function POST(req: NextRequest) {
  const limited = await rateLimit(req, "calc", 60);
  if (limited) return limited;
  const parsed = CalculateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return zodError(parsed.error);
  try {
    const session = await getSession();
    return json(await calculateForRequest(parsed.data, session?.userId ?? null));
  } catch (e) {
    if (e instanceof CalculateError) return json({ error: e.message }, e.status);
    console.error("[pricing] calculate failed", e);
    return json({ error: "Could not calculate the price right now" }, 500);
  }
}
