import { NextRequest } from "next/server";
import { getSession, isTwoFaValid, REQUIRE_ADMIN_2FA } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { CalculateError, CalculateSchema, calculateForRequest } from "@/modules/pricing/server/calculate";
import { json, rateLimit, zodError } from "@/modules/pricing/server/http";

/**
 * POST /api/v1/pricing/on-road/calculate
 * Body: { vehicle_variant_id, registration_location:{state_code, city_id?, pin?, rto_code?}, usage,
 *         insurance:{type, addons[]}, accessories[], apply_offers, is_financed, buyer_type?, offer_flags?, save_to_account? }
 * Returns every line with its rule and source, TCS separately, and status ESTIMATE | DEALER_CONFIRMED | INCOMPLETE.
 * `save_to_account: true` (signed-in only) also stores the quote under Account → Price calculations.
 */
export async function POST(req: NextRequest) {
  const limited = await rateLimit(req, "calc", 60);
  if (limited) return limited;
  const parsed = CalculateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return zodError(parsed.error);
  try {
    const session = await getSession();
    if (parsed.data.save_to_account && !session) {
      return json({ error: "Log in to save this price to your account.", loginRequired: true }, 401);
    }
    const canPriceDraft =
      Boolean(session) &&
      (!REQUIRE_ADMIN_2FA || isTwoFaValid(session)) &&
      ((await hasPermission(session, "vehicles.view")) || (await hasPermission(session, "pricing.rule.view")));
    return json(
      await calculateForRequest(parsed.data, session?.userId ?? null, {
        allowDraft: canPriceDraft,
      }),
    );
  } catch (e) {
    if (e instanceof CalculateError) return json({ error: e.message }, e.status);
    console.error("[pricing] calculate failed", e);
    return json({ error: "Could not calculate the price right now" }, 500);
  }
}
