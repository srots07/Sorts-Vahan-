import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword, isAdminRole } from "@/lib/auth";
import { verifyEmailOtp } from "@/lib/email-otp";
import { rateLimit } from "@/modules/pricing/server/http";

const resetSchema = z.object({
  email: z.string().trim().email().transform((e) => e.toLowerCase()),
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code"),
  newPassword: z.string().min(8, "Password must be at least 8 characters").max(128),
});

export async function POST(req: NextRequest) {
  // Per-IP limit (account lockouts and OTP limits only protect one account/email at a time).
  const limited = await rateLimit(req, "reset-password", 10, 600);
  if (limited) return limited;

  const raw = await req.json().catch(() => ({}));
  const parsed = resetSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }

  const { email, code, newPassword } = parsed.data;
  const verified = await verifyEmailOtp(email, "RESET_PASSWORD", code);
  if (!verified.ok) {
    return NextResponse.json({ error: verified.error }, { status: verified.status });
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return NextResponse.json({ error: "Account not found." }, { status: 404 });
  }
  // Staff must not reset via email OTP alone (that would skip authenticator step-up).
  if (isAdminRole(user.role)) {
    return NextResponse.json(
      { error: "Staff accounts cannot reset password via email. Sign in and change it under Security, or ask a Super Admin." },
      { status: 403 },
    );
  }

  const passwordHash = await hashPassword(newPassword);
  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: { passwordHash, failedLoginAttempts: 0, lockedUntil: null },
    }),
    prisma.adminSession.updateMany({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);

  return NextResponse.json({ ok: true });
}

