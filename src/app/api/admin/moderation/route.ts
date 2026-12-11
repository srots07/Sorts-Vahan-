import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import type { LeadStatus, PublishStatus, ReportStatus, ReviewStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { revalidateCatalog } from "@/lib/catalog";
import { errorResponse } from "@/lib/http-error";

/** Which permission each moderation queue needs, and which statuses it accepts. */
const KINDS = {
  review: { permission: "content.manage", statuses: ["PENDING", "APPROVED", "REJECTED"] },
  lead: { permission: "leads.manage", statuses: ["NEW", "SENT", "CONTACTED", "CLOSED"] },
  specReport: { permission: "vehicles.edit", statuses: ["OPEN", "RESOLVED", "DISMISSED"] },
  usedVehicle: { permission: "vehicles.publish", statuses: ["DRAFT", "PUBLISHED", "ARCHIVED"] },
} as const;

type Kind = keyof typeof KINDS;
const isKind = (k: unknown): k is Kind => typeof k === "string" && k in KINDS;

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const kind = body.kind;
    if (!isKind(kind)) return NextResponse.json({ error: "Unknown moderation kind" }, { status: 400 });
    const session = await requirePermission(KINDS[kind].permission);
    if (typeof body.id !== "string" || !body.id) return NextResponse.json({ error: "id required" }, { status: 400 });
    if (!(KINDS[kind].statuses as readonly string[]).includes(String(body.status ?? ""))) {
      return NextResponse.json({ error: `Invalid status for ${kind}` }, { status: 400 });
    }

    if (kind === "review") {
      const status = body.status as ReviewStatus;
      const updated = await prisma.review.update({
        where: { id: body.id },
        data: { status, rejectReason: status === "REJECTED" ? String(body.reason || "").slice(0, 300) || null : null },
      });
      await prisma.auditLog.create({
        data: { userId: session.userId, action: `REVIEW_${status}`, entity: "Review", entityId: updated.id },
      });
      revalidateCatalog("reviews");
      return NextResponse.json({ ok: true });
    }

    if (kind === "lead") {
      const status = body.status as LeadStatus;
      const updated = await prisma.lead.update({ where: { id: body.id }, data: { status } });
      await prisma.auditLog.create({
        data: { userId: session.userId, action: `LEAD_${status}`, entity: "Lead", entityId: updated.id },
      });
      return NextResponse.json({ ok: true });
    }

    if (kind === "usedVehicle") {
      const status = body.status as PublishStatus;
      const updated = await prisma.usedVehicleListing.update({ where: { id: body.id }, data: { status } });
      await prisma.auditLog.create({
        data: { userId: session.userId, action: `USED_VEHICLE_${status}`, entity: "UsedVehicleListing", entityId: updated.id },
      });
      revalidatePath("/used-trucks");
      revalidatePath("/used-autos");
      revalidatePath("/used-cars");
      revalidatePath("/used-bikes");
      return NextResponse.json({ ok: true });
    }

    const status = body.status as ReportStatus;
    const updated = await prisma.specReport.update({ where: { id: body.id }, data: { status } });
    await prisma.auditLog.create({
      data: { userId: session.userId, action: `SPEC_REPORT_${status}`, entity: "SpecReport", entityId: updated.id },
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const kind = req.nextUrl.searchParams.get("kind");
    const id = req.nextUrl.searchParams.get("id");
    if (!id || !isKind(kind)) return NextResponse.json({ error: "Valid kind and id required" }, { status: 400 });
    const session = await requirePermission(KINDS[kind].permission);

    if (kind === "lead") {
      await prisma.lead.delete({ where: { id } });
    } else if (kind === "review") {
      await prisma.review.delete({ where: { id } });
      revalidateCatalog("reviews"); // an approved review disappears from the model page now
    } else if (kind === "usedVehicle") {
      await prisma.usedVehicleListing.delete({ where: { id } });
      revalidatePath("/used-trucks");
      revalidatePath("/used-autos");
      revalidatePath("/used-cars");
      revalidatePath("/used-bikes");
    } else {
      await prisma.specReport.delete({ where: { id } });
    }

    await prisma.auditLog.create({
      data: { userId: session.userId, action: `DELETE_${kind.toUpperCase()}`, entity: kind, entityId: id },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
