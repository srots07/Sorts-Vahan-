import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword, signSession, isAdminRole, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth";
import { checkSecondFactor } from "@/lib/totp";
import { extractRequestMeta } from "@/lib/audit";
import { rateLimit } from "@/modules/pricing/server/http";

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MS = 15 * 60 * 1000;

function parseDeviceLabel(ua: string | null): string {
  if (!ua) return "Unknown Device";
  if (ua.includes("Edg/")) return "Microsoft Edge";
  if (ua.includes("Chrome/")) return "Google Chrome";
  if (ua.includes("Firefox/")) return "Mozilla Firefox";
  if (ua.includes("Safari/")) return "Safari";
  return "Web Browser";
}

export async function POST(req: NextRequest) {
  // Per-IP limit (account lockouts and OTP limits only protect one account/email at a time).
  const limited = await rateLimit(req, "login", 20, 60);
  if (limited) return limited;

  const body = await req.json().catch(() => ({}));
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const totpCode = typeof body.totpCode === "string" ? body.totpCode.trim() : "";

  if (!email || !password) {
    return NextResponse.json({ error: "Email and password required" }, { status: 400 });
  }

  const { ipAddress, userAgent } = extractRequestMeta(req);
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user || !user.passwordHash) {
    await prisma.loginHistory.create({
      data: { email, success: false, reason: "User not found", ipAddress, userAgent },
    });
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  }

  if (user.status === "SUSPENDED") {
    await prisma.loginHistory.create({
      data: { userId: user.id, email, success: false, reason: "Account suspended", ipAddress, userAgent },
    });
    return NextResponse.json({ error: "Account is suspended. Contact support." }, { status: 403 });
  }

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    await prisma.loginHistory.create({
      data: { userId: user.id, email, success: false, reason: "Account locked", ipAddress, userAgent },
    });
    return NextResponse.json({ error: "Account temporarily locked due to failed attempts. Try again later." }, { status: 423 });
  }

  /**
   * Wrong password AND wrong 2FA code both count toward the lockout, so a known password can't be used to guess
   * 6-digit codes forever. The lock only blocks new sign-ins: it does not end sessions that are already signed in
   * (otherwise anyone could log a user out by typing wrong passwords), and the counter restarts after each lock.
   */
  const recordFailure = async (reason: string, extra: Record<string, unknown> = {}) => {
    const nextAttempts = user.failedLoginAttempts + 1;
    const lockNow = nextAttempts >= MAX_FAILED_ATTEMPTS;
    await prisma.user.update({
      where: { id: user.id },
      data: lockNow
        ? { failedLoginAttempts: 0, lockedUntil: new Date(Date.now() + LOCK_MS) }
        : { failedLoginAttempts: nextAttempts },
    });
    await prisma.loginHistory.create({
      data: { userId: user.id, email, success: false, reason: lockNow ? `${reason} — locked for 15 minutes` : reason, ipAddress, userAgent },
    });
    return NextResponse.json(
      { error: lockNow ? "Account locked for 15 minutes after 5 failed attempts." : "Invalid credentials", ...extra },
      { status: lockNow ? 423 : 401 },
    );
  };

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) return recordFailure("Invalid password");

  // TOTP 2FA or one-time recovery code verification when enabled
  if (user.twoFaEnabled && user.totpSecretEncrypted) {
    if (!totpCode) {
      return NextResponse.json({ requires2fa: true });
    }
    const check = checkSecondFactor(user, totpCode);
    if (!check.ok) return recordFailure("Invalid 2FA / recovery code", { requires2fa: true });
    if (check.recoveryIndex !== null) {
      const remaining = user.recoveryCodesHash.filter((_, idx) => idx !== check.recoveryIndex);
      await prisma.user.update({ where: { id: user.id }, data: { recoveryCodesHash: remaining } });
    }
  }

  const tokenId = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      failedLoginAttempts: 0,
      lockedUntil: null,
      // Older code marked locked users as LOCKED; clear that on a good sign-in.
      ...(user.status === "LOCKED" ? { status: "ACTIVE" as const } : {}),
      lastLoginAt: new Date(),
    },
  });

  // Every account (customers too) gets a server-side session row: getSession() rejects tokens without one,
  // and it is what makes "log out all devices" and password resets work.
  await prisma.adminSession.create({
    data: {
      userId: user.id,
      tokenId,
      ipAddress,
      userAgent,
      deviceLabel: parseDeviceLabel(userAgent),
      expiresAt,
    },
  });

  await prisma.loginHistory.create({
    data: { userId: user.id, email, success: true, reason: "Authenticated", ipAddress, userAgent },
  });

  const token = await signSession({
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    tokenId,
    twoFaVerified: user.twoFaEnabled,
  });

  const requires2faSetup = isAdminRole(user.role) && !user.twoFaEnabled;

  const res = NextResponse.json({
    ok: true,
    requires2faSetup,
    user: { name: user.name, email: user.email, role: user.role },
  });
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
  return res;
}
