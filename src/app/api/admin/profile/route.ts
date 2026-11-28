import { NextRequest, NextResponse } from "next/server";
import * as OTPAuth from "otpauth";
import QRCode from "qrcode";
import { prisma } from "@/lib/prisma";
import { getSession, isAdminRole, hashPassword, verifyPassword, signSession, SESSION_COOKIE } from "@/lib/auth";
import { encryptSecret, decryptSecret, generateRecoveryCodes, hashRecoveryCode } from "@/lib/crypto";
import { getUserPermissions } from "@/lib/rbac";
import { recordAudit } from "@/lib/audit";

export async function GET() {
  const session = await getSession();
  if (!session || !isAdminRole(session.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!session.twoFaVerified) {
    return NextResponse.json({ error: "Finish two-factor setup before accessing admin APIs." }, { status: 403 });
  }

  const [user, sessions, loginHistory, permissions] = await Promise.all([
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
  ]);

  return NextResponse.json({
    user,
    currentTokenId: session.tokenId ?? null,
    sessions,
    loginHistory,
    permissions,
  });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session || !isAdminRole(session.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const action = body.action as string;

  if (!session.twoFaVerified && action !== "setup2fa" && action !== "verify2fa") {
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
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash: nextHash } });
    await recordAudit({ userId: session.userId, action: "CHANGE_PASSWORD", entity: "User", entityId: session.userId, req });
    return NextResponse.json({ ok: true });
  }

  if (action === "setup2fa") {
    const secret = new OTPAuth.Secret({ size: 20 });
    const totp = new OTPAuth.TOTP({
      issuer: "Sorts Vahan",
      label: session.email,
      algorithm: "SHA1",
      digits: 6,
      period: 30,
      secret,
    });
    const uri = totp.toString();
    const qrDataUrl = await QRCode.toDataURL(uri);
    await prisma.user.update({
      where: { id: session.userId },
      data: { totpSecretEncrypted: encryptSecret(secret.base32), twoFaEnabled: false },
    });
    return NextResponse.json({ ok: true, qrDataUrl, manualKey: secret.base32 });
  }

  if (action === "verify2fa") {
    const code = String(body.code || "").trim();
    const user = await prisma.user.findUnique({ where: { id: session.userId } });
    if (!user?.totpSecretEncrypted) {
      return NextResponse.json({ error: "2FA setup not initiated" }, { status: 400 });
    }
    const totp = new OTPAuth.TOTP({
      issuer: "Sorts Vahan",
      label: user.email,
      algorithm: "SHA1",
      digits: 6,
      period: 30,
      secret: OTPAuth.Secret.fromBase32(decryptSecret(user.totpSecretEncrypted)),
    });
    if (totp.validate({ token: code, window: 1 }) === null) {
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
    });
    const res = NextResponse.json({ ok: true, recoveryCodes });
    res.cookies.set(SESSION_COOKIE, newToken, {
      httpOnly: true,
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
      sameSite: "lax",
    });
    return res;
  }

  if (action === "disable2fa") {
    await prisma.user.update({ where: { id: session.userId }, data: { twoFaEnabled: false, totpSecretEncrypted: null } });
    await recordAudit({ userId: session.userId, action: "DISABLE_2FA", entity: "User", entityId: session.userId, req });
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

