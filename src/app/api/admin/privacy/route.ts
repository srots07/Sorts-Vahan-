import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { recordAudit } from "@/lib/audit";

export async function GET() {
  try {
    await requirePermission("customer.privacy.manage");
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Forbidden";
    return NextResponse.json({ error: msg }, { status: msg.startsWith("Unauthorized") ? 401 : 403 });
  }

  const requests = await prisma.privacyRequest.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      user: { select: { id: true, name: true, email: true, deletionScheduledFor: true } },
    },
  });

  const masked = requests.map((r) => ({
    ...r,
    user: {
      ...r.user,
      email: r.user.email.replace(/(^.).*(@.*$)/, "$1***$2"),
    },
  }));

  return NextResponse.json({ requests: masked });
}

const actionSchema = z.object({
  requestId: z.string().min(1),
  action: z.enum(["COMPLETE_DELETE", "CANCEL"]),
});

export async function PATCH(req: NextRequest) {
  let session;
  try {
    session = await requirePermission("customer.privacy.manage");
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Forbidden";
    return NextResponse.json({ error: msg }, { status: msg.startsWith("Unauthorized") ? 401 : 403 });
  }

  const parsed = actionSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const pr = await prisma.privacyRequest.findUnique({ where: { id: parsed.data.requestId } });
  if (!pr) {
    return NextResponse.json({ error: "Privacy request not found" }, { status: 404 });
  }

  if (parsed.data.action === "CANCEL") {
    await prisma.$transaction([
      prisma.privacyRequest.update({
        where: { id: pr.id },
        data: { status: "CANCELLED" },
      }),
      prisma.user.update({
        where: { id: pr.userId },
        data: { deletionRequestedAt: null, deletionScheduledFor: null },
      }),
    ]);
    await recordAudit({
      userId: session.userId,
      action: "PRIVACY_DELETE_CANCELLED",
      entity: "PrivacyRequest",
      entityId: pr.id,
      req,
    });
    return NextResponse.json({ ok: true });
  }

  const anonEmail = `deleted-${pr.userId.slice(-8)}@anonymised.local`;
  await prisma.$transaction([
    prisma.lead.updateMany({
      where: { userId: pr.userId },
      data: { userId: null, name: "Deleted Customer", phone: "0000000000", email: "deleted@anonymised.local" },
    }),
    prisma.adminSession.updateMany({
      where: { userId: pr.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
    prisma.user.update({
      where: { id: pr.userId },
      data: {
        name: "Deleted User",
        email: anonEmail,
        phone: null,
        avatarUrl: null,
        passwordHash: null,
        status: "SUSPENDED",
        preferredState: null,
        preferredCity: null,
        preferredPin: null,
        preferredBrands: [],
        savedComparisons: [],
        recentSearches: [],
      },
    }),
    prisma.privacyRequest.update({
      where: { id: pr.id },
      data: { status: "COMPLETED", completedAt: new Date() },
    }),
  ]);

  await recordAudit({
    userId: session.userId,
    action: "PRIVACY_DELETE_COMPLETED",
    entity: "PrivacyRequest",
    entityId: pr.id,
    req,
  });

  return NextResponse.json({ ok: true });
}
