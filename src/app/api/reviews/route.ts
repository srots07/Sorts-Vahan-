import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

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

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);

  if (body?.action === "helpful" && typeof body.reviewId === "string") {
    const updated = await prisma.review.update({
      where: { id: body.reviewId },
      data: { helpful: { increment: 1 } },
    });
    return NextResponse.json({ ok: true, helpful: updated.helpful });
  }

  const session = await getSession();
  let userId = session?.userId;
  if (!userId) {
    const guest = await prisma.user.findFirst({ where: { role: "USER" } });
    if (!guest) return NextResponse.json({ error: "Please log in to submit a review" }, { status: 401 });
    userId = guest.id;
  }

  const parsed = ReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid review" }, { status: 400 });
  }

  const review = await prisma.review.create({
    data: {
      modelId: parsed.data.modelId,
      userId,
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

