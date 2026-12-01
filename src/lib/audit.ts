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

/**
 * Audit Log tab groups: the exact `entity` names stored in audit_logs for each filter option. Exact names, not
 * substring matches ("AdminSession" contains "ad", "Lead" contains "ad"…). New entity names belong here.
 */
export const AUDIT_ENTITY_TYPES: Record<string, string[]> = {
  vehicle: ["Model", "Car", "Bike", "SpecReport"],
  variant: ["Variant"],
  pricing: [
    "PricingRule", "RtoOffice", "PinRtoMap", "ExShowroomPrice", "OnroadPriceSnapshot", "VehicleOffer",
    "Accessory", "City", "offer", "accessory", "city", "tp", "od",
  ],
  news: ["Article", "News"],
  ad: ["Ad"],
  media: ["Media", "HeroSlide"],
  brand: ["Brand"],
  dealer: ["Dealer", "Lead"],
  user: ["User", "AccessRequest", "RoleRecord", "AdminSession"],
  auth: ["auth"],
  privacy: ["PrivacyRequest"],
  site: ["SiteSetting", "Review", "ContactMessage", "LaunchAlert"],
};

const ENTITY_TYPE_BY_NAME = new Map(Object.entries(AUDIT_ENTITY_TYPES).flatMap(([type, names]) => names.map((n) => [n, type] as const)));

/** Filter group of a stored entity name; unknown names show as themselves (lower-case). */
export function auditEntityType(entity: string): string {
  return ENTITY_TYPE_BY_NAME.get(entity) ?? entity.toLowerCase();
}

const normalizeEntityType = auditEntityType;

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
