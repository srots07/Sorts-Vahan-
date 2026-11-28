import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import type { AdPlacement, AdStatus } from "@prisma/client";

const AdSchema = z.object({
  advertiser: z.string().min(2),
  title: z.string().min(3),
  text: z.string().min(5),
  cta: z.string().min(2),
  link: z.string().url().refine((u) => u.startsWith("https://"), "Ad link must use https://"),
  imageDesktop: z.string().url(),
  placement: z.enum(["HOME_HERO", "HOME_RAIL", "LISTING_INLINE", "MODEL_SIDEBAR", "NEWS_INLINE", "SEARCH_TOP"]),
  targetType: z.enum(["ALL", "CAR", "BIKE"]).default("ALL"),
  targetCity: z.string().optional(),
  priority: z.number().int().default(10),
});

export async function POST(req: NextRequest) {
  try {
    const session = await requireRole(["SUPER_ADMIN", "ADMIN", "AD_MANAGER"]);
    const body = await req.json();
    const parsed = AdSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid ad" }, { status: 400 });
    }
    const d = parsed.data;
    const targeting: Record<string, unknown> = {};
    if (d.targetType !== "ALL") targeting.type = d.targetType;
    if (d.targetCity && d.targetCity !== "all") targeting.citySlugs = [d.targetCity];

    const ad = await prisma.ad.create({
      data: {
        advertiser: d.advertiser,
        title: d.title,
        text: d.text,
        cta: d.cta,
        link: d.link,
        imageDesktop: d.imageDesktop,
        imageMobile: d.imageDesktop,
        placement: d.placement,
        targeting: targeting as object,
        startAt: new Date(),
        endAt: new Date(Date.now() + 30 * 86400000),
        priority: d.priority,
        status: "ACTIVE",
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        action: "CREATE",
        entity: "Ad",
        entityId: ad.id,
        diff: { title: ad.title, placement: ad.placement },
      },
    });

    revalidatePath("/");
    revalidatePath("/new-bikes");
    revalidatePath("/new-cars");
    return NextResponse.json({ ok: true, ad });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed" }, { status: 403 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireRole(["SUPER_ADMIN", "ADMIN", "AD_MANAGER"]);
    const body = await req.json();
    const { adId, status } = body;
    const ad = await prisma.ad.update({
      where: { id: adId },
      data: { status: status as AdStatus },
    });
    await prisma.auditLog.create({
      data: { userId: session.userId, action: "UPDATE_STATUS", entity: "Ad", entityId: ad.id, diff: { status } },
    });
    revalidatePath("/");
    return NextResponse.json({ ok: true, ad });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed" }, { status: 403 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await requireRole(["SUPER_ADMIN", "ADMIN", "AD_MANAGER"]);
    const body = await req.json();
    const { id, title, text, placement, status } = body;
    if (!id) return NextResponse.json({ error: "Ad id required" }, { status: 400 });

    const ad = await prisma.ad.update({
      where: { id },
      data: {
        ...(typeof title === "string" ? { title } : {}),
        ...(typeof text === "string" ? { text } : {}),
        ...(typeof placement === "string" ? { placement: placement as AdPlacement } : {}),
        ...(typeof status === "string" ? { status: status as AdStatus } : {}),
      },
    });
    await prisma.auditLog.create({
      data: { userId: session.userId, action: "UPDATE", entity: "Ad", entityId: ad.id, diff: { title, status } },
    });
    revalidatePath("/");
    return NextResponse.json({ ok: true, ad });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed" }, { status: 403 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await requireRole(["SUPER_ADMIN", "ADMIN", "AD_MANAGER"]);
    const id = req.nextUrl.searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Ad id required" }, { status: 400 });

    await prisma.ad.delete({ where: { id } });
    await prisma.auditLog.create({
      data: { userId: session.userId, action: "DELETE", entity: "Ad", entityId: id },
    });
    revalidatePath("/");
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed" }, { status: 403 });
  }
}
