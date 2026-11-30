import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { SessionPayload } from "@/lib/auth";
import { requireStaffSession } from "@/lib/rbac";
import { HttpError, errorResponse } from "@/lib/http-error";
import { CACHE_TAGS } from "@/lib/catalog";
import { PRICING_TAG } from "./data";

export type PricingGuard =
  | { ok: true; session: SessionPayload; permissions: Set<string> }
  | { ok: false; res: NextResponse };

/**
 * Permission check for the pricing admin APIs (permissions come from RBAC role assignments, not the role name).
 * Drafting rules needs `pricing.rule.edit`; verifying needs `pricing.rule.approve` (checked by the caller).
 */
export async function pricingGuard(permission: string): Promise<PricingGuard> {
  try {
    const { session, permissions } = await requireStaffSession();
    if (!permissions.has(permission)) throw new HttpError(403, `Forbidden: you need the "${permission}" permission.`);
    return { ok: true, session, permissions };
  } catch (err) {
    return { ok: false, res: errorResponse(err) };
  }
}

export async function audit(userId: string, action: string, entity: string, entityId: string, diff?: unknown) {
  await prisma.auditLog.create({ data: { userId, action, entity, entityId, diff: diff === undefined ? undefined : JSON.parse(JSON.stringify(diff, (_, v) => (typeof v === "bigint" ? Number(v) : v))) } });
}

/** Any rule / price / RTO change: drop cached pricing so every page re-prices on next request. */
export function bustPricing() {
  revalidateTag(PRICING_TAG, { expire: 0 });
  revalidateTag(CACHE_TAGS.models, { expire: 0 });
}
