import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { revalidateCatalog } from "@/lib/catalog";

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireRole(["SUPER_ADMIN", "ADMIN", "EDITOR"]);
    const body = await req.json();

    if (body.kind === "review") {
      const updated = await prisma.review.update({
        where: { id: body.id },
        data: { status: body.status, rejectReason: body.reason || null },
      });
      await prisma.auditLog.create({
        data: { userId: session.userId, action: `REVIEW_${body.status}`, entity: "Review", entityId: updated.id },
      });
      revalidateCatalog("reviews");
      return NextResponse.json({ ok: true });
    }

    if (body.kind === "lead") {
      const updated = await prisma.lead.update({
        where: { id: body.id },
        data: { status: body.status },
      });
      await prisma.auditLog.create({
        data: { userId: session.userId, action: `LEAD_${body.status}`, entity: "Lead", entityId: updated.id },
      });
      revalidateCatalog("reviews");
      return NextResponse.json({ ok: true });
    }

    if (body.kind === "specReport") {
      const updated = await prisma.specReport.update({
        where: { id: body.id },
        data: { status: body.status },
      });
      return NextResponse.json({ ok: true, updated });
    }

    return NextResponse.json({ error: "Unknown moderation kind" }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed" }, { status: 403 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await requireRole(["SUPER_ADMIN", "ADMIN", "EDITOR"]);
    const kind = req.nextUrl.searchParams.get("kind");
    const id = req.nextUrl.searchParams.get("id");
    if (!id || !kind) return NextResponse.json({ error: "kind and id required" }, { status: 400 });

    if (kind === "lead") {
      await prisma.lead.delete({ where: { id } });
    } else if (kind === "review") {
      await prisma.review.delete({ where: { id } });
    } else if (kind === "specReport") {
      await prisma.specReport.delete({ where: { id } });
    } else {
      return NextResponse.json({ error: "Unknown kind" }, { status: 400 });
    }

    await prisma.auditLog.create({
      data: { userId: session.userId, action: `DELETE_${kind.toUpperCase()}`, entity: kind, entityId: id },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed" }, { status: 403 });
  }
}

