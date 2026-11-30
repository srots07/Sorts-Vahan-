import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveAds } from "@/lib/catalog";
import { kv, clientIp, rateLimit } from "@/modules/pricing/server/http";

/**
 * Ad impression / click tracking (feeds Admin → Ads CTR). Only live ads count, a visitor is rate-limited, and the
 * same visitor counts at most once per ad, event kind and hour — so reloading a page can't inflate the numbers.
 */
export async function POST(req: NextRequest) {
  const limited = await rateLimit(req, "ad-event", 120);
  if (limited) return limited;

  const body = await req.json().catch(() => ({}));
  const { adId, kind, page, city } = body as { adId?: unknown; kind?: unknown; page?: unknown; city?: unknown };
  if (typeof adId !== "string" || (kind !== "IMPRESSION" && kind !== "CLICK")) {
    return NextResponse.json({ error: "Invalid ad event" }, { status: 400 });
  }
  const live = (await getActiveAds()).some((a) => a.id === adId);
  if (!live) return NextResponse.json({ ok: false, ignored: "unknown or inactive ad" });

  const hour = Math.floor(Date.now() / 3_600_000);
  const seen = await kv()
    .incr(`ad:${adId}:${kind}:${clientIp(req)}:${hour}`, 3600)
    .catch(() => 1);
  if (seen > 1) return NextResponse.json({ ok: true, deduped: true });

  await prisma.adEvent.create({
    data: {
      adId,
      kind,
      page: typeof page === "string" ? page.slice(0, 120) : "/",
      city: typeof city === "string" ? city.slice(0, 60) : null,
    },
  });
  return NextResponse.json({ ok: true });
}
