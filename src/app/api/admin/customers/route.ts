import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requirePermission, requireStaffSession } from "@/lib/rbac";
import { recordAudit } from "@/lib/audit";
import { HttpError, errorResponse } from "@/lib/http-error";
import { maskEmail, maskPhone } from "@/lib/mask";

const PAGE_SIZE = 25;

/** GET ?q=&page= — customer accounts (role USER). Email/phone are masked unless you hold customer.pii.view. */
export async function GET(req: NextRequest) {
  try {
    const { session, permissions } = await requireStaffSession();
    if (!permissions.has("customers.view")) throw new HttpError(403, 'Forbidden: you need the "View Customers" permission (customers.view).');
    const canSeePii = permissions.has("customer.pii.view");

    const q = (req.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80);
    const page = Math.max(1, Number(req.nextUrl.searchParams.get("page")) || 1);
    const where: Prisma.UserWhereInput = {
      role: "USER",
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
              { phone: { contains: q } },
            ],
          }
        : {}),
    };

    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          status: true,
          emailVerifiedAt: true,
          preferredCity: true,
          createdAt: true,
          lastLoginAt: true,
          deletionScheduledFor: true,
          _count: { select: { reviews: true, launchAlerts: true, privacyRequests: true } },
        },
      }),
    ]);

    const ids = users.map((u) => u.id);
    const leadCounts = ids.length
      ? await prisma.lead.groupBy({ by: ["userId"], where: { userId: { in: ids } }, _count: true })
      : [];
    const leadsBy = new Map(leadCounts.map((l) => [l.userId, l._count]));

    // Searching by contact details with PII unmasked is itself an access to personal data: log it.
    if (canSeePii && q) {
      await recordAudit({ userId: session.userId, action: "CUSTOMER_SEARCH", entity: "User", entityId: "search", newValue: { q }, req });
    }

    return NextResponse.json({
      total,
      page,
      pageSize: PAGE_SIZE,
      canSeePii,
      customers: users.map((u) => ({
        id: u.id,
        name: u.name,
        email: canSeePii ? u.email : maskEmail(u.email),
        phone: u.phone ? (canSeePii ? u.phone : maskPhone(u.phone)) : null,
        status: u.status,
        emailVerified: Boolean(u.emailVerifiedAt),
        city: u.preferredCity,
        createdAt: u.createdAt.toISOString(),
        lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
        deletionScheduledFor: u.deletionScheduledFor?.toISOString() ?? null,
        reviews: u._count.reviews,
        alerts: u._count.launchAlerts,
        leads: leadsBy.get(u.id) ?? 0,
      })),
    });
  } catch (err) {
    return errorResponse(err);
  }
}

const PatchSchema = z.object({ userId: z.string().min(1), status: z.enum(["ACTIVE", "SUSPENDED"]) });

/** PATCH { userId, status } — suspend or reactivate a customer. Suspending signs them out everywhere. */
export async function PATCH(req: NextRequest) {
  try {
    const session = await requirePermission("customer.privacy.manage");
    const parsed = PatchSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: "userId and status (ACTIVE or SUSPENDED) required" }, { status: 400 });
    const { userId, status } = parsed.data;

    const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true, status: true, email: true } });
    if (!user || user.role !== "USER") return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    if (user.email.endsWith("@anonymised.local")) return NextResponse.json({ error: "This account was erased and can't be reactivated." }, { status: 409 });

    await prisma.user.update({ where: { id: userId }, data: { status } });
    if (status === "SUSPENDED") {
      await prisma.adminSession.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
    }
    await recordAudit({
      userId: session.userId,
      action: status === "SUSPENDED" ? "CUSTOMER_SUSPEND" : "CUSTOMER_REACTIVATE",
      entity: "User",
      entityId: userId,
      previousValue: { status: user.status },
      newValue: { status },
      req,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
