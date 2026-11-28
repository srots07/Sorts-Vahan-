import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { HERO_SLIDES_TAG, HeroSlideInput } from "@/lib/hero-slides";
import { HERO_EDITORS, zodError } from "@/lib/hero-slides-admin";

/** GET — all slides (admin list, including inactive and scheduled). */
export async function GET() {
  try {
    await requireRole(HERO_EDITORS);
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const slides = await prisma.heroSlide.findMany({ orderBy: [{ order: "asc" }, { createdAt: "asc" }] });
  return NextResponse.json({ slides });
}

/** POST — create a slide. */
export async function POST(req: NextRequest) {
  let session;
  try {
    session = await requireRole(HERO_EDITORS);
  } catch {
    return NextResponse.json({ error: "Only admins can manage the home hero." }, { status: 403 });
  }
  const parsed = HeroSlideInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return zodError(parsed.error);

  const slide = await prisma.heroSlide.create({ data: parsed.data });
  await prisma.auditLog.create({
    data: { userId: session.userId, action: "HERO_SLIDE_CREATE", entity: "HeroSlide", entityId: slide.id, diff: { ...parsed.data } },
  });
  revalidateTag(HERO_SLIDES_TAG, { expire: 0 });
  return NextResponse.json({ slide }, { status: 201 });
}
