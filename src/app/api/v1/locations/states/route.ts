import { NextRequest } from "next/server";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { json, rateLimit } from "@/modules/pricing/server/http";
import { PRICING_TAG } from "@/modules/pricing/server/data";

const loadStates = unstable_cache(
  async () => {
    const [states, ruleStates] = await Promise.all([
      prisma.state.findMany({ orderBy: { name: "asc" } }),
      prisma.pricingRule.findMany({ where: { status: "ACTIVE", component: "ROAD_TAX", stateCode: { not: null } }, distinct: ["stateCode"], select: { stateCode: true } }),
    ]);
    const priced = new Set(ruleStates.map((r) => r.stateCode));
    return states.map((s) => ({ code: s.code, name: s.name, has_pricing: priced.has(s.code) }));
  },
  ["v1-states"],
  { tags: [PRICING_TAG], revalidate: 3600 }
);

/** GET /api/v1/locations/states */
export async function GET(req: NextRequest) {
  const limited = await rateLimit(req, "loc", 120);
  if (limited) return limited;
  return json({ states: await loadStates() }, 200, { "Cache-Control": "public, max-age=300" });
}
