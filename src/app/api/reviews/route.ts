import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { rateLimit } from "@/modules/pricing/server/http";

const ReviewSchema = z.object({
  modelId: z.string().min(1),
  title: z.string().min(4).max(120),
  body: z.string().min(15).max(1500),
  ownershipMonths: z.number().int().min(0).max(240).default(6),
  kmDriven: z.number().int().min(0).max(500000).default(5000),
  reportedMileage: z.number().min(0).max(150).optional(),
  ratings: z.object({
    design: z.number().min(1).max(5),
    performance: z.number().min(1).max(5),
    comfort: z.number().min(1).max(5),
    mileage: z.number().min(1).max(5),
    value: z.number().min(1).max(5),
    service: z.number().min(1).max(5),
  }),
});

const HELPFUL_COOKIE = "sv_helpful";

export async function POST(req: NextRequest) {
  // Per-IP limit (account lockouts and OTP limits only protect one account/email at a time).
  const limited = await rateLimit(req, "review", 20, 600);
  if (limited) return limited;

  const body = await req.json().catch(() => null);

  // "Was this helpful?" — only on published reviews, once per browser.
  if (body?.action === "helpful" && typeof body.reviewId === "string") {
    const voted = (req.cookies.get(HELPFUL_COOKIE)?.value ?? "").split(".").filter(Boolean);
    if (voted.includes(body.reviewId)) {
      return NextResponse.json({ error: "You already marked this review as helpful." }, { status: 409 });
    }
    const { count } = await prisma.review.updateMany({
      where: { id: body.reviewId, status: "APPROVED" },
      data: { helpful: { increment: 1 } },
    });
    if (!count) return NextResponse.json({ error: "Review not found" }, { status: 404 });
    const updated = await prisma.review.findUnique({ where: { id: body.reviewId }, select: { helpful: true } });
    const res = NextResponse.json({ ok: true, helpful: updated?.helpful ?? 0 });
    res.cookies.set(HELPFUL_COOKIE, [...voted, body.reviewId].slice(-200).join("."), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      secure: process.env.NODE_ENV === "production",
    });
    return res;
  }

  // A review always belongs to the person who wrote it: no anonymous reviews filed under someone else's account.
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Please log in to write a review.", loginRequired: true }, { status: 401 });
  }

  const parsed = ReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid review" }, { status: 400 });
  }

  const model = await prisma.model.findFirst({
    where: { id: parsed.data.modelId, deletedAt: null, status: { not: "DRAFT" } },
    select: { id: true },
  });
  if (!model) return NextResponse.json({ error: "Model not found" }, { status: 404 });

  const recent = await prisma.review.count({
    where: { userId: session.userId, modelId: model.id, createdAt: { gte: new Date(Date.now() - 24 * 3600 * 1000) } },
  });
  if (recent > 0) {
    return NextResponse.json({ error: "You already reviewed this model today. Your review is waiting for approval." }, { status: 429 });
  }

  const review = await prisma.review.create({
    data: {
      modelId: model.id,
      userId: session.userId,
      title: parsed.data.title,
      body: parsed.data.body,
      ownershipMonths: parsed.data.ownershipMonths,
      kmDriven: parsed.data.kmDriven,
      reportedMileage: parsed.data.reportedMileage,
      ratings: parsed.data.ratings,
      status: "PENDING",
    },
  });

  return NextResponse.json({ ok: true, id: review.id, status: "PENDING" });
}
