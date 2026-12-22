import { NextRequest, NextResponse, after } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { readOtpToken, isOtpConfigured } from "@/lib/otp";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rate-limit";
import { emailLayout, escapeHtml, sendEmail } from "@/lib/mailer";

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
  const ip = getClientIp(req);
  const rl = await checkRateLimit({ key: `leads:ip:${ip}`, limit: 10, windowSec: 3600 });
  if (!rl.ok) return rateLimitResponse(rl.retryAfterSec);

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
  } else {
    // No SMS provider in this environment, so phone numbers cannot be verified. Keep lead capture open (these leads are
    // stored with otpVerified=false) but throttle hard per phone and per IP so it cannot be used to spam dealers.
    const [perPhone, perIp] = await Promise.all([
      checkRateLimit({ key: `leads:unverified:phone:${parsed.data.phone}`, limit: 3, windowSec: 86_400 }),
      checkRateLimit({ key: `leads:unverified:ip:${ip}`, limit: 5, windowSec: 3600 }),
    ]);
    if (!perPhone.ok || !perIp.ok) return rateLimitResponse(Math.max(perPhone.retryAfterSec, perIp.retryAfterSec));
  }

  const [model, city, variant] = await Promise.all([
    prisma.model.findFirst({
      where: { id: parsed.data.modelId, deletedAt: null, status: { not: "DRAFT" } },
      include: { brand: { select: { name: true } } },
    }),
    prisma.city.findUnique({ where: { id: parsed.data.cityId }, select: { id: true, name: true } }),
    parsed.data.variantId ? prisma.variant.findUnique({ where: { id: parsed.data.variantId }, select: { modelId: true, name: true } }) : null,
  ]);
  if (!model) {
    return NextResponse.json({ error: "Model not found" }, { status: 404 });
  }
  if (!city) {
    return NextResponse.json({ error: "Please choose your city again." }, { status: 400 });
  }
  if (parsed.data.variantId && variant?.modelId !== model.id) {
    return NextResponse.json({ error: "That variant doesn't belong to this model." }, { status: 400 });
  }

  const dealer = await prisma.dealer.findFirst({
    where: { brandId: model.brandId, cityId: parsed.data.cityId },
  });

  const session = await getSession();

  const lead = await prisma.lead.create({
    data: {
      userId: session?.userId ?? null,
      kind: parsed.data.kind,
      modelId: parsed.data.modelId,
      variantId: parsed.data.variantId,
      cityId: parsed.data.cityId,
      name: parsed.data.name,
      phone: parsed.data.phone,
      email: parsed.data.email,
      consent: parsed.data.consent,
      dealerId: dealer?.id,
      // NEW until the dealer has actually been emailed (see below); then SENT.
      status: "NEW",
      source: parsed.data.source || "web",
      otpVerified,
    },
  });

  // After the response: email the dealer the lead and send the customer a confirmation.
  const vehicle = `${model.brand.name} ${model.name}${variant?.name ? ` ${variant.name}` : ""}`;
  const kindLabel = { OFFER: "Best offer", TEST_DRIVE: "Test drive", ONROAD: "On-road price", LOAN: "Car/bike loan" }[parsed.data.kind];
  const d = parsed.data;
  after(async () => {
    if (dealer?.email) {
      const sent = await sendEmail({
        to: dealer.email,
        subject: `New ${kindLabel} enquiry: ${vehicle} (${city.name})`,
        replyTo: d.email,
        html: emailLayout(
          `New ${kindLabel.toLowerCase()} enquiry`,
          `<p><strong>${escapeHtml(vehicle)}</strong> · ${escapeHtml(city.name)}</p>
           <p>Customer: <strong>${escapeHtml(d.name)}</strong><br/>Phone: ${escapeHtml(d.phone)}${otpVerified ? " (verified by OTP)" : ""}${d.email ? `<br/>Email: ${escapeHtml(d.email)}` : ""}</p>
           <p>Please contact the customer within 24 hours.</p>`,
        ),
      });
      if (sent.delivered) await prisma.lead.update({ where: { id: lead.id }, data: { status: "SENT" } }).catch(() => {});
    }
    if (d.email) {
      await sendEmail({
        to: d.email,
        subject: `We received your ${kindLabel.toLowerCase()} request for the ${vehicle}`,
        html: emailLayout(
          "Thanks — your request is in",
          `<p>Hi ${escapeHtml(d.name)}, we received your ${escapeHtml(kindLabel.toLowerCase())} request for the <strong>${escapeHtml(vehicle)}</strong> in ${escapeHtml(city.name)}.</p>
           <p>${dealer ? `${escapeHtml(dealer.name)} will contact you shortly on ${escapeHtml(d.phone)}.` : "We'll connect you with a dealer in your city shortly."}</p>`,
        ),
      });
    }
  });

  return NextResponse.json({ ok: true, id: lead.id, dealerAssigned: dealer?.name ?? null });
}

