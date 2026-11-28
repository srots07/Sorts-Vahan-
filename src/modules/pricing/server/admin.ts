import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { CACHE_TAGS } from "@/lib/catalog";
import type { UserRole } from "@prisma/client";
import { PRICING_TAG } from "./data";

/** Data-entry staff can draft; only admins can verify/activate. */
export const PRICING_EDITORS: UserRole[] = ["SUPER_ADMIN", "ADMIN", "DATA_ENTRY"];
export const PRICING_VERIFIERS: UserRole[] = ["SUPER_ADMIN", "ADMIN"];

export async function pricingSession(roles: UserRole[] = PRICING_EDITORS) {
  const s = await getSession();
  return s && roles.includes(s.role) ? s : null;
}

export async function audit(userId: string, action: string, entity: string, entityId: string, diff?: unknown) {
  await prisma.auditLog.create({ data: { userId, action, entity, entityId, diff: diff === undefined ? undefined : JSON.parse(JSON.stringify(diff, (_, v) => (typeof v === "bigint" ? Number(v) : v))) } });
}

/** Any rule / price / RTO change: drop cached pricing so every page re-prices on next request. */
export function bustPricing() {
  revalidateTag(PRICING_TAG, { expire: 0 });
  revalidateTag(CACHE_TAGS.models, { expire: 0 });
}
