import { NextRequest, NextResponse } from "next/server";
import * as OTPAuth from "otpauth";
import QRCode from "qrcode";
import { prisma } from "@/lib/prisma";
import { getSession, isAdminRole, isAllowedAdminEmail, isTwoFaValid, REQUIRE_ADMIN_2FA, hashPassword, verifyPassword, signSession, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth";
import { checkRateLimit, rateLimitResponse, resetRateLimit } from "@/lib/rate-limit";
import { encryptSecret, decryptSecret, generateRecoveryCodes, hashRecoveryCode } from "@/lib/crypto";
import { getUserPermissions, ROLE_PERMISSION_DEFAULTS } from "@/lib/rbac";
import { recordAudit } from "@/lib/audit";
import { buildTotp, checkSecondFactor } from "@/lib/totp";

export async function GET() {
  const session = await getSession();
  if (!session || !isAdminRole(session.role) || !isAllowedAdminEmail(session.email)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (REQUIRE_ADMIN_2FA && !isTwoFaValid(session)) {
    return NextResponse.json({ error: "Finish two-factor setup before accessing admin APIs." }, { status: 403 });
  }

  const [user, sessions, loginHistory, permissions, accessRequests] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        avatarUrl: true,
        designation: true,
        department: true,
        employeeId: true,
        status: true,
        role: true,
        twoFaEnabled: true,
        emailVerifiedAt: true,
        phoneVerifiedAt: true,
        lastLoginAt: true,
        failedLoginAttempts: true,
        restrictedModules: true,
        createdAt: true,
      },
    }),
    prisma.adminSession.findMany({
      where: { userId: session.userId, revokedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { lastActiveAt: "desc" },
    }),
    prisma.loginHistory.findMany({
      where: { userId: session.userId },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
    getUserPermissions(session.userId),
    prisma.accessRequest.findMany({
      where: { userId: session.userId },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, requestedRoleKey: true, reason: true, status: true, createdAt: true },
    }),
  ]);

  return NextResponse.json({
    user,
    currentTokenId: session.tokenId ?? null,
    sessions,
    loginHistory,
    permissions,
    accessRequests,
    requestableRoles: Object.entries(ROLE_PERMISSION_DEFAULTS)
      .filter(([key]) => key !== "SUPER_ADMIN")
      .map(([key, def]) => ({ key, name: def.name, description: def.description })),
  });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session || !isAdminRole(session.role) || !isAllowedAdminEmail(session.email)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const action = body.action as string;

  if (REQUIRE_ADMIN_2FA && !isTwoFaValid(session) && action !== "setup2fa" && action !== "verify2fa" && action !== "reverify2fa") {
    return NextResponse.json({ error: "Finish two-factor setup before accessing admin APIs." }, { status: 403 });
  }

  if (action === "updateProfile") {
    const prev = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { name: true, phone: true, designation: true, department: true, employeeId: true, avatarUrl: true },
    });
    const updated = await prisma.user.update({
      where: { id: session.userId },
      data: {
        ...(typeof body.name === "string" && body.name.trim() ? { name: body.name.trim() } : {}),
        ...(typeof body.phone === "string" ? { phone: body.phone.trim() || null } : {}),
        ...(typeof body.designation === "string" ? { designation: body.designation.trim() || null } : {}),
        ...(typeof body.department === "string" ? { department: body.department.trim() || null } : {}),
        ...(typeof body.employeeId === "string" ? { employeeId: body.employeeId.trim() || null } : {}),
        ...(typeof body.avatarUrl === "string" ? { avatarUrl: body.avatarUrl.trim() || null } : {}),
      },
      select: { name: true, phone: true, designation: true, department: true, employeeId: true, avatarUrl: true },
    });
    await recordAudit({ userId: session.userId, action: "UPDATE_PROFILE", entity: "User", entityId: session.userId, previousValue: prev, newValue: updated, req });
    return NextResponse.json({ ok: true, user: updated });
  }

  if (action === "changePassword") {
    const currentPassword = String(body.currentPassword || "");
    const newPassword = String(body.newPassword || "");
    if (newPassword.length < 8) {
      return NextResponse.json({ error: "New password must be at least 8 characters" }, { status: 400 });
    }
    const user = await prisma.user.findUnique({ where: { id: session.userId } });
    if (!user?.passwordHash || !(await verifyPassword(currentPassword, user.passwordHash))) {
      return NextResponse.json({ error: "Current password is incorrect" }, { status: 400 });
    }
    const nextHash = await hashPassword(newPassword);
    await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { passwordHash: nextHash } }),
      // Keep this device; revoke every other open session (same as customer password change).
      prisma.adminSession.updateMany({
        where: {
          userId: user.id,
          revokedAt: null,
          ...(session.tokenId ? { NOT: { tokenId: session.tokenId } } : {}),
        },
        data: { revokedAt: new Date() },
      }),
    ]);
    await recordAudit({ userId: session.userId, action: "CHANGE_PASSWORD", entity: "User", entityId: session.userId, req });
    return NextResponse.json({ ok: true });
  }

  if (action === "setup2fa") {
    if (!REQUIRE_ADMIN_2FA) {
      return NextResponse.json({ disabled: true, redirect: "/admin" });
    }
    const existing = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { totpSecretEncrypted: true, twoFaEnabled: true },
    });
    // Never replace a working authenticator from here: that would let anyone holding a not-yet-2FA session
    // (e.g. a stolen password) swap in their own app. Changing it goes through "disable2fa" (needs a current code)
    // or a Super Admin reset.
    if (existing?.twoFaEnabled) {
      // The page then asks for a current code instead (action "reverify2fa").
      return NextResponse.json(
        { error: "Two-factor authentication is already enabled. Enter your authenticator code to continue.", reverify: true },
        { status: 409 },
      );
    }
    let secret: OTPAuth.Secret;
    if (existing?.totpSecretEncrypted && !body.regenerate) {
      secret = OTPAuth.Secret.fromBase32(decryptSecret(existing.totpSecretEncrypted));
    } else {
      secret = new OTPAuth.Secret({ size: 20 });
      await prisma.user.update({
        where: { id: session.userId },
        data: { totpSecretEncrypted: encryptSecret(secret.base32), twoFaEnabled: false },
      });
    }
    const qrDataUrl = await QRCode.toDataURL(buildTotp(session.email, secret).toString());
    return NextResponse.json({ ok: true, qrDataUrl, manualKey: secret.base32 });
  }

  if (action === "verify2fa") {
    const code = String(body.code || "").trim();
    const user = await prisma.user.findUnique({ where: { id: session.userId } });
    if (!user?.totpSecretEncrypted) {
      return NextResponse.json({ error: "2FA setup not initiated" }, { status: 400 });
    }
    if (user.twoFaEnabled) {
      return NextResponse.json({ error: "Two-factor authentication is already enabled." }, { status: 409 });
    }
    const totp = buildTotp(user.email, decryptSecret(user.totpSecretEncrypted));
    if (totp.validate({ token: code, window: 2 }) === null) {
      return NextResponse.json({ error: "Invalid 6-digit code" }, { status: 400 });
    }
    const recoveryCodes = generateRecoveryCodes(10);
    const recoveryCodesHash = recoveryCodes.map(hashRecoveryCode);
    await prisma.user.update({ where: { id: user.id }, data: { twoFaEnabled: true, recoveryCodesHash } });
    await recordAudit({ userId: session.userId, action: "ENABLE_2FA", entity: "User", entityId: session.userId, req });
    const newToken = await signSession({
      userId: session.userId,
      email: session.email,
      name: session.name,
      role: session.role,
      tokenId: session.tokenId,
      twoFaVerified: true,
      twoFaVerifiedAt: Date.now(),
    });
    const res = NextResponse.json({ ok: true, recoveryCodes });
    res.cookies.set(SESSION_COOKIE, newToken, sessionCookieOptions());
    return res;
  }

  if (action === "reverify2fa") {
    // The 2FA check of this session is older than 12 hours (or missing): confirm a current code to continue.
    const attemptsKey = `2fa:reverify:${session.userId}`;
    const attempts = await checkRateLimit({ key: attemptsKey, limit: 5, windowSec: 15 * 60 });
    if (!attempts.ok) return rateLimitResponse(attempts.retryAfterSec, "Too many wrong codes. Try again later.");
    const user = await prisma.user.findUnique({ where: { id: session.userId } });
    if (!user?.twoFaEnabled || !user.totpSecretEncrypted) {
      return NextResponse.json({ error: "Two-factor authentication is not set up yet.", setup: true }, { status: 409 });
    }
    const check = checkSecondFactor(user, String(body.code || ""));
    if (!check.ok) return NextResponse.json({ error: "Invalid 6-digit code or recovery code" }, { status: 400 });
    if (check.recoveryIndex !== null) {
      const remaining = user.recoveryCodesHash.filter((_, idx) => idx !== check.recoveryIndex);
      await prisma.user.update({ where: { id: user.id }, data: { recoveryCodesHash: remaining } });
    }
    await resetRateLimit(attemptsKey);
    await recordAudit({ userId: session.userId, action: "REVERIFY_2FA", entity: "User", entityId: session.userId, req });
    const refreshed = await signSession({
      userId: session.userId,
      email: session.email,
      name: session.name,
      role: session.role,
      tokenId: session.tokenId,
      twoFaVerified: true,
      twoFaVerifiedAt: Date.now(),
    });
    const res = NextResponse.json({ ok: true });
    res.cookies.set(SESSION_COOKIE, refreshed, sessionCookieOptions());
    return res;
  }

  if (action === "disable2fa") {
    // 2FA is mandatory for staff, so "disable" means "move to a new authenticator": it needs a current code
    // (or recovery code), wipes the old secret + recovery codes, and sends this session back to setup.
    const disableAttemptsKey = `2fa:disable:${session.userId}`;
    const disableAttempts = await checkRateLimit({ key: disableAttemptsKey, limit: 5, windowSec: 15 * 60 });
    if (!disableAttempts.ok) return rateLimitResponse(disableAttempts.retryAfterSec, "Too many wrong codes. Try again later.");
    const user = await prisma.user.findUnique({ where: { id: session.userId } });
    if (!user) return NextResponse.json({ error: "Account not found" }, { status: 404 });
    if (!checkSecondFactor(user, String(body.code || "")).ok) {
      return NextResponse.json({ error: "Enter a current 6-digit authenticator code (or a recovery code) to reset 2FA." }, { status: 400 });
    }
    await resetRateLimit(disableAttemptsKey);
    await prisma.user.update({
      where: { id: session.userId },
      data: { twoFaEnabled: false, totpSecretEncrypted: null, recoveryCodesHash: [] },
    });
    await recordAudit({ userId: session.userId, action: "DISABLE_2FA", entity: "User", entityId: session.userId, req });
    const downgraded = await signSession({
      userId: session.userId,
      email: session.email,
      name: session.name,
      role: session.role,
      tokenId: session.tokenId,
      twoFaVerified: false,
    });
    const res = NextResponse.json({ ok: true, redirect: "/admin/setup-2fa" });
    res.cookies.set(SESSION_COOKIE, downgraded, sessionCookieOptions());
    return res;
  }

  if (action === "requestAccess") {
    const roleKey = String(body.roleKey || "").trim();
    const reason = String(body.reason || "").trim();
    if (!ROLE_PERMISSION_DEFAULTS[roleKey] || roleKey === "SUPER_ADMIN") {
      return NextResponse.json({ error: "Choose a valid role." }, { status: 400 });
    }
    if (reason.length < 5) return NextResponse.json({ error: "Please give a short reason (at least 5 characters)." }, { status: 400 });
    const pending = await prisma.accessRequest.findFirst({ where: { userId: session.userId, status: "PENDING" } });
    if (pending) return NextResponse.json({ error: "You already have a pending access request." }, { status: 409 });
    const created = await prisma.accessRequest.create({
      data: { userId: session.userId, requestedRoleKey: roleKey, reason: reason.slice(0, 500) },
    });
    await recordAudit({ userId: session.userId, action: "REQUEST_ACCESS", entity: "AccessRequest", entityId: created.id, newValue: { roleKey }, req });
    return NextResponse.json({ ok: true });
  }

  if (action === "revokeSession") {
    const sessionId = String(body.sessionId || "");
    await prisma.adminSession.updateMany({
      where: { id: sessionId, userId: session.userId },
      data: { revokedAt: new Date() },
    });
    await recordAudit({ userId: session.userId, action: "REVOKE_SESSION", entity: "AdminSession", entityId: sessionId, req });
    return NextResponse.json({ ok: true });
  }

  if (action === "logoutAll") {
    await prisma.adminSession.updateMany({
      where: { userId: session.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await recordAudit({ userId: session.userId, action: "LOGOUT_ALL_DEVICES", entity: "User", entityId: session.userId, req });
    const res = NextResponse.json({ ok: true, signedOut: true });
    res.cookies.delete(SESSION_COOKIE);
    return res;
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

