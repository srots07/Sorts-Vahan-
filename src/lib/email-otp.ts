import { createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { NextRequest } from "next/server";
import type { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { signSession, isAdminRole, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth";
import { extractRequestMeta } from "@/lib/audit";
import { isOtpStubAllowed } from "@/lib/otp";

const CODE_TTL_MS = 10 * 60_000;
const MAX_ATTEMPTS = 5;
const SEND_WINDOW_MS = 10 * 60_000;
const MAX_SENDS_PER_WINDOW = 5;

export type EmailOtpPurpose = "LOGIN" | "RESET_PASSWORD" | "EMAIL_VERIFY";

function hashEmailCode(email: string, purpose: string, code: string): string {
  return createHmac("sha256", env.OTP_SECRET)
    .update(`${email.toLowerCase()}:${purpose}:${code}`)
    .digest("hex");
}

export async function sendEmailOtp(
  emailRaw: string,
  purpose: EmailOtpPurpose = "LOGIN",
  originUrl?: string,
): Promise<{ ok: true; devCode?: string } | { ok: false; error: string; status: number }> {
  const email = emailRaw.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "Please enter a valid email address.", status: 400 };
  }

  const recent = await prisma.emailOtpToken.count({
    where: { email, purpose, createdAt: { gte: new Date(Date.now() - SEND_WINDOW_MS) } },
  });
  if (recent >= MAX_SENDS_PER_WINDOW) {
    return { ok: false, error: "Too many codes requested. Please wait a few minutes.", status: 429 };
  }

  // Staff password reset must not go through email OTP (skips authenticator). Same generic OK to avoid enumeration.
  if (purpose === "RESET_PASSWORD") {
    const owner = await prisma.user.findUnique({ where: { email }, select: { role: true } });
    if (owner && isAdminRole(owner.role)) {
      return { ok: true };
    }
  }

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  // Only the newest code ever works: older open codes are cancelled (they still count toward the send limit).
  await prisma.emailOtpToken.updateMany({ where: { email, purpose, usedAt: null }, data: { usedAt: new Date() } });
  await prisma.emailOtpToken.create({
    data: {
      email,
      purpose,
      codeHash: hashEmailCode(email, purpose, code),
      expiresAt: new Date(Date.now() + CODE_TTL_MS),
    },
  });

  const magicLink =
    originUrl && purpose === "LOGIN"
      ? `${originUrl.replace(/\/$/, "")}/api/auth/email-otp?email=${encodeURIComponent(email)}&code=${encodeURIComponent(code)}&purpose=LOGIN`
      : null;

  if (env.RESEND_API_KEY) {
    const subject =
      purpose === "RESET_PASSWORD"
        ? "Sorts Vahan — Reset your password"
        : "Sorts Vahan — Your sign-in code";
    const html = `
      <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
        <h2 style="margin:0 0 12px;color:#0f172a;">Sorts Vahan</h2>
        <p style="color:#475569;">Use this 6-digit verification code (valid for 10 minutes):</p>
        <div style="font-size:28px;font-weight:700;letter-spacing:6px;padding:12px 16px;background:#f8fafc;border-radius:8px;text-align:center;color:#0f172a;">${code}</div>
        ${magicLink ? `<p style="margin-top:16px;"><a href="${magicLink}" style="display:inline-block;padding:10px 18px;background:#1d4ed8;color:#fff;text-decoration:none;border-radius:8px;font-weight:600;">Or click to sign in directly</a></p>` : ""}
        <p style="font-size:12px;color:#94a3b8;margin-top:20px;">If you did not request this, you can safely ignore this email.</p>
      </div>
    `;

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Sorts Vahan <no-reply@sortsvahan.in>",
        to: [email],
        subject,
        html,
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.error("[email-otp:resend] failed:", res.status, errText);
      return { ok: false, error: "Could not send verification email. Please try again.", status: 502 };
    }
    return { ok: true };
  }

  console.info(`[email-otp:console] ${purpose} for ${email}: code=${code}${magicLink ? ` link=${magicLink}` : ""}`);
  // Only echo the code back to the browser when the OTP stub is explicitly switched on (never in production);
  // otherwise anyone could request a code for any email and read it from the response. Never for staff accounts:
  // a password-reset code for an admin must only reach that admin's inbox (or the server console).
  let devCode: string | undefined;
  if (isOtpStubAllowed()) {
    const owner = await prisma.user.findUnique({ where: { email }, select: { role: true } });
    devCode = owner && isAdminRole(owner.role) ? undefined : code;
  }
  return { ok: true, devCode };
}

/**
 * Staff (admin roles) must sign in with password + authenticator app. Passwordless sign-in (email code, magic link,
 * Google) would skip both, so those flows refuse staff accounts.
 */
export function passwordlessBlocked(role: UserRole): boolean {
  return isAdminRole(role);
}

export const STAFF_PASSWORDLESS_MESSAGE =
  "Staff accounts must sign in with email + password and the authenticator code.";

export async function verifyEmailOtp(
  emailRaw: string,
  purpose: EmailOtpPurpose,
  codeRaw: string,
): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
  const email = emailRaw.trim().toLowerCase();
  const code = codeRaw.trim();
  if (!/^\d{6}$/.test(code)) {
    return { ok: false, error: "Enter the 6-digit verification code.", status: 400 };
  }

  const row = await prisma.emailOtpToken.findFirst({
    where: { email, purpose, usedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });
  if (!row) {
    return { ok: false, error: "Verification code expired or not found.", status: 400 };
  }
  if (row.attempts >= MAX_ATTEMPTS) {
    return { ok: false, error: "Too many failed attempts. Please request a new code.", status: 429 };
  }

  const expected = Buffer.from(row.codeHash, "hex");
  const actual = Buffer.from(hashEmailCode(email, purpose, code), "hex");
  const match = expected.length === actual.length && timingSafeEqual(expected, actual);

  if (!match) {
    const nextAttempts = row.attempts + 1;
    await prisma.emailOtpToken.update({ where: { id: row.id }, data: { attempts: nextAttempts } });
    if (nextAttempts >= MAX_ATTEMPTS) {
      // Cancel EVERY open code for this email + purpose, so an older code can't give an attacker fresh guesses.
      await prisma.emailOtpToken.updateMany({ where: { email, purpose, usedAt: null }, data: { usedAt: new Date() } });
    }
    return {
      ok: false,
      error: nextAttempts >= MAX_ATTEMPTS ? "Too many failed attempts. This code has been invalidated; please request a new one." : "Incorrect verification code.",
      status: nextAttempts >= MAX_ATTEMPTS ? 429 : 400,
    };
  }

  // Use this code and cancel any other open ones.
  await prisma.emailOtpToken.updateMany({ where: { email, purpose, usedAt: null }, data: { usedAt: new Date() } });
  return { ok: true };
}

export async function assignUserRoleIfExists(userId: string, roleKey = "USER"): Promise<void> {
  const roleRow = await prisma.roleRecord.findUnique({ where: { key: roleKey } });
  if (roleRow) {
    await prisma.userRoleAssignment.upsert({
      where: { userId_roleId: { userId, roleId: roleRow.id } },
      update: {},
      create: { userId, roleId: roleRow.id },
    });
  }
}

export async function createCustomerSession(
  user: { id: string; name: string | null; email: string; role: UserRole },
  req?: NextRequest | Request,
) {
  // Defence in depth: this session never carries 2FA, so it must never be issued to a staff account.
  if (passwordlessBlocked(user.role)) throw new Error(STAFF_PASSWORDLESS_MESSAGE);

  const meta = extractRequestMeta(req);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const tokenId = randomBytes(16).toString("hex");

  await prisma.adminSession.create({
    data: {
      userId: user.id,
      tokenId,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      expiresAt,
    },
  });

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date(), failedLoginAttempts: 0, lockedUntil: null },
  });

  await prisma.loginHistory.create({
    data: {
      userId: user.id,
      email: user.email,
      success: true,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    },
  });

  const token = await signSession({
    userId: user.id,
    name: user.name ?? user.email.split("@")[0] ?? "User",
    email: user.email,
    role: user.role,
    tokenId,
  });

  return {
    token,
    cookieName: SESSION_COOKIE,
    cookieOptions: sessionCookieOptions(),
  };
}
