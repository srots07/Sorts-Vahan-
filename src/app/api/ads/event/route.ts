import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const { adId, kind, page, city } = body;
  if (!adId || (kind !== "IMPRESSION" && kind !== "CLICK")) {
    return NextResponse.json({ error: "Invalid ad event" }, { status: 400 });
  }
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

