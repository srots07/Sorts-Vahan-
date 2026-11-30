import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { rateLimit } from "@/modules/pricing/server/http";

const AlertSchema = z.object({
  modelId: z.string().min(1),
  email: z.string().email().optional(),
  phone: z.string().regex(/^[6-9]\d{9}$/).optional(),
  channel: z.enum(["EMAIL", "SMS", "WHATSAPP"]).default("EMAIL"),
});

export async function POST(req: NextRequest) {
  // Per-IP limit (account lockouts and OTP limits only protect one account/email at a time).
  const limited = await rateLimit(req, "alert", 10, 600);
  if (limited) return limited;

  const body = await req.json().catch(() => null);
  const parsed = AlertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Provide a valid email or 10-digit phone" }, { status: 400 });
  }

  // Signed-in customers: the alert is saved on their account (shows under Account → Saved vehicles).
  const session = await getSession();
  const email = parsed.data.email ?? (session ? session.email : undefined);
  if (!email && !parsed.data.phone) {
    return NextResponse.json({ error: "Provide a valid email or 10-digit phone" }, { status: 400 });
  }

  const model = await prisma.model.findFirst({
    where: { id: parsed.data.modelId, deletedAt: null, status: { not: "DRAFT" } },
    select: { id: true },
  });
  if (!model) return NextResponse.json({ error: "Model not found" }, { status: 404 });

  const existing = await prisma.launchAlert.findFirst({
    where: {
      modelId: model.id,
      OR: [...(session ? [{ userId: session.userId }] : []), ...(email ? [{ email }] : []), ...(parsed.data.phone ? [{ phone: parsed.data.phone }] : [])],
    },
  });
  if (existing) {
    if (session && !existing.userId) {
      await prisma.launchAlert.update({ where: { id: existing.id }, data: { userId: session.userId } });
    }
    return NextResponse.json({ ok: true, id: existing.id, alreadySubscribed: true });
  }

  const alert = await prisma.launchAlert.create({
    data: {
      modelId: model.id,
      userId: session?.userId ?? null,
      email,
      phone: parsed.data.phone,
      channel: parsed.data.channel,
    },
  });

  return NextResponse.json({ ok: true, id: alert.id });
}
