import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { recordAudit } from "@/lib/audit";
import { errorResponse } from "@/lib/http-error";

/** DELETE ?id= — remove a launch-alert subscription (e.g. when a customer asks to stop alerts). */
export async function DELETE(req: NextRequest) {
  try {
    const session = await requirePermission("customer.privacy.manage");
    const id = req.nextUrl.searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Alert id required" }, { status: 400 });
    await prisma.launchAlert.delete({ where: { id } });
    await recordAudit({ userId: session.userId, action: "DELETE_LAUNCH_ALERT", entity: "LaunchAlert", entityId: id, req });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
