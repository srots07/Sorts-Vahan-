import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { json, rateLimit } from "@/modules/pricing/server/http";

/**
 * GET /api/v1/locations/nearest?lat=..&lng=..
 * Used only to SUGGEST a city from browser geolocation; the user still confirms where they
 * will register the vehicle. Coordinates are not stored.
 */
export async function GET(req: NextRequest) {
  const limited = await rateLimit(req, "loc-near", 20);
  if (limited) return limited;
  const lat = Number(req.nextUrl.searchParams.get("lat"));
  const lng = Number(req.nextUrl.searchParams.get("lng"));
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < 5 || lat > 38 || lng < 66 || lng > 99) {
    return json({ error: "Location must be within India" }, 400);
  }
  for (const box of [0.15, 0.5, 1.5]) {
    const offices = await prisma.pinCode.findMany({
      where: { lat: { gte: lat - box, lte: lat + box }, lng: { gte: lng - box, lte: lng + box } },
      select: { pin: true, lat: true, lng: true, stateCode: true, districtId: true },
      take: 400,
    });
    if (!offices.length) continue;
    const best = offices.sort((a, b) => (a.lat! - lat) ** 2 + (a.lng! - lng) ** 2 - ((b.lat! - lat) ** 2 + (b.lng! - lng) ** 2))[0];
    const city = await prisma.city.findFirst({ where: { districtId: best.districtId }, orderBy: { isPopular: "desc" }, select: { name: true, slug: true, stateCode: true } });
    return json({ pin: best.pin, state_code: best.stateCode, city });
  }
  return json({ error: "No nearby PIN code found" }, 404);
}
