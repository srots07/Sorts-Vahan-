import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

export function extractRequestMeta(req?: NextRequest | Request) {
  if (!req) return { ipAddress: null, userAgent: null };
  const h = req.headers;
  const forwarded = h.get("x-forwarded-for");
  const ipAddress = forwarded ? forwarded.split(",")[0].trim() : h.get("x-real-ip") || null;
  const userAgent = h.get("user-agent")?.slice(0, 250) || null;
  return { ipAddress, userAgent };
}

function normalizeEntityType(entity: string): string {
  const e = entity.toLowerCase();
  if (e.includes("car")) return "car";
  if (e.includes("bike")) return "bike";
  if (e.includes("variant")) return "variant";
  if (e.includes("article") || e.includes("news")) return "news";
  if (e.includes("ad")) return "ad";
  if (e.includes("media") || e.includes("hero")) return "media";
  if (e.includes("brand")) return "brand";
  if (e.includes("pricing") || e.includes("rto") || e.includes("rule")) return "pricing";
  if (e.includes("privacy")) return "privacy";
  if (e.includes("auth")) return "auth";
  return e;
}

export async function recordAudit(opts: {
  userId: string;
  action: string;
  entity: string;
  entityId: string;
  summary?: string;
  previousValue?: unknown;
  newValue?: unknown;
  diff?: unknown;
  approvedBy?: string;
  req?: NextRequest | Request;
}) {
  const { ipAddress, userAgent } = extractRequestMeta(opts.req);
  const summary = opts.summary ?? `${opts.action} on ${opts.entity} (${opts.entityId})`;

  const [audit] = await prisma.$transaction([
    prisma.auditLog.create({
      data: {
        userId: opts.userId,
        action: opts.action,
        entity: opts.entity,
        entityId: opts.entityId,
        previousValue: opts.previousValue !== undefined ? (opts.previousValue as object) : undefined,
        newValue: opts.newValue !== undefined ? (opts.newValue as object) : undefined,
        diff: opts.diff !== undefined ? (opts.diff as object) : undefined,
        approvedBy: opts.approvedBy ?? null,
        ipAddress,
        userAgent,
      },
    }),
    prisma.adminAuditLog.create({
      data: {
        adminUserId: opts.userId,
        action: opts.action,
        entityType: normalizeEntityType(opts.entity),
        entityId: opts.entityId,
        summary,
        ipAddress,
      },
    }),
  ]);

  return audit;
}
