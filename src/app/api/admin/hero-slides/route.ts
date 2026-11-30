import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { errorResponse } from "@/lib/http-error";
import { HERO_SLIDES_TAG, HeroSlideInput } from "@/lib/hero-slides";
import { HERO_PERMISSION, zodError } from "@/lib/hero-slides-admin";

/** GET — all slides (admin list, including inactive and scheduled). */
export async function GET() {
  try {
    await requirePermission(HERO_PERMISSION);
  } catch (err) {
    return errorResponse(err);
  }
  const slides = await prisma.heroSlide.findMany({ orderBy: [{ order: "asc" }, { createdAt: "asc" }] });
  return NextResponse.json({ slides });
}

/** POST — create a slide. */
export async function POST(req: NextRequest) {
  let session;
  try {
    session = await requirePermission(HERO_PERMISSION);
  } catch (err) {
    return errorResponse(err);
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
