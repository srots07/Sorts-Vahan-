import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword, signSession, isAdminRole, isAllowedAdminEmail, SESSION_COOKIE, sessionCookieOptions, REQUIRE_ADMIN_2FA } from "@/lib/auth";
import { checkSecondFactor } from "@/lib/totp";
import { extractRequestMeta, recordAudit } from "@/lib/audit";
import { checkRateLimit, getClientIp, peekRateLimit, rateLimitResponse, resetRateLimit } from "@/lib/rate-limit";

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
  const ip = getClientIp(req);
  const ipLimit = await checkRateLimit({ key: `login:ip:${ip}`, limit: 20, windowSec: 60 });
  if (!ipLimit.ok) return rateLimitResponse(ipLimit.retryAfterSec);

  const body = await req.json().catch(() => ({}));
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const totpCode = typeof body.totpCode === "string" ? body.totpCode.trim() : "";

  if (!email || !password) {
    return NextResponse.json({ error: "Email and password required" }, { status: 400 });
  }

  // Only FAILED attempts count toward this per-email limit (added below); a good sign-in clears it.
  const failKey = { key: `login:fail:${email}`, limit: 5, windowSec: 15 * 60 };
  const countFailure = () => checkRateLimit(failKey).catch(() => null);
  const failCheck = await peekRateLimit(failKey);
  if (!failCheck.ok) {
    return rateLimitResponse(failCheck.retryAfterSec, "Too many failed login attempts. Try again later.");
  }

  const { ipAddress, userAgent } = extractRequestMeta(req);
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user || !user.passwordHash) {
    await countFailure();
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
    await countFailure();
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

  // Staff accounts outside ADMIN_EMAILS can't use /admin; say so instead of signing in and bouncing back to /login.
  if (isAdminRole(user.role) && !isAllowedAdminEmail(user.email)) {
    await prisma.loginHistory.create({
      data: { userId: user.id, email, success: false, reason: "Not on ADMIN_EMAILS", ipAddress, userAgent },
    });
    return NextResponse.json({ error: "This staff account is not allowed to sign in. Ask a Super Admin to add your email." }, { status: 403 });
  }

  // TOTP / recovery: when the user has 2FA enabled, always verify a code before stamping the session.
  // REQUIRE_ADMIN_2FA only controls whether unset 2FA blocks staff; it must not fake-verify.
  let twoFaChecked = false;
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
    twoFaChecked = true;
  }

  await resetRateLimit(failKey.key);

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

  if (isAdminRole(user.role)) {
    await recordAudit({ userId: user.id, action: "LOGIN", entity: "auth", entityId: user.id, req });
  }

  const token = await signSession({
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    tokenId,
    twoFaVerified: twoFaChecked,
    ...(twoFaChecked ? { twoFaVerifiedAt: Date.now() } : {}),
  });

  const requires2faSetup = REQUIRE_ADMIN_2FA && isAdminRole(user.role) && !user.twoFaEnabled;

  const res = NextResponse.json({
    ok: true,
    requires2faSetup,
    user: { name: user.name, email: user.email, role: user.role },
  });
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
  return res;
}
