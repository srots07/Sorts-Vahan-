import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCatalogModels } from "@/lib/catalog";
import { CITY_COOKIE } from "@/lib/city";

/**
 * Records one model-page view (the client dedupes per browser session).
 * Feeds the "Trending" rail (views in the last 7 days).
 */
export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { modelId?: unknown } | null;
  const modelId = typeof body?.modelId === "string" ? body.modelId : "";
  // Only count real, live models (cheap: the catalogue is cached).
  const exists = modelId && (await getCatalogModels()).some((m) => m.id === modelId);
  if (!exists) return NextResponse.json({ ok: false }, { status: 400 });

  await prisma.viewEvent.create({
    data: { modelId, citySlug: req.cookies.get(CITY_COOKIE)?.value?.slice(0, 60) ?? null },
  });
  return NextResponse.json({ ok: true });
}
