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

export async function recordAudit(opts: {
  userId: string;
  action: string;
  entity: string;
  entityId: string;
  previousValue?: unknown;
  newValue?: unknown;
  diff?: unknown;
  approvedBy?: string;
  req?: NextRequest | Request;
}) {
  const { ipAddress, userAgent } = extractRequestMeta(opts.req);
  return prisma.auditLog.create({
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
  });
}

