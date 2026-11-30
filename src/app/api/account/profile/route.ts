import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession, hashPassword, verifyPassword, SESSION_COOKIE } from "@/lib/auth";
import { extractRequestMeta } from "@/lib/audit";
import { normalizeNotificationPrefs } from "@/lib/customer-account";

const updateProfileSchema = z.object({
  action: z
    .enum([
      "update_profile",
      "update_notifications",
      "logout_all",
      "save_comparison",
      "remove_comparison",
      "clear_searches",
      "change_password",
      "revoke_session",
    ])
    .optional(),
  currentPassword: z.string().max(128).optional(),
  newPassword: z.string().min(8, "New password must be at least 8 characters").max(128).optional(),
  sessionId: z.string().min(1).optional(),
  name: z.string().trim().min(2).max(80).optional(),
  phone: z
    .string()
    .trim()
    .nullable()
    .optional()
    .refine((v) => !v || /^[6-9]\d{9}$/.test(v), "Enter a valid 10-digit Indian mobile number"),
  preferredState: z.string().trim().max(40).nullable().optional(),
  preferredCity: z.string().trim().max(80).nullable().optional(),
  preferredPin: z
    .string()
    .trim()
    .nullable()
    .optional()
    .refine((v) => !v || /^\d{6}$/.test(v), "Enter a valid 6-digit PIN code"),
  preferredCategory: z.enum(["CAR", "BIKE", "ALL"]).nullable().optional(),
  preferredBrands: z.array(z.string().trim().max(60)).max(20).optional(),
  notificationPrefs: z
    .object({
      priceAlerts: z.boolean().optional(),
      newsletter: z.boolean().optional(),
    })
    .optional(),
  comparisonSlugs: z.array(z.string().trim().max(120)).min(2).max(4).optional(),
  comparisonIndex: z.number().int().min(0).optional(),
});

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      avatarUrl: true,
      role: true,
      emailVerifiedAt: true,
      phoneVerifiedAt: true,
      preferredState: true,
      preferredCity: true,
      preferredPin: true,
      preferredCategory: true,
      preferredBrands: true,
      notificationPrefs: true,
      savedComparisons: true,
      recentSearches: true,
      deletionRequestedAt: true,
      deletionScheduledFor: true,
      createdAt: true,
      lastLoginAt: true,
    },
  });

  if (!user) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  const sessions = await prisma.adminSession.findMany({
    where: { userId: session.userId, revokedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { lastActiveAt: "desc" },
    select: { id: true, tokenId: true, ipAddress: true, userAgent: true, lastActiveAt: true, createdAt: true },
  });

  return NextResponse.json({
    user: {
      ...user,
      notificationPrefs: normalizeNotificationPrefs(user.notificationPrefs),
    },
    sessions,
    currentTokenId: session.tokenId ?? null,
  });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const raw = await req.json().catch(() => ({}));
  const parsed = updateProfileSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }

  const data = parsed.data;
  const meta = extractRequestMeta(req);

  if (data.action === "logout_all") {
    await prisma.adminSession.updateMany({
      where: { userId: session.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    const res = NextResponse.json({ ok: true, loggedOutAll: true });
    res.cookies.delete(SESSION_COOKIE);
    return res;
  }

  if (data.action === "change_password") {
    if (!data.newPassword) return NextResponse.json({ error: "Enter a new password (at least 8 characters)." }, { status: 400 });
    const user = await prisma.user.findUnique({ where: { id: session.userId }, select: { passwordHash: true } });
    if (!user) return NextResponse.json({ error: "Account not found" }, { status: 404 });
    // Accounts made with an email code or Google have no password yet: they may set one. Otherwise the current
    // password is required.
    if (user.passwordHash && !(await verifyPassword(data.currentPassword ?? "", user.passwordHash))) {
      return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
    }
    await prisma.$transaction([
      prisma.user.update({ where: { id: session.userId }, data: { passwordHash: await hashPassword(data.newPassword), failedLoginAttempts: 0, lockedUntil: null } }),
      // Sign out every other device; this one stays signed in.
      prisma.adminSession.updateMany({
        where: { userId: session.userId, revokedAt: null, ...(session.tokenId ? { NOT: { tokenId: session.tokenId } } : {}) },
        data: { revokedAt: new Date() },
      }),
    ]);
    return NextResponse.json({ ok: true, hadPassword: Boolean(user.passwordHash) });
  }

  if (data.action === "revoke_session" && data.sessionId) {
    const { count } = await prisma.adminSession.updateMany({
      where: { id: data.sessionId, userId: session.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return count ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Session not found" }, { status: 404 });
  }

  if (data.action === "clear_searches") {
    await prisma.user.update({
      where: { id: session.userId },
      data: { recentSearches: [] },
    });
    return NextResponse.json({ ok: true });
  }

  if (data.action === "save_comparison" && data.comparisonSlugs) {
    const existing = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { savedComparisons: true },
    });
    const list = Array.isArray(existing?.savedComparisons) ? (existing.savedComparisons as Prisma.JsonArray) : [];
    const key = data.comparisonSlugs.join("|");
    // Saving the same comparison again moves it to the top instead of adding a duplicate.
    const others = list.filter((c) => {
      const slugs = (c as { slugs?: unknown } | null)?.slugs;
      return !(Array.isArray(slugs) && slugs.join("|") === key);
    });
    const updated = [{ slugs: data.comparisonSlugs, savedAt: new Date().toISOString() }, ...others].slice(0, 15);
    await prisma.user.update({
      where: { id: session.userId },
      data: { savedComparisons: updated as Prisma.InputJsonValue },
    });
    return NextResponse.json({ ok: true, savedComparisons: updated });
  }

  if (data.action === "remove_comparison" && typeof data.comparisonIndex === "number") {
    const existing = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { savedComparisons: true },
    });
    const list = Array.isArray(existing?.savedComparisons) ? [...(existing.savedComparisons as Prisma.JsonArray)] : [];
    list.splice(data.comparisonIndex, 1);
    await prisma.user.update({
      where: { id: session.userId },
      data: { savedComparisons: list as Prisma.InputJsonValue },
    });
    return NextResponse.json({ ok: true, savedComparisons: list });
  }

  const existingUser = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { phone: true, phoneVerifiedAt: true, notificationPrefs: true },
  });
  if (!existingUser) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  if (data.action === "update_notifications" && data.notificationPrefs) {
    const prevPrefs = normalizeNotificationPrefs(existingUser.notificationPrefs);
    const nextPrefs = normalizeNotificationPrefs(data.notificationPrefs);

    await prisma.user.update({
      where: { id: session.userId },
      data: { notificationPrefs: nextPrefs as unknown as Prisma.InputJsonValue },
    });

    const consentEvents: { kind: string; granted: boolean }[] = [];
    if (prevPrefs.priceAlerts !== nextPrefs.priceAlerts) {
      consentEvents.push({ kind: "PRICE_ALERTS", granted: nextPrefs.priceAlerts });
    }
    if (prevPrefs.newsletter !== nextPrefs.newsletter) {
      consentEvents.push({ kind: "NEWSLETTER", granted: nextPrefs.newsletter });
    }
    if (consentEvents.length > 0) {
      await prisma.consentLog.createMany({
        data: consentEvents.map((ev) => ({
          userId: session.userId,
          kind: ev.kind,
          granted: ev.granted,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        })),
      });
    }

    return NextResponse.json({ ok: true, notificationPrefs: nextPrefs });
  }

  const phoneChanged = data.phone !== undefined && data.phone !== existingUser.phone;

  const updated = await prisma.user.update({
    where: { id: session.userId },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.phone !== undefined ? { phone: data.phone || null } : {}),
      ...(phoneChanged ? { phoneVerifiedAt: null } : {}),
      ...(data.preferredState !== undefined ? { preferredState: data.preferredState || null } : {}),
      ...(data.preferredCity !== undefined ? { preferredCity: data.preferredCity || null } : {}),
      ...(data.preferredPin !== undefined ? { preferredPin: data.preferredPin || null } : {}),
      ...(data.preferredCategory !== undefined ? { preferredCategory: data.preferredCategory || null } : {}),
      ...(data.preferredBrands !== undefined ? { preferredBrands: data.preferredBrands } : {}),
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      avatarUrl: true,
      preferredState: true,
      preferredCity: true,
      preferredPin: true,
      preferredCategory: true,
      preferredBrands: true,
      phoneVerifiedAt: true,
    },
  });

  return NextResponse.json({ ok: true, user: updated });
}
