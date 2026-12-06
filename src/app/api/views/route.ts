import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCatalogModels } from "@/lib/catalog";
import { CITY_COOKIE } from "@/lib/city";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rate-limit";

const NO_STORE = { "Cache-Control": "no-store" } as const;

/**
 * Records one model-page view (the client dedupes per browser session).
 * Feeds the "Trending" rail (views in the last 7 days).
 *
 * Public and unauthenticated, so it is rate-limited per IP and also deduplicated
 * per IP + model (one count per 30 minutes) to keep the table from being spammed.
 */
export async function POST(req: NextRequest) {
  const ip = getClientIp(req);

  const ipLimit = await checkRateLimit({ key: `views:ip:${ip}`, limit: 120, windowSec: 60 });
  if (!ipLimit.ok) return rateLimitResponse(ipLimit.retryAfterSec);

  const body = (await req.json().catch(() => null)) as { modelId?: unknown } | null;
  const modelId = typeof body?.modelId === "string" ? body.modelId : "";
  // Only count real, live models (cheap: the catalogue is cached).
  const exists = modelId && (await getCatalogModels()).some((m) => m.id === modelId);
  if (!exists) return NextResponse.json({ ok: false }, { status: 400, headers: NO_STORE });

  // Dedupe: `limit: 1` means only the first hit in the window is counted.
  const dedupe = await checkRateLimit({ key: `views:model:${ip}:${modelId}`, limit: 1, windowSec: 30 * 60 });
  if (!dedupe.ok) return NextResponse.json({ ok: true, counted: false }, { headers: NO_STORE });

  await prisma.viewEvent.create({
    data: { modelId, citySlug: req.cookies.get(CITY_COOKIE)?.value?.slice(0, 60) ?? null },
  });
  return NextResponse.json({ ok: true, counted: true }, { headers: NO_STORE });
}
