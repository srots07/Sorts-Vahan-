import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { revalidateCatalog } from "@/lib/catalog";
import { errorResponse } from "@/lib/http-error";
import { imageRef, linkRef } from "@/lib/validation";

const PLACEMENTS = ["HOME_HERO", "HOME_RAIL", "LISTING_INLINE", "MODEL_SIDEBAR", "NEWS_INLINE", "SEARCH_TOP"] as const;
const DAY = 86_400_000;

const dateInput = z
  .string()
  .trim()
  .refine((v) => !Number.isNaN(Date.parse(v)), "Invalid date");

const AdSchema = z
  .object({
    advertiser: z.string().trim().min(2),
    title: z.string().trim().min(3),
    text: z.string().trim().min(5),
    cta: z.string().trim().min(2).default("Explore Offer"),
    link: linkRef,
    imageDesktop: imageRef,
    imageMobile: imageRef.optional(),
    placement: z.enum(PLACEMENTS),
    targetType: z.enum(["ALL", "CAR", "BIKE", "TRUCK", "AUTO"]).default("ALL"),
    targetCity: z.string().trim().optional(),
    priority: z.number().int().min(0).max(1000).default(10),
    startAt: dateInput.optional(),
    endAt: dateInput.optional(),
    status: z.enum(["ACTIVE", "PAUSED", "ENDED"]).optional(),
  })
  .refine((d) => !d.startAt || !d.endAt || Date.parse(d.endAt) > Date.parse(d.startAt), { message: "End date must be after start date", path: ["endAt"] });

const AdUpdateSchema = z.object({
  id: z.string().min(1),
  advertiser: z.string().trim().min(2).optional(),
  title: z.string().trim().min(3).optional(),
  text: z.string().trim().min(5).optional(),
  cta: z.string().trim().min(2).optional(),
  link: linkRef.optional(),
  imageDesktop: imageRef.optional(),
  imageMobile: imageRef.optional(),
  placement: z.enum(PLACEMENTS).optional(),
  targetType: z.enum(["ALL", "CAR", "BIKE", "TRUCK", "AUTO"]).optional(),
  targetCity: z.string().trim().optional(),
  priority: z.number().int().min(0).max(1000).optional(),
  startAt: dateInput.optional(),
  endAt: dateInput.optional(),
  status: z.enum(["ACTIVE", "PAUSED", "ENDED"]).optional(),
});

function targetingFrom(type: string | undefined, city: string | undefined) {
  const targeting: Record<string, unknown> = {};
  if (type && type !== "ALL") targeting.type = type;
  if (city && city !== "all") targeting.citySlugs = [city];
  return targeting;
}

const firstIssue = (e: z.ZodError) => {
  const i = e.issues[0];
  return i ? `${i.path.join(".") || "ad"}: ${i.message}` : "Invalid ad";
};

export async function POST(req: NextRequest) {
  try {
    const session = await requirePermission("ads.manage");
    const parsed = AdSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: firstIssue(parsed.error) }, { status: 400 });
    const d = parsed.data;

    const startAt = d.startAt ? new Date(d.startAt) : new Date();
    const ad = await prisma.ad.create({
      data: {
        advertiser: d.advertiser,
        title: d.title,
        text: d.text,
        cta: d.cta,
        link: d.link,
        imageDesktop: d.imageDesktop,
        imageMobile: d.imageMobile ?? d.imageDesktop,
        placement: d.placement,
        targeting: targetingFrom(d.targetType, d.targetCity) as object,
        startAt,
        endAt: d.endAt ? new Date(d.endAt) : new Date(startAt.getTime() + 30 * DAY),
        priority: d.priority,
        status: d.status ?? "ACTIVE",
      },
    });

    await prisma.auditLog.create({
      data: { userId: session.userId, action: "CREATE", entity: "Ad", entityId: ad.id, diff: { title: ad.title, placement: ad.placement } },
    });

    revalidateCatalog("ads");
    return NextResponse.json({ ok: true, ad });
  } catch (err) {
    return errorResponse(err);
  }
}

/** Quick status toggle (Pause / Resume). */
export async function PATCH(req: NextRequest) {
  try {
    const session = await requirePermission("ads.manage");
    const body = await req.json().catch(() => ({}));
    const adId = typeof body.adId === "string" ? body.adId.trim() : "";
    const status = typeof body.status === "string" ? body.status : "";
    if (!adId || !["ACTIVE", "PAUSED", "ENDED"].includes(status)) {
      return NextResponse.json({ error: "adId and a valid status are required" }, { status: 400 });
    }
    const ad = await prisma.ad.update({ where: { id: adId }, data: { status } });
    await prisma.auditLog.create({
      data: { userId: session.userId, action: "UPDATE_STATUS", entity: "Ad", entityId: ad.id, diff: { status } },
    });
    revalidateCatalog("ads");
    return NextResponse.json({ ok: true, ad });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await requirePermission("ads.manage");
    const parsed = AdUpdateSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: firstIssue(parsed.error) }, { status: 400 });
    const { id, targetType, targetCity, startAt, endAt, ...rest } = parsed.data;

    const current = await prisma.ad.findUnique({ where: { id } });
    if (!current) return NextResponse.json({ error: "Ad not found" }, { status: 404 });
    const nextStart = startAt ? new Date(startAt) : current.startAt;
    const nextEnd = endAt ? new Date(endAt) : current.endAt;
    if (nextEnd <= nextStart) return NextResponse.json({ error: "End date must be after start date" }, { status: 400 });

    const prevTargeting = (current.targeting ?? {}) as { type?: string; citySlugs?: string[] };
    const ad = await prisma.ad.update({
      where: { id },
      data: {
        ...rest,
        ...(targetType !== undefined || targetCity !== undefined
          ? {
              targeting: targetingFrom(
                targetType ?? prevTargeting.type ?? "ALL",
                targetCity ?? prevTargeting.citySlugs?.[0] ?? "all",
              ) as object,
            }
          : {}),
        startAt: nextStart,
        endAt: nextEnd,
      },
    });
    await prisma.auditLog.create({
      data: { userId: session.userId, action: "UPDATE", entity: "Ad", entityId: ad.id, diff: { title: ad.title, status: ad.status } },
    });
    revalidateCatalog("ads");
    return NextResponse.json({ ok: true, ad });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await requirePermission("ads.manage");
    const id = req.nextUrl.searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Ad id required" }, { status: 400 });

    await prisma.ad.delete({ where: { id } });
    await prisma.auditLog.create({
      data: { userId: session.userId, action: "DELETE", entity: "Ad", entityId: id },
    });
    revalidateCatalog("ads");
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
