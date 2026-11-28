import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, isAdminRole } from "@/lib/auth";
import { json } from "@/modules/pricing/server/http";

/** GET /api/v1/pricing/rules?state=AP&component=ROAD_TAX (admin) — every version, newest first. */
export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session || !isAdminRole(session.role)) return json({ error: "Admins only" }, 403);
  const state = req.nextUrl.searchParams.get("state");
  const component = req.nextUrl.searchParams.get("component");
  const rules = await prisma.pricingRule.findMany({
    where: {
      ...(state ? { OR: [{ stateCode: state.toUpperCase() }, { stateCode: null }] } : {}),
      ...(component ? { component: component as never } : {}),
    },
    orderBy: [{ stateCode: "asc" }, { component: "asc" }, { effectiveFrom: "desc" }],
    take: 500,
  });
  return json({ rules });
}
