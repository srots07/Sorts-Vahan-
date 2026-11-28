import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { json, rateLimit } from "@/modules/pricing/server/http";

/**
 * GET /api/v1/locations/pincodes/:pin
 * Auto-fills district/state from the India Post directory and lists candidate RTOs
 * (mapped RTOs first, then every active RTO in the state) for the user to confirm.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ pin: string }> }) {
  const limited = await rateLimit(req, "loc", 120);
  if (limited) return limited;
  const { pin } = await params;
  if (!/^\d{6}$/.test(pin)) return json({ error: "PIN must be 6 digits" }, 400);

  const offices = await prisma.pinCode.findMany({
    where: { pin },
    select: { officeName: true, stateCode: true, lat: true, lng: true, district: { select: { id: true, name: true } } },
    take: 50,
  });
  if (offices.length === 0) return json({ error: "PIN code not found" }, 404);

  const { stateCode, district } = offices[0];
  const [state, mapped, stateRtos, city] = await Promise.all([
    prisma.state.findUnique({ where: { code: stateCode } }),
    prisma.pinRtoMap.findMany({ where: { pin }, include: { rto: true }, orderBy: { isDefault: "desc" } }),
    prisma.rtoOffice.findMany({ where: { stateCode, active: true }, orderBy: { code: "asc" } }),
    prisma.city.findFirst({ where: { districtId: district.id }, orderBy: { isPopular: "desc" }, select: { id: true, name: true, slug: true } }),
  ]);
  const mappedCodes = new Set(mapped.map((m) => m.rtoCode));

  return json({
    pin,
    state: { code: stateCode, name: state?.name ?? stateCode },
    district: { id: district.id, name: district.name },
    city,
    offices: offices.map((o) => ({ name: o.officeName, lat: o.lat, lng: o.lng })),
    rto_candidates: [
      ...mapped.filter((m) => m.rto.active).map((m) => ({ code: m.rto.code, name: m.rto.name, is_default: m.isDefault, mapped: true })),
      ...stateRtos.filter((r) => !mappedCodes.has(r.code)).map((r) => ({ code: r.code, name: r.name, is_default: false, mapped: false })),
    ],
  });
}
