import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { errorResponse } from "@/lib/http-error";
import { HERO_SLIDES_TAG, HeroSlideInput } from "@/lib/hero-slides";
import { HERO_PERMISSION, zodError } from "@/lib/hero-slides-admin";

type Ctx = { params: Promise<{ id: string }> };

/** PUT — replace a slide. */
export async function PUT(req: NextRequest, { params }: Ctx) {
  let session;
  try {
    session = await requirePermission(HERO_PERMISSION);
  } catch (err) {
    return errorResponse(err);
  }
  const { id } = await params;
  const parsed = HeroSlideInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return zodError(parsed.error);

  const exists = await prisma.heroSlide.findUnique({ where: { id }, select: { id: true } });
  if (!exists) return NextResponse.json({ error: "Slide not found" }, { status: 404 });

  const slide = await prisma.heroSlide.update({ where: { id }, data: parsed.data });
  await prisma.auditLog.create({
    data: { userId: session.userId, action: "HERO_SLIDE_UPDATE", entity: "HeroSlide", entityId: id, diff: { ...parsed.data } },
  });
  revalidateTag(HERO_SLIDES_TAG, { expire: 0 });
  return NextResponse.json({ slide });
}

/** DELETE — remove a slide. */
export async function DELETE(_req: NextRequest, { params }: Ctx) {
  let session;
  try {
    session = await requirePermission(HERO_PERMISSION);
  } catch (err) {
    return errorResponse(err);
  }
  const { id } = await params;
  const { count } = await prisma.heroSlide.deleteMany({ where: { id } });
  if (!count) return NextResponse.json({ error: "Slide not found" }, { status: 404 });
  await prisma.auditLog.create({ data: { userId: session.userId, action: "HERO_SLIDE_DELETE", entity: "HeroSlide", entityId: id } });
  revalidateTag(HERO_SLIDES_TAG, { expire: 0 });
  return NextResponse.json({ ok: true });
}
