import { redirect } from "next/navigation";
import { getSession, isAdminRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { normalizeNotificationPrefs } from "@/lib/customer-account";
import { getModelUrl } from "@/lib/utils";
import { CustomerAccountClient } from "@/components/account/CustomerAccountClient";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login?next=/account");
  }

  const [user, alerts, reviews, leads, snapshots, consentLogs, privacyRequests, sessions, brands, cities] =
    await Promise.all([
      prisma.user.findUnique({
        where: { id: session.userId },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          avatarUrl: true,
          role: true,
          emailVerifiedAt: true,
          phoneVerifiedAt: true,
          preferredState: true,
          preferredCity: true,
          preferredPin: true,
          preferredCategory: true,
          preferredBrands: true,
          notificationPrefs: true,
          savedComparisons: true,
          recentSearches: true,
          deletionRequestedAt: true,
          deletionScheduledFor: true,
          createdAt: true,
        },
      }),
      prisma.launchAlert.findMany({
        where: { userId: session.userId },
        include: { model: { include: { brand: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.review.findMany({
        where: { userId: session.userId },
        include: { model: { include: { brand: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.lead.findMany({
        where: { userId: session.userId },
        include: {
          model: { select: { name: true, slug: true, type: true, brand: { select: { name: true, slug: true } } } },
          city: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 30,
      }),
      prisma.onroadPriceSnapshot.findMany({
        where: { userId: session.userId },
        orderBy: { calculatedAt: "desc" },
        take: 25,
      }),
      prisma.consentLog.findMany({
        where: { userId: session.userId },
        orderBy: { createdAt: "desc" },
        take: 25,
      }),
      prisma.privacyRequest.findMany({
        where: { userId: session.userId },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
      prisma.adminSession.findMany({
        where: { userId: session.userId, revokedAt: null, expiresAt: { gt: new Date() } },
        orderBy: { lastActiveAt: "desc" },
      }),
      prisma.brand.findMany({ select: { id: true, name: true, slug: true }, orderBy: { name: "asc" } }),
      // Every city (popular first), so a saved preferred city is always in the list.
      prisma.city.findMany({
        select: { id: true, slug: true, name: true, state: true },
        orderBy: [{ isPopular: "desc" }, { name: "asc" }],
      }),
    ]);

  if (!user) {
    redirect("/login?next=/account");
  }
  // Only a yes/no goes to the browser, never the hash itself.
  const hasPassword = Boolean((await prisma.user.findUnique({ where: { id: session.userId }, select: { passwordHash: true } }))?.passwordHash);

  const variantIds = Array.from(new Set(snapshots.map((s) => s.variantId)));
  const variants = variantIds.length
    ? await prisma.variant.findMany({
        where: { id: { in: variantIds } },
        select: {
          id: true,
          name: true,
          model: { select: { name: true, slug: true, type: true, brand: { select: { name: true, slug: true } } } },
        },
      })
    : [];
  const variantMap = new Map(variants.map((v) => [v.id, v]));

  return (
    <CustomerAccountClient
      initialUser={{
        ...user,
        emailVerifiedAt: user.emailVerifiedAt?.toISOString() ?? null,
        mobileVerifiedAt: user.phoneVerifiedAt?.toISOString() ?? null,
        deletionRequestedAt: user.deletionRequestedAt?.toISOString() ?? null,
        deletionScheduledFor: user.deletionScheduledFor?.toISOString() ?? null,
        createdAt: user.createdAt.toISOString(),
        notificationPrefs: normalizeNotificationPrefs(user.notificationPrefs),
        savedComparisons: Array.isArray(user.savedComparisons)
          ? (user.savedComparisons as { slugs: string[]; savedAt: string }[])
          : [],
        recentSearches: (user.recentSearches ?? []).map((q) => ({ query: q })),
      }}
      alerts={alerts.map((a) => ({
        id: a.id,
        modelName: a.model.name,
        brandName: a.model.brand.name,
        url: getModelUrl(a.model.type, a.model.brand.slug, a.model.slug),
        channel: a.channel,
        status: a.model.status,
        notifiedAt: a.notifiedAt?.toISOString() ?? null,
      }))}
      reviews={reviews.map((r) => {
        // Reviews store per-category stars (design, comfort, …); show their average.
        const values = Object.values((r.ratings ?? {}) as Record<string, unknown>).filter((v): v is number => typeof v === "number");
        const overall = values.length ? Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10 : 0;
        return {
          id: r.id,
          modelName: r.model.name,
          brandName: r.model.brand.name,
          rating: overall,
          title: r.title,
          body: r.body,
          status: r.status,
        };
      })}
      enquiries={leads.map((l) => ({
        id: l.id,
        vehicleName: l.model ? `${l.model.brand.name} ${l.model.name}` : "General Enquiry",
        url: l.model ? getModelUrl(l.model.type, l.model.brand.slug, l.model.slug) : null,
        cityName: l.city?.name ?? "—",
        intent: l.kind,
        status: l.status,
        createdAt: l.createdAt.toISOString(),
      }))}
      priceSnapshots={snapshots.map((s) => {
        const v = variantMap.get(s.variantId);
        const lines = Array.isArray(s.lines) ? (s.lines as Array<{ component?: string; amount_paise?: number }>) : [];
        const exPaise = lines.find((l) => l.component === "EX_SHOWROOM")?.amount_paise ?? null;
        return {
          id: s.id,
          vehicleName: v ? `${v.model.brand.name} ${v.model.name} (${v.name})` : "Vehicle no longer listed",
          url: v ? getModelUrl(v.model.type, v.model.brand.slug, v.model.slug) : null,
          cityName: s.rtoCode ?? s.stateCode,
          stateCode: s.stateCode,
          exShowroomInr: exPaise === null ? null : Math.round(exPaise / 100),
          onRoadInr: s.totalPaise === null ? null : Math.round(Number(s.totalPaise) / 100),
          createdAt: s.calculatedAt.toISOString(),
        };
      })}
      consentLogs={consentLogs.map((c) => ({
        id: c.id,
        kind: c.kind,
        granted: c.granted,
        createdAt: c.createdAt.toISOString(),
      }))}
      privacyRequests={privacyRequests.map((p) => ({
        id: p.id,
        kind: p.kind,
        status: p.status,
        scheduledFor: p.scheduledFor?.toISOString() ?? null,
        createdAt: p.createdAt.toISOString(),
      }))}
      sessions={sessions.map((s) => ({
        id: s.id,
        ipAddress: s.ipAddress,
        userAgent: s.userAgent,
        lastActiveAt: s.lastActiveAt.toISOString(),
        isCurrent: s.tokenId === session.tokenId,
      }))}
      brands={brands}
      cities={cities}
      isStaff={isAdminRole(user.role)}
      hasPassword={hasPassword}
    />
  );
}
