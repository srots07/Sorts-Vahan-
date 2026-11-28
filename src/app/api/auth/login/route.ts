import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import * as OTPAuth from "otpauth";
import { prisma } from "@/lib/prisma";
import { verifyPassword, signSession, isAdminRole, SESSION_COOKIE } from "@/lib/auth";
import { decryptSecret, hashRecoveryCode } from "@/lib/crypto";
import { extractRequestMeta } from "@/lib/audit";

function parseDeviceLabel(ua: string | null): string {
  if (!ua) return "Unknown Device";
  if (ua.includes("Edg/")) return "Microsoft Edge";
  if (ua.includes("Chrome/")) return "Google Chrome";
  if (ua.includes("Firefox/")) return "Mozilla Firefox";
  if (ua.includes("Safari/")) return "Safari";
  return "Web Browser";
}

export async function POST(req: NextRequest) {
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
    return NextResponse.json({ error: "Account is suspended. Contact Super Admin." }, { status: 403 });
  }

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    await prisma.loginHistory.create({
      data: { userId: user.id, email, success: false, reason: "Account locked", ipAddress, userAgent },
    });
    return NextResponse.json({ error: "Account temporarily locked due to failed attempts. Try again later." }, { status: 423 });
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    const nextAttempts = user.failedLoginAttempts + 1;
    const lockNow = nextAttempts >= 5;
    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: nextAttempts,
        ...(lockNow ? { status: "LOCKED", lockedUntil: new Date(Date.now() + 15 * 60 * 1000) } : {}),
      },
    });
    await prisma.loginHistory.create({
      data: { userId: user.id, email, success: false, reason: lockNow ? "Locked after 5 failed attempts" : "Invalid password", ipAddress, userAgent },
    });
    return NextResponse.json(
      { error: lockNow ? "Account locked for 15 minutes after 5 failed attempts." : "Invalid credentials" },
      { status: lockNow ? 423 : 401 }
    );
  }

  // TOTP 2FA or one-time recovery code verification when enabled
  if (user.twoFaEnabled && user.totpSecretEncrypted) {
    if (!totpCode) {
      return NextResponse.json({ requires2fa: true });
    }
    const secretBase32 = decryptSecret(user.totpSecretEncrypted);
    const totp = new OTPAuth.TOTP({
      issuer: "Sorts Vahan",
      label: user.email,
      algorithm: "SHA1",
      digits: 6,
      period: 30,
      secret: OTPAuth.Secret.fromBase32(secretBase32),
    });
    const delta = totp.validate({ token: totpCode, window: 1 });
    if (delta === null) {
      // Check one-time recovery codes
      const rcHash = hashRecoveryCode(totpCode);
      const rcIdx = user.recoveryCodesHash.indexOf(rcHash);
      if (rcIdx === -1) {
        await prisma.loginHistory.create({
          data: { userId: user.id, email, success: false, reason: "Invalid 2FA / recovery code", ipAddress, userAgent },
        });
        return NextResponse.json({ error: "Invalid 2FA or recovery code", requires2fa: true }, { status: 401 });
      }
      // Consume one-time recovery code
      const remaining = user.recoveryCodesHash.filter((_, idx) => idx !== rcIdx);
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
      status: "ACTIVE",
      lastLoginAt: new Date(),
    },
  });

  if (isAdminRole(user.role) || user.role === "DEALER") {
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
  }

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
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
    sameSite: "lax",
  });
  return res;
}
