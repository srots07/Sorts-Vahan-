import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { errorResponse } from "@/lib/http-error";

const QuerySchema = z.object({
  adminUserId: z.string().trim().optional(),
  action: z.string().trim().optional(),
  entityType: z.string().trim().optional(),
  from: z.string().trim().optional(),
  to: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

export async function GET(req: NextRequest) {
  try {
    await requirePermission("audit.view");
    const raw = Object.fromEntries(req.nextUrl.searchParams.entries());
    const parsed = QuerySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid filter" }, { status: 400 });
    }

    const { adminUserId, action, entityType, from, to, page, limit } = parsed.data;
    const where: Record<string, unknown> = {};
    if (adminUserId) where.adminUserId = adminUserId;
    if (action) where.action = action;
    if (entityType) where.entityType = entityType;
    if (from || to) {
      const createdAt: Record<string, Date> = {};
      if (from) createdAt.gte = new Date(from);
      if (to) {
        const end = new Date(to);
        end.setHours(23, 59, 59, 999);
        createdAt.lte = end;
      }
      where.createdAt = createdAt;
    }

    const [total, logs, admins] = await Promise.all([
      prisma.adminAuditLog.count({ where }),
      prisma.adminAuditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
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
        ...l,
        adminName: adminMap.get(l.adminUserId)?.name ?? l.adminUserId,
        adminEmail: adminMap.get(l.adminUserId)?.email ?? null,
      })),
    });
  } catch (err) {
    return errorResponse(err);
  }
}

