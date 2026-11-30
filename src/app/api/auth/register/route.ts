import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { assignUserRoleIfExists, createCustomerSession } from "@/lib/email-otp";
import { extractRequestMeta } from "@/lib/audit";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rate-limit";
import { rateLimit } from "@/modules/pricing/server/http";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Enter a valid email address").transform((e) => e.toLowerCase()),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  phone: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined))
    .refine((v) => !v || /^[6-9]\d{9}$/.test(v), "Enter a valid 10-digit Indian mobile number"),
  acceptTerms: z.boolean().refine((v) => v === true, "You must accept the Privacy Policy & Terms"),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = await checkRateLimit({ key: `register:ip:${ip}`, limit: 5, windowSec: 3600 });
  if (!rl.ok) return rateLimitResponse(rl.retryAfterSec);

  const raw = await req.json().catch(() => ({}));
  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid registration details" },
      { status: 400 },
    );
  }

  const { name, email, password, phone } = parsed.data;
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
  }

  const passwordHash = await hashPassword(password);
  const meta = extractRequestMeta(req);

  const user = await prisma.user.create({
    data: {
      name,
      email,
      phone: phone ?? null,
      passwordHash,
      role: "USER",
      // Mobile stays unverified until TRAI DLT SMS OTP is approved
      phoneVerifiedAt: null,
      notificationPrefs: { transactional: true, priceAlerts: false, newsletter: false },
    },
  });

  await assignUserRoleIfExists(user.id, "USER");
  await prisma.consentLog.create({
    data: {
      userId: user.id,
      kind: "TERMS_AND_PRIVACY",
      granted: true,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    },
  });

  const session = await createCustomerSession(user, req);
  const res = NextResponse.json(
    { ok: true, user: { id: user.id, name: user.name, email: user.email, role: user.role } },
    { status: 201 },
  );
  res.cookies.set(session.cookieName, session.token, session.cookieOptions);
  return res;
}

