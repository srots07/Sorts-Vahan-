import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { extractRequestMeta } from "@/lib/audit";
import { computeDeletionSchedule, normalizeNotificationPrefs } from "@/lib/customer-account";

/**
 * GET /api/account/privacy — DPDP Act data export (only authenticated user's own data).
 */
export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [user, priceSnapshots] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        preferredState: true,
        preferredCity: true,
        preferredPin: true,
        preferredCategory: true,
        preferredBrands: true,
        notificationPrefs: true,
        savedComparisons: true,
        recentSearches: true,
        emailVerifiedAt: true,
        phoneVerifiedAt: true,
        deletionRequestedAt: true,
        deletionScheduledFor: true,
        createdAt: true,
        lastLoginAt: true,
        launchAlerts: {
          select: { id: true, modelId: true, channel: true, createdAt: true },
        },
        reviews: {
          select: { id: true, modelId: true, ratings: true, title: true, body: true, status: true, createdAt: true },
        },
        consentLogs: {
          orderBy: { createdAt: "desc" },
          select: { id: true, kind: true, granted: true, createdAt: true },
        },
        privacyRequests: {
          orderBy: { createdAt: "desc" },
          select: { id: true, kind: true, status: true, scheduledFor: true, completedAt: true, createdAt: true },
        },
      },
    }),
    prisma.onroadPriceSnapshot.findMany({
      where: { userId: session.userId },
      select: { id: true, variantId: true, stateCode: true, rtoCode: true, totalPaise: true, calculatedAt: true },
    }),
  ]);

  if (!user) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  const [leads, contactMessages] = await Promise.all([
    prisma.lead.findMany({
      where: { userId: session.userId },
      select: { id: true, kind: true, modelId: true, variantId: true, cityId: true, name: true, phone: true, email: true, status: true, createdAt: true },
    }),
    prisma.contactMessage.findMany({
      where: { OR: [{ userId: session.userId }, { email: user.email }] },
      select: { id: true, topic: true, name: true, email: true, phone: true, company: true, message: true, status: true, createdAt: true },
    }),
  ]);

  const download = req.nextUrl.searchParams.get("download") === "1";
  const payload = {
    exportedAt: new Date().toISOString(),
    law: "India Digital Personal Data Protection (DPDP) Act",
    profile: {
      ...user,
      notificationPrefs: normalizeNotificationPrefs(user.notificationPrefs),
      leads,
      contactMessages,
      priceSnapshots: priceSnapshots.map((s) => ({
        ...s,
        totalPaise: s.totalPaise?.toString() ?? null,
      })),
    },
  };

  if (download) {
    await prisma.privacyRequest.create({
      data: {
        userId: session.userId,
        kind: "EXPORT",
        status: "COMPLETED",
        completedAt: new Date(),
      },
    });
    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="sorts-vahan-my-data-${session.userId.slice(-6)}.json"`,
      },
    });
  }

  return NextResponse.json(payload);
}

/**
 * POST /api/account/privacy — Request account deletion (30-day grace period).
 */
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const scheduledFor = computeDeletionSchedule(now);
  const meta = extractRequestMeta(req);

  const existing = await prisma.privacyRequest.findFirst({
    where: { userId: session.userId, kind: "DELETE", status: "PENDING" },
  });
  if (existing) {
    return NextResponse.json({ ok: true, request: existing, alreadyScheduled: true });
  }

  const [reqRow] = await prisma.$transaction([
    prisma.privacyRequest.create({
      data: {
        userId: session.userId,
        kind: "DELETE",
        status: "PENDING",
        scheduledFor,
      },
    }),
    prisma.user.update({
      where: { id: session.userId },
      data: {
        deletionRequestedAt: now,
        deletionScheduledFor: scheduledFor,
      },
    }),
    prisma.consentLog.create({
      data: {
        userId: session.userId,
        kind: "ACCOUNT_DELETION_REQUEST",
        granted: true,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      },
    }),
  ]);

  return NextResponse.json({ ok: true, request: reqRow, scheduledFor });
}

/**
 * DELETE /api/account/privacy — Cancel a pending deletion request within the 30-day grace window.
 */
export async function DELETE(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const meta = extractRequestMeta(req);
  await prisma.$transaction([
    prisma.privacyRequest.updateMany({
      where: { userId: session.userId, kind: "DELETE", status: "PENDING" },
      data: { status: "CANCELLED" },
    }),
    prisma.user.update({
      where: { id: session.userId },
      data: { deletionRequestedAt: null, deletionScheduledFor: null },
    }),
    prisma.consentLog.create({
      data: {
        userId: session.userId,
        kind: "ACCOUNT_DELETION_CANCELLED",
        granted: true,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      },
    }),
  ]);

  return NextResponse.json({ ok: true });
}
