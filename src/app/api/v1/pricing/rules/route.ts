import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { HttpError } from "@/lib/http-error";
import { requirePermission } from "@/lib/rbac";
import { json } from "@/modules/pricing/server/http";

/** GET /api/v1/pricing/rules?state=AP&component=ROAD_TAX (admin) — every version, newest first. */
export async function GET(req: NextRequest) {
  try {
    await requirePermission("pricing.rule.view");
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.message }, e.status);
    throw e;
  }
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
