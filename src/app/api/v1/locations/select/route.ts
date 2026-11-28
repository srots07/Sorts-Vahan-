import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { CITY_COOKIE } from "@/lib/city";
import { LOCATION_COOKIE } from "@/modules/pricing/server/data";
import { json, rateLimit, zodError } from "@/modules/pricing/server/http";

const Body = z.object({
  city_slug: z.string().min(1).max(80),
  pin: z.string().regex(/^\d{6}$/).nullable().optional(),
  rto_code: z.string().regex(/^[A-Z]{2}\d{1,3}[A-Z]?$/).nullable().optional(),
});

/**
 * POST /api/v1/locations/select — "Where will you register the vehicle?"
 * Validates that city, PIN and RTO all belong to the same state, then stores the choice in
 * cookies (and on the signed-in user's profile). Prices everywhere re-render for that state.
 */
export async function POST(req: NextRequest) {
  const limited = await rateLimit(req, "loc-select", 30);
  if (limited) return limited;
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return zodError(parsed.error);
  const { city_slug, pin, rto_code } = parsed.data;

  const city = await prisma.city.findUnique({ where: { slug: city_slug }, select: { slug: true, name: true, stateCode: true } });
  if (!city?.stateCode) return json({ error: "Unknown city" }, 400);
  if (pin) {
    const p = await prisma.pinCode.findFirst({ where: { pin }, select: { stateCode: true } });
    if (!p) return json({ error: "PIN code not found" }, 400);
    if (p.stateCode !== city.stateCode) return json({ error: "That PIN code is in a different state from the selected city" }, 400);
  }
  if (rto_code) {
    const r = await prisma.rtoOffice.findUnique({ where: { code: rto_code } });
    if (!r || r.stateCode !== city.stateCode) return json({ error: "That RTO is not in the selected state" }, 400);
  }

  const location = { stateCode: city.stateCode, citySlug: city.slug, pin: pin ?? null, rtoCode: rto_code ?? null };
  const session = await getSession();
  if (session) await prisma.user.update({ where: { id: session.userId }, data: { registrationLocation: location } }).catch(() => {});

  const res = json({ ok: true, location });
  const opts = { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" as const };
  res.cookies.set(CITY_COOKIE, city.slug, opts);
  res.cookies.set(LOCATION_COOKIE, JSON.stringify({ pin: location.pin, rtoCode: location.rtoCode }), opts);
  return res;
}
