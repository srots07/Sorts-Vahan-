import { redirect } from "next/navigation";
import { getSession, isAdminRole } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export default async function AdminPage() {
  const session = await getSession();
  if (!session || !isAdminRole(session.role)) {
    redirect("/login?next=/admin");
  }
  if (!session.twoFaVerified) {
    redirect("/admin/setup-2fa");
  }

  const [
    modelsCount,
    upcomingCount,
    draftCount,
    publishedCount,
    deletedSampleCount,
    articlesCount,
    models,
    articles,
    ads,
    brands,
    variants,
    cities,
    leads,
    pendingReviews,
    specReports,
    auditLogs,
    impressions,
    clicks,
  ] = await Promise.all([
    prisma.model.count({ where: { deletedAt: null } }),
    prisma.model.count({ where: { status: "UPCOMING", deletedAt: null } }),
    prisma.model.count({ where: { status: "DRAFT", deletedAt: null } }),
    prisma.model.count({ where: { status: "LAUNCHED", deletedAt: null } }),
    prisma.model.count({ where: { isSample: true, deletedAt: { not: null } } }),
    prisma.article.count(),
    prisma.model.findMany({
      where: { deletedAt: null },
      include: {
        brand: true,
        variants: { orderBy: { exShowroomPrice: "asc" } },
        media: { select: { id: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.article.findMany({
      orderBy: { publishAt: "desc" },
      take: 40,
    }),
    prisma.ad.findMany({
      include: { events: { select: { kind: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.brand.findMany({ orderBy: { name: "asc" } }),
    prisma.variant.findMany({
      include: { model: { include: { brand: true } } },
      take: 100,
    }),
    prisma.city.findMany({ orderBy: { name: "asc" } }),
    prisma.lead.findMany({
      include: { model: { include: { brand: true } }, city: true },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    prisma.review.findMany({
      where: { status: "PENDING" },
      include: { model: { include: { brand: true } }, user: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.specReport.findMany({
      include: { model: { include: { brand: true } } },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.auditLog.findMany({
      include: { user: { select: { name: true } } },
      orderBy: { ts: "desc" },
      take: 30,
    }),
    prisma.adEvent.count({ where: { kind: "IMPRESSION" } }),
    prisma.adEvent.count({ where: { kind: "CLICK" } }),
  ]);

  const missingImagesCount = models.filter((m) => m.media.length === 0).length;
  const missingSpecsCount = models.filter((m) => m.variants.length === 0).length;

  const canManageUsers = await hasPermission(session, "users.manage");

  return (
    <AdminDashboardClient
      user={{ name: session.name, role: session.role }}
      canManageUsers={canManageUsers}
      kpis={{
        brandsCount: brands.length,
        modelsCount,
        variantsCount: variants.length,
        publishedCount,
        draftCount,
        upcomingCount,
        missingSpecsCount,
        missingImagesCount,
        deletedSampleCount,
        articlesCount,
        liveAdsCount: ads.filter((a) => a.status === "ACTIVE").length,
        leadsCount: leads.length,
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
        variantCount: m.variants.length,
        imageCount: m.media.length,
        isSample: m.isSample,
      }))}
      articles={articles.map((a) => ({
        id: a.id,
        kind: a.kind,
        title: a.title,
        summary: a.summary,
        bodyMDX: a.bodyMDX,
        status: a.status,
      }))}
      brands={brands.map((b) => ({ id: b.id, name: b.name, type: b.type }))}
      variants={variants.map((v) => ({
        id: v.id,
        label: `${v.model.brand.name} ${v.model.name} - ${v.name}`,
        exShowroomPrice: v.exShowroomPrice,
      }))}
      cities={cities}
      ads={ads.map((a) => ({
        id: a.id,
        advertiser: a.advertiser,
        title: a.title,
        text: a.text,
        placement: a.placement,
        status: a.status,
        impressions: a.events.filter((e) => e.kind === "IMPRESSION").length,
        clicks: a.events.filter((e) => e.kind === "CLICK").length,
      }))}
      leads={leads.map((l) => ({
        id: l.id,
        kind: l.kind,
        name: l.name,
        phone: l.phone,
        modelName: `${l.model.brand.name} ${l.model.name}`,
        cityName: l.city.name,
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
    />
  );
}
