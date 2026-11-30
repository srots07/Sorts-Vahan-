import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { isAdminRole } from "@/lib/auth";

/**
 * DPDP account erasure: removes personal data but keeps rows that other records or the law need
 * (reviews stay, attributed to "Deleted User"; consent logs stay as proof of consent).
 * Staff accounts are never erased this way — remove their admin access first.
 */
export async function anonymiseCustomer(userId: string, privacyRequestId?: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true, email: true } });
  if (!user) return { ok: false, error: "Account not found" };
  if (isAdminRole(user.role)) return { ok: false, error: "Staff accounts can't be erased from here. Remove their admin role first." };

  const now = new Date();
  await prisma.$transaction([
    prisma.lead.updateMany({
      where: { userId },
      data: { userId: null, name: "Deleted Customer", phone: "0000000000", email: "deleted@anonymised.local" },
    }),
    prisma.launchAlert.deleteMany({ where: { OR: [{ userId }, { email: user.email }] } }),
    prisma.contactMessage.updateMany({
      where: { OR: [{ userId }, { email: user.email }] },
      data: { userId: null, name: "Deleted Customer", email: "deleted@anonymised.local", phone: null },
    }),
    prisma.onroadPriceSnapshot.updateMany({ where: { userId }, data: { userId: null } }),
    prisma.adminSession.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: now } }),
    prisma.user.update({
      where: { id: userId },
      data: {
        name: "Deleted User",
        email: `deleted-${userId.slice(-8)}@anonymised.local`,
        phone: null,
        avatarUrl: null,
        passwordHash: null,
        totpSecretEncrypted: null,
        recoveryCodesHash: [],
        status: "SUSPENDED",
        preferredState: null,
        preferredCity: null,
        preferredPin: null,
        preferredBrands: [],
        savedModelIds: [],
        savedComparisons: [],
        recentSearches: [],
        registrationLocation: Prisma.DbNull,
        deletionScheduledFor: null,
      },
    }),
    prisma.privacyRequest.updateMany({
      where: privacyRequestId ? { id: privacyRequestId } : { userId, kind: "DELETE", status: "PENDING" },
      data: { status: "COMPLETED", completedAt: now },
    }),
  ]);
  return { ok: true };
}

/** Erases every account whose 30-day deletion grace period has ended. Used by the scheduled job. */
export async function processDueDeletions(now = new Date()) {
  const due = await prisma.privacyRequest.findMany({
    where: { kind: "DELETE", status: "PENDING", scheduledFor: { lte: now } },
    select: { id: true, userId: true },
    take: 200,
  });
  let completed = 0;
  const skipped: Array<{ requestId: string; reason: string }> = [];
  for (const r of due) {
    const res = await anonymiseCustomer(r.userId, r.id);
    if (res.ok) completed++;
    else skipped.push({ requestId: r.id, reason: res.error });
  }
  return { due: due.length, completed, skipped };
}
