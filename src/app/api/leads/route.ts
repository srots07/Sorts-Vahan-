import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { readOtpToken, isOtpConfigured } from "@/lib/otp";

const LeadSchema = z.object({
  kind: z.enum(["OFFER", "TEST_DRIVE", "ONROAD", "LOAN"]),
  modelId: z.string().min(1),
  variantId: z.string().optional(),
  cityId: z.string().min(1),
  name: z.string().min(2).max(80),
  phone: z.string().regex(/^[6-9]\d{9}$/, "Valid 10-digit Indian mobile required"),
  email: z.string().email().optional(),
  consent: z.literal(true),
  source: z.string().optional(),
  otpToken: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = LeadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
  }

  let otpVerified = false;
  if (isOtpConfigured()) {
    const verifiedPhone = parsed.data.otpToken ? await readOtpToken(parsed.data.otpToken) : null;
    if (verifiedPhone !== parsed.data.phone) {
      return NextResponse.json({ error: "Please verify your mobile number with the OTP." }, { status: 401 });
    }
    otpVerified = true;
  }

  const model = await prisma.model.findUnique({ where: { id: parsed.data.modelId } });
  if (!model) {
    return NextResponse.json({ error: "Model not found" }, { status: 404 });
  }

  const dealer = await prisma.dealer.findFirst({
    where: { brandId: model.brandId, cityId: parsed.data.cityId },
  });

  const lead = await prisma.lead.create({
    data: {
      kind: parsed.data.kind,
      modelId: parsed.data.modelId,
      variantId: parsed.data.variantId,
      cityId: parsed.data.cityId,
      name: parsed.data.name,
      phone: parsed.data.phone,
      email: parsed.data.email,
      consent: parsed.data.consent,
      dealerId: dealer?.id,
      status: dealer ? "SENT" : "NEW",
      source: parsed.data.source || "web",
      otpVerified,
    },
  });

  return NextResponse.json({ ok: true, id: lead.id, dealerAssigned: dealer?.name ?? null });
}

