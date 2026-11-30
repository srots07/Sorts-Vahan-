import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import type { UserRole } from "@prisma/client";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { HttpError } from "@/lib/http-error";

const SECRET = new TextEncoder().encode(env.AUTH_SECRET);

export const SESSION_COOKIE = "gh_session";

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
  tokenId?: string;
  twoFaVerified?: boolean;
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
    select: { revokedAt: true, expiresAt: true, user: { select: { status: true } } },
  });
  if (!dbSession || dbSession.revokedAt || dbSession.expiresAt < new Date() || dbSession.user.status === "SUSPENDED" || dbSession.user.status === "LOCKED") {
    return null;
  }

  return payload;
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
  if (isAdminRole(session.role) && !session.twoFaVerified) {
    throw new HttpError(403, "Forbidden: 2FA verification required");
  }
  return session;
}
