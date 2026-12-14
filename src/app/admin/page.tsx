import { redirect } from "next/navigation";
import { getSession, isAdminRole, isAllowedAdminEmail, isTwoFaValid, REQUIRE_ADMIN_2FA } from "@/lib/auth";
import { getUserPermissions } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { maskPhone } from "@/lib/mask";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getSession();
  if (!session || !isAdminRole(session.role) || !isAllowedAdminEmail(session.email)) {
    redirect("/login?next=/admin");
  }
  if (REQUIRE_ADMIN_2FA && !isTwoFaValid(session)) {
    redirect("/admin/setup-2fa");
  }

  // Each tab only gets data its permission allows (the APIs enforce the same permissions).
  const permissions = await getUserPermissions(session.userId);
  const can = (p: string) => permissions.includes(p);
  const canVehicles = can("vehicles.view") || can("vehicles.edit");
  const canContent = can("content.manage");
  const canAds = can("ads.manage");
  const canLeads = can("leads.manage");
  const canPii = can("customer.pii.view");
  const canCustomers = can("customers.view");
  const canDealers = can("dealers.manage");
  const canAudit = can("audit.view");
  const none = <T,>(): Promise<T[]> => Promise.resolve([]);

  const [
    modelsCount,
    upcomingCount,
    draftCount,
    publishedCount,
    deletedSampleCount,
    articlesCount,
    variantsCount,
    leadsCount,
    missingImagesCount,
    missingSpecsCount,
    models,
    articles,
    ads,
    adEventCounts,
    brands,
    cities,
    leads,
    pendingReviews,
    specReports,
    auditLogs,
    impressions,
    clicks,
    dealers,
    dealerLeadCounts,
    launchAlerts,
    usedListings,
  ] = await Promise.all([
    prisma.model.count({ where: { deletedAt: null } }),
    prisma.model.count({ where: { status: "UPCOMING", deletedAt: null } }),
    prisma.model.count({ where: { status: "DRAFT", deletedAt: null } }),
    prisma.model.count({ where: { status: "LAUNCHED", deletedAt: null } }),
    prisma.model.count({ where: { isSample: true, deletedAt: { not: null } } }),
    prisma.article.count(),
    prisma.variant.count({ where: { model: { deletedAt: null } } }),
    prisma.lead.count(),
    prisma.model.count({ where: { deletedAt: null, media: { none: {} } } }),
    prisma.model.count({ where: { deletedAt: null, variants: { none: {} } } }),
    canVehicles
      ? prisma.model.findMany({
          where: { deletedAt: null },
          include: {
            brand: { select: { name: true } },
            variants: { orderBy: { exShowroomPrice: "asc" }, take: 1, select: { exShowroomPrice: true } },
            _count: { select: { variants: true, media: true } },
          },
          orderBy: { createdAt: "desc" },
        })
      : none<never>(),
    canContent ? prisma.article.findMany({ orderBy: { publishAt: "desc" }, take: 60 }) : none<never>(),
    canAds ? prisma.ad.findMany({ orderBy: { createdAt: "desc" } }) : none<never>(),
    canAds ? prisma.adEvent.groupBy({ by: ["adId", "kind"], _count: true }) : none<never>(),
    prisma.brand.findMany({ orderBy: { name: "asc" } }),
    prisma.city.findMany({ orderBy: { name: "asc" } }),
    canLeads
      ? prisma.lead.findMany({
          include: { model: { include: { brand: true } }, city: true, dealer: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
          take: 100,
        })
      : none<never>(),
    canContent
      ? prisma.review.findMany({
          where: { status: "PENDING" },
          include: { model: { include: { brand: true } }, user: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
        })
      : none<never>(),
    can("vehicles.edit")
      ? prisma.specReport.findMany({
          where: { status: "OPEN" },
          include: { model: { include: { brand: true } } },
          orderBy: { createdAt: "desc" },
          take: 50,
        })
      : none<never>(),
    canAudit
      ? prisma.auditLog.findMany({
          include: { user: { select: { name: true } } },
          orderBy: { ts: "desc" },
          take: 100,
        })
      : none<never>(),
    prisma.adEvent.count({ where: { kind: "IMPRESSION" } }),
    prisma.adEvent.count({ where: { kind: "CLICK" } }),
    canDealers
      ? prisma.dealer.findMany({ include: { brand: { select: { name: true } }, city: { select: { name: true } } }, orderBy: { name: "asc" } })
      : none<never>(),
    canDealers ? prisma.lead.groupBy({ by: ["dealerId"], where: { dealerId: { not: null } }, _count: true }) : none<never>(),
    canCustomers
      ? prisma.launchAlert.findMany({
          include: { model: { select: { name: true, brand: { select: { name: true } } } }, user: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
          take: 200,
        })
      : none<never>(),
    can("vehicles.publish") || can("vehicles.edit")
      ? prisma.usedVehicleListing.findMany({
          orderBy: { createdAt: "desc" },
          take: 60,
        })
      : none<never>(),
  ]);

  // "Needs attention" counters on the overview (only for the queues this person can act on).
  const [newLeads, openSpecReports, openMessages, pendingDeletions, pendingUsed] = await Promise.all([
    canLeads ? prisma.lead.count({ where: { status: "NEW" } }) : Promise.resolve(0),
    can("vehicles.edit") ? prisma.specReport.count({ where: { status: "OPEN" } }) : Promise.resolve(0),
    canCustomers || canDealers || canAds ? prisma.contactMessage.count({ where: { status: { not: "CLOSED" } } }) : Promise.resolve(0),
    can("customer.privacy.manage") ? prisma.privacyRequest.count({ where: { kind: "DELETE", status: "PENDING" } }) : Promise.resolve(0),
    can("vehicles.publish") ? prisma.usedVehicleListing.count({ where: { status: "DRAFT" } }) : Promise.resolve(0),
  ]);
  const attention = [
    { label: "New leads", count: newLeads, tab: "moderation", show: canLeads },
    { label: "Reviews to approve", count: pendingReviews.length, tab: "moderation", show: canContent },
    { label: "Open spec reports", count: openSpecReports, tab: "moderation", show: can("vehicles.edit") },
    { label: "Used vehicle drafts", count: pendingUsed, tab: "moderation", show: can("vehicles.publish") },
    { label: "Open messages", count: openMessages, tab: "inbox", show: canCustomers || canDealers || canAds },
    { label: "Pending account deletions", count: pendingDeletions, tab: "moderation", show: can("customer.privacy.manage") },
    { label: "Drafts not on the site", count: draftCount, tab: "cars", show: can("vehicles.publish") },
    { label: "Models without prices", count: missingSpecsCount, tab: "cars", show: canVehicles },
  ].filter((a) => a.show);

  const adCount = (adId: string, kind: "IMPRESSION" | "CLICK") =>
    adEventCounts.find((e) => e.adId === adId && e.kind === kind)?._count ?? 0;
  const leadsByDealer = new Map(dealerLeadCounts.map((d) => [d.dealerId, d._count]));
  const maskEmail = (e: string) => e.replace(/(^.).*(@.*$)/, "$1***$2");

  return (
    <AdminDashboardClient
      user={{ name: session.name, role: session.role }}
      permissions={permissions}
      attention={attention.map(({ label, count, tab }) => ({ label, count, tab }))}
      canManageUsers={can("users.manage")}
      kpis={{
        brandsCount: brands.length,
        modelsCount,
        variantsCount,
        publishedCount,
        draftCount,
        upcomingCount,
        missingSpecsCount,
        missingImagesCount,
        deletedSampleCount,
        articlesCount,
        liveAdsCount: canAds ? ads.filter((a) => a.status === "ACTIVE").length : 0,
        leadsCount,
        impressions,
        clicks,
      }}
      models={models.map((m) => ({
        id: m.id,
        name: m.name,
        brandName: m.brand.name,
        type: m.type,
        bodyType: m.bodyType,
        segment: m.segment,
        status: m.status,
        summary: m.summary,
        exShowroomPrice: m.variants[0]?.exShowroomPrice ?? 0,
        variantCount: m._count.variants,
        imageCount: m._count.media,
        isSample: m.isSample,
      }))}
      articles={articles.map((a) => ({
        id: a.id,
        kind: a.kind,
        title: a.title,
        summary: a.summary,
        bodyMDX: a.bodyMDX,
        status: a.status,
        coverUrl: a.coverUrl,
        publishAt: a.publishAt.toISOString(),
      }))}
      brands={brands.map((b) => ({ id: b.id, name: b.name, types: b.types, logo: b.logo }))}
      cities={cities.map((c) => ({ id: c.id, name: c.name, slug: c.slug }))}
      ads={ads.map((a) => {
        const t = (a.targeting ?? {}) as { type?: string; citySlugs?: string[] };
        return {
          id: a.id,
          advertiser: a.advertiser,
          title: a.title,
          text: a.text,
          cta: a.cta,
          link: a.link,
          imageDesktop: a.imageDesktop,
          placement: a.placement,
          status: a.status,
          targetType: t.type ?? "ALL",
          targetCity: t.citySlugs?.[0] ?? "all",
          startAt: a.startAt.toISOString(),
          endAt: a.endAt.toISOString(),
          impressions: adCount(a.id, "IMPRESSION"),
          clicks: adCount(a.id, "CLICK"),
        };
      })}
      leads={leads.map((l) => ({
        id: l.id,
        kind: l.kind,
        name: l.name,
        // Phone numbers are personal data: full number only with the "Reveal Customer PII" permission.
        phone: canPii ? l.phone : maskPhone(l.phone),
        modelName: `${l.model.brand.name} ${l.model.name}`,
        cityName: l.city.name,
        dealerName: l.dealer?.name ?? null,
        otpVerified: l.otpVerified,
        status: l.status,
        createdAt: l.createdAt.toISOString(),
      }))}
      pendingReviews={pendingReviews.map((r) => ({
        id: r.id,
        title: r.title,
        body: r.body,
        modelName: `${r.model.brand.name} ${r.model.name}`,
        userName: r.user.name,
      }))}
      specReports={specReports.map((s) => ({
        id: s.id,
        field: s.field,
        message: s.message,
        modelName: `${s.model.brand.name} ${s.model.name}`,
        status: s.status,
      }))}
      auditLogs={auditLogs.map((a) => ({
        id: a.id,
        action: a.action,
        entity: a.entity,
        entityId: a.entityId,
        userName: a.user.name,
        ts: a.ts.toISOString(),
      }))}
      dealers={dealers.map((d) => ({
        id: d.id,
        brandId: d.brandId,
        cityId: d.cityId,
        brandName: d.brand.name,
        cityName: d.city.name,
        name: d.name,
        address: d.address,
        phone: d.phone,
        email: d.email,
        hours: d.hours,
        lat: d.lat,
        lng: d.lng,
        leads: leadsByDealer.get(d.id) ?? 0,
      }))}
      launchAlerts={launchAlerts.map((a) => {
        const contact = a.email ?? a.phone ?? "—";
        return {
          id: a.id,
          modelName: `${a.model.brand.name} ${a.model.name}`,
          contact: canPii ? contact : a.email ? maskEmail(a.email) : a.phone ? maskPhone(a.phone) : "—",
          customer: a.user?.name ?? null,
          channel: a.channel,
          createdAt: a.createdAt.toISOString(),
        };
      })}
      usedListings={usedListings.map((u) => ({
        id: u.id,
        type: u.type,
        brandName: u.brandName,
        modelName: u.modelName,
        bodyType: u.bodyType,
        year: u.year,
        price: u.price,
        kmDriven: u.kmDriven,
        fuel: u.fuel,
        city: u.city,
        state: u.state,
        sellerName: u.sellerName,
        sellerPhone: canPii ? u.sellerPhone : maskPhone(u.sellerPhone),
        status: u.status,
        createdAt: u.createdAt.toISOString(),
      }))}
    />
  );
}
