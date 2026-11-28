import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { json, rateLimit } from "@/modules/pricing/server/http";

/** GET /api/v1/pricing/history?variant=<id>&rto=AP04 — one point per day (latest snapshot that day). */
export async function GET(req: NextRequest) {
  const limited = await rateLimit(req, "price", 60);
  if (limited) return limited;
  const variantId = req.nextUrl.searchParams.get("variant") || "";
  const rto = req.nextUrl.searchParams.get("rto");
  if (!variantId) return json({ error: "variant is required" }, 400);
  const rows = await prisma.onroadPriceSnapshot.findMany({
    where: { variantId, ...(rto ? { rtoCode: rto.toUpperCase() } : {}), totalPaise: { not: null } },
    orderBy: { calculatedAt: "desc" },
    take: 400,
    select: { calculatedAt: true, totalPaise: true, status: true, rtoCode: true, stateCode: true },
  });
  const byDay = new Map<string, (typeof rows)[number]>();
  for (const r of rows) {
    const day = r.calculatedAt.toISOString().slice(0, 10);
    if (!byDay.has(day)) byDay.set(day, r);
  }
  return json({
    variant_id: variantId,
    points: [...byDay.entries()].map(([day, r]) => ({ day, total_paise: Number(r.totalPaise), status: r.status, rto_code: r.rtoCode, state_code: r.stateCode })).reverse(),
  });
}
