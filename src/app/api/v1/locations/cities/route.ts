import { NextRequest } from "next/server";
import { getCities } from "@/lib/catalog";
import { json, rateLimit } from "@/modules/pricing/server/http";

/** GET /api/v1/locations/cities?state=AP */
export async function GET(req: NextRequest) {
  const limited = await rateLimit(req, "loc", 120);
  if (limited) return limited;
  const state = (req.nextUrl.searchParams.get("state") || "").toUpperCase();
  if (!/^[A-Z]{2}$/.test(state)) return json({ error: "state must be a 2-letter state code" }, 400);
  const cities = (await getCities())
    .filter((c) => c.stateCode === state)
    .sort((a, b) => Number(b.isPopular) - Number(a.isPopular) || a.name.localeCompare(b.name))
    .map((c) => ({ id: c.id, name: c.name, slug: c.slug, state_code: c.stateCode, is_popular: c.isPopular }));
  return json({ cities }, 200, { "Cache-Control": "public, max-age=300" });
}
