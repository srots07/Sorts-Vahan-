import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { recordAudit } from "@/lib/audit";
import { errorResponse } from "@/lib/http-error";
import { anonymiseCustomer } from "@/lib/privacy";

export async function GET() {
  try {
    await requirePermission("customer.privacy.manage");
  } catch (err) {
    return errorResponse(err);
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
    return errorResponse(err);
  }

  const parsed = actionSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const pr = await prisma.privacyRequest.findUnique({ where: { id: parsed.data.requestId } });
  if (!pr) {
    return NextResponse.json({ error: "Privacy request not found" }, { status: 404 });
  }
  // Only a pending account-deletion request can be completed or cancelled (not exports, not finished ones).
  if (pr.kind !== "DELETE" || pr.status !== "PENDING") {
    return NextResponse.json({ error: `This ${pr.kind.toLowerCase()} request is already ${pr.status.toLowerCase()}.` }, { status: 409 });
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

  const result = await anonymiseCustomer(pr.userId, pr.id);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });

  await recordAudit({
    userId: session.userId,
    action: "PRIVACY_DELETE_COMPLETED",
    entity: "PrivacyRequest",
    entityId: pr.id,
    req,
  });

  return NextResponse.json({ ok: true });
}
