import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { json, rateLimit } from "@/modules/pricing/server/http";

/** GET /api/v1/locations/rtos?state=AP[&pin=516001] — pin-mapped RTOs first. */
export async function GET(req: NextRequest) {
  const limited = await rateLimit(req, "loc", 120);
  if (limited) return limited;
  const state = (req.nextUrl.searchParams.get("state") || "").toUpperCase();
  const pin = req.nextUrl.searchParams.get("pin");
  if (!/^[A-Z]{2}$/.test(state)) return json({ error: "state must be a 2-letter state code" }, 400);
  if (pin && !/^\d{6}$/.test(pin)) return json({ error: "PIN must be 6 digits" }, 400);

  const [rtos, mapped] = await Promise.all([
    prisma.rtoOffice.findMany({ where: { stateCode: state, active: true }, orderBy: { code: "asc" } }),
    pin ? prisma.pinRtoMap.findMany({ where: { pin } }) : Promise.resolve([]),
  ]);
  const byCode = new Map(mapped.map((m) => [m.rtoCode, m.isDefault]));
  return json({
    rtos: rtos
      .map((r) => ({ code: r.code, name: r.name, mapped: byCode.has(r.code), is_default: byCode.get(r.code) ?? false, source: r.source }))
      .sort((a, b) => Number(b.mapped) - Number(a.mapped) || a.code.localeCompare(b.code)),
  });
}
