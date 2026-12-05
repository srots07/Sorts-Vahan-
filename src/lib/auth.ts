import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import type { UserRole } from "@prisma/client";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { HttpError } from "@/lib/http-error";

const SECRET = new TextEncoder().encode(env.AUTH_SECRET);

export const SESSION_COOKIE = "gh_session";

export const TWO_FA_MAX_AGE_MS = 12 * 60 * 60 * 1000;

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
  tokenId?: string;
  twoFaVerified?: boolean;
  twoFaVerifiedAt?: number;
}

export function isAllowedAdminEmail(email?: string | null): boolean {
  // Production must set ADMIN_EMAILS; an empty list must not open every staff account.
  if (env.adminEmails.length === 0) return env.NODE_ENV !== "production";
  if (!email) return false;
  return env.adminEmails.includes(email.trim().toLowerCase());
}

/**
 * A session's second factor counts for TWO_FA_MAX_AGE_MS after it was checked. Tokens without a timestamp (signed
 * before the limit existed) count as expired; the admin confirms a current code on /admin/setup-2fa and carries on.
 */
/** Production defaults to on; set REQUIRE_ADMIN_2FA=false to opt out locally or in emergency. */
export const REQUIRE_ADMIN_2FA =
  process.env.REQUIRE_ADMIN_2FA === "true" ||
  (process.env.NODE_ENV === "production" && process.env.REQUIRE_ADMIN_2FA !== "false");

export function isTwoFaValid(session?: SessionPayload | null): boolean {
  if (!session?.twoFaVerified || typeof session.twoFaVerifiedAt !== "number") return false;
  return Date.now() - session.twoFaVerifiedAt < TWO_FA_MAX_AGE_MS;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function signSession(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(SECRET);
}

export async function verifySession(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET);
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

/** Cookie settings shared by every place that sets the session cookie. */
export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
    secure: process.env.NODE_ENV === "production",
  };
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const payload = await verifySession(token);
  // Every session must have a server-side row so it can be revoked (logout, password reset, suspension).
  if (!payload?.tokenId) return null;

  const dbSession = await prisma.adminSession.findUnique({
    where: { tokenId: payload.tokenId },
    select: {
      revokedAt: true,
      expiresAt: true,
      user: { select: { status: true, role: true, name: true, email: true } },
    },
  });
  if (!dbSession || dbSession.revokedAt || dbSession.expiresAt < new Date() || dbSession.user.status === "SUSPENDED" || dbSession.user.status === "LOCKED") {
    return null;
  }

  // Prefer live DB role/identity over JWT claims so demotions take effect without waiting for cookie expiry.
  return {
    ...payload,
    role: dbSession.user.role,
    name: dbSession.user.name,
    email: dbSession.user.email,
  };
}

export const ADMIN_ROLES: UserRole[] = [
  "SUPER_ADMIN",
  "ADMIN",
  "RTO_MANAGER",
  "VEHICLE_DATA_MANAGER",
  "PRICING_MANAGER",
  "INSURANCE_MANAGER",
  "AD_MANAGER",
  "DEALER_MANAGER",
  "CUSTOMER_SUPPORT",
  "CONTENT_MANAGER",
  "FINANCE_MANAGER",
  "DATA_REVIEWER",
  "EDITOR",
  "DATA_ENTRY",
];

export function isAdminRole(role?: UserRole | null): boolean {
  return !!role && ADMIN_ROLES.includes(role);
}

/** @deprecated Role names grant nothing on their own; use `requirePermission` from `@/lib/rbac`. */
export async function requireRole(allowed: UserRole[]): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) throw new HttpError(401, "Unauthorized: login required");
  if (!allowed.includes(session.role)) {
    throw new HttpError(403, "Forbidden: insufficient permissions");
  }
  if (isAdminRole(session.role)) {
    if (!isAllowedAdminEmail(session.email)) {
      throw new HttpError(403, "Forbidden: email not in ADMIN_EMAILS allowlist");
    }
    if (REQUIRE_ADMIN_2FA && !isTwoFaValid(session)) {
      throw new HttpError(403, "Forbidden: 2FA verification required");
    }
  }
  return session;
}
