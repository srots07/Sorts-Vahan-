import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const AlertSchema = z.object({
  modelId: z.string().min(1),
  email: z.string().email().optional(),
  phone: z.string().regex(/^[6-9]\d{9}$/).optional(),
  channel: z.enum(["EMAIL", "SMS", "WHATSAPP"]).default("EMAIL"),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = AlertSchema.safeParse(body);
  if (!parsed.success || (!parsed.data.email && !parsed.data.phone)) {
    return NextResponse.json({ error: "Provide a valid email or 10-digit phone" }, { status: 400 });
  }

  const alert = await prisma.launchAlert.create({
    data: {
      modelId: parsed.data.modelId,
      email: parsed.data.email,
      phone: parsed.data.phone,
      channel: parsed.data.channel,
    },
  });

  return NextResponse.json({ ok: true, id: alert.id });
}

