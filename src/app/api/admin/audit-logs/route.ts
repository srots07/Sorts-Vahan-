import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { errorResponse } from "@/lib/http-error";
import { AUDIT_ENTITY_TYPES, auditEntityType } from "@/lib/audit";

const QuerySchema = z.object({
  adminUserId: z.string().trim().optional(),
  action: z.string().trim().toUpperCase().regex(/^[A-Z0-9_]*$/, "Invalid action").optional(),
  entityType: z.string().trim().optional(),
  from: z.string().trim().optional(),
  to: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

/**
 * Admin Audit Log tab. Reads audit_logs, which every admin action writes (recordAudit and the routes that log
 * directly, e.g. vehicle publishing and pricing), so nothing is missing from the tab.
 */
export async function GET(req: NextRequest) {
  try {
    await requirePermission("audit.view");
    const raw = Object.fromEntries(req.nextUrl.searchParams.entries());
    const parsed = QuerySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid filter" }, { status: 400 });
    }

    const { adminUserId, action, entityType, from, to, page, limit } = parsed.data;
    const where: Prisma.AuditLogWhereInput = {};
    if (adminUserId) where.userId = adminUserId;
    if (action) {
      // "PUBLISH" matches PUBLISH and MODEL_PUBLISH, but not UNPUBLISH.
      where.OR = [{ action }, { action: { endsWith: `_${action}` } }, { action: { startsWith: `${action}_` } }];
    }
    if (entityType) {
      const names = AUDIT_ENTITY_TYPES[entityType];
      where.entity = names ? { in: names } : entityType;
    }
    if (from || to) {
      const ts: Prisma.DateTimeFilter = {};
      if (from) ts.gte = new Date(from);
      if (to) {
        const end = new Date(to);
        end.setHours(23, 59, 59, 999);
        ts.lte = end;
      }
      where.ts = ts;
    }

    const [total, logs, admins] = await Promise.all([
      prisma.auditLog.count({ where }),
      prisma.auditLog.findMany({
        where,
        orderBy: { ts: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        select: { id: true, userId: true, action: true, entity: true, entityId: true, ipAddress: true, ts: true },
      }),
      prisma.user.findMany({
        where: { role: { notIn: ["USER", "DEALER"] } },
        select: { id: true, name: true, email: true },
        orderBy: { name: "asc" },
      }),
    ]);

    const adminMap = new Map(admins.map((a) => [a.id, a]));

    return NextResponse.json({
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      admins,
      logs: logs.map((l) => ({
        id: l.id,
        adminUserId: l.userId,
        adminName: adminMap.get(l.userId)?.name ?? l.userId,
        adminEmail: adminMap.get(l.userId)?.email ?? null,
        action: l.action,
        entityType: auditEntityType(l.entity),
        entityId: l.entityId,
        summary: `${l.action} on ${l.entity}`,
        ipAddress: l.ipAddress,
        createdAt: l.ts,
      })),
    });
  } catch (err) {
    return errorResponse(err);
  }
}
