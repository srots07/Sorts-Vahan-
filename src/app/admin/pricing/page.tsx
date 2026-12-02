import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSession, isAdminRole, isAllowedAdminEmail, isTwoFaValid, REQUIRE_ADMIN_2FA } from "@/lib/auth";
import { getUserPermissions } from "@/lib/rbac";
import { AdminPricingClient, type CoverageCell } from "@/components/admin/AdminPricingClient";
import { PricingExtrasManager } from "@/components/admin/PricingExtrasManager";

export const metadata = { title: "Pricing, insurance & offers" };
export const dynamic = "force-dynamic";

export default async function AdminPricingPage() {
  const session = await getSession();
  if (!session || !isAdminRole(session.role) || !isAllowedAdminEmail(session.email)) redirect("/login?next=/admin/pricing");
  if (REQUIRE_ADMIN_2FA && !isTwoFaValid(session)) redirect("/admin/setup-2fa");
  const permissions = new Set(await getUserPermissions(session.userId));
  const canRules = permissions.has("pricing.rule.view") || permissions.has("rto.view");
  const extras = {
    offers: permissions.has("pricing.rule.edit"),
    insurance: permissions.has("insurance.manage"),
    accessories: permissions.has("charges.manage"),
    cities: permissions.has("rto.edit"),
  };
  if (!canRules && !Object.values(extras).some(Boolean)) redirect("/admin");
  const canVerify = permissions.has("pricing.rule.approve");

  const now = new Date();
  const [rules, states, odRules, rtos, districts, variants, confirmed, models, offers, tpRates, allOdRules, accessories, popularCities] = await Promise.all([
    prisma.pricingRule.findMany({ orderBy: [{ updatedAt: "desc" }], take: 400 }),
    prisma.state.findMany({ orderBy: { name: "asc" } }),
    prisma.insuranceOdEstimateRule.findMany({ where: { effectiveFrom: { lte: now }, OR: [{ effectiveTo: null }, { effectiveTo: { gt: now } }] } }),
    prisma.rtoOffice.findMany({ orderBy: { code: "asc" }, include: { _count: { select: { pins: true } } } }),
    prisma.district.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, stateCode: true } }),
    prisma.variant.findMany({
      where: { model: { deletedAt: null } },
      orderBy: [{ model: { name: "asc" } }, { exShowroomPrice: "asc" }],
      select: { id: true, name: true, model: { select: { name: true, brand: { select: { name: true } } } } },
    }),
    prisma.onroadPriceSnapshot.findMany({ where: { status: "DEALER_CONFIRMED" }, orderBy: { calculatedAt: "desc" }, take: 20 }),
    extras.offers
      ? prisma.model.findMany({ where: { deletedAt: null }, orderBy: [{ brand: { name: "asc" } }, { name: "asc" }], select: { id: true, name: true, brand: { select: { name: true } } } })
      : Promise.resolve([]),
    extras.offers ? prisma.vehicleOffer.findMany({ orderBy: { validTo: "desc" }, take: 200 }) : Promise.resolve([]),
    extras.insurance ? prisma.insuranceTpRate.findMany({ orderBy: [{ vehicleType: "asc" }, { rangeFrom: "asc" }, { effectiveFrom: "desc" }] }) : Promise.resolve([]),
    extras.insurance ? prisma.insuranceOdEstimateRule.findMany({ orderBy: [{ vehicleType: "asc" }, { stateCode: "asc" }, { effectiveFrom: "desc" }] }) : Promise.resolve([]),
    extras.accessories ? prisma.accessory.findMany({ orderBy: { name: "asc" }, take: 500 }) : Promise.resolve([]),
    extras.cities ? prisma.city.findMany({ where: { isPopular: true }, orderBy: { name: "asc" }, select: { id: true, name: true, state: true } }) : Promise.resolve([]),
  ]);
  const variantLabel = new Map(variants.map((v) => [v.id, `${v.model.brand.name} ${v.model.name} — ${v.name}`]));
  const modelLabel = new Map(models.map((m) => [m.id, `${m.brand.name} ${m.name}`]));

  // Coverage: does each state have ACTIVE road tax, registration and an insurance rule today?
  const live = rules.filter((r) => r.status === "ACTIVE" && r.effectiveFrom <= now && (!r.effectiveTo || r.effectiveTo > now));
  const coverage: CoverageCell[] = [];
  for (const st of states) {
    for (const type of ["CAR", "BIKE"] as const) {
      const match = (c: string) => live.filter((r) => r.component === c && (r.stateCode === st.code || r.stateCode === null) && (r.vehicleType === null || r.vehicleType === type));
      const tax = match("ROAD_TAX");
      const reg = match("REGISTRATION");
      const ins = odRules.filter((o) => o.vehicleType === type && (o.stateCode === st.code || o.stateCode === null));
      const have = [tax.length > 0, reg.length > 0, ins.length > 0];
      coverage.push({
        stateCode: st.code,
        stateName: st.name,
        type,
        status: have.every(Boolean) ? "COMPLETE" : have.some(Boolean) ? "PARTIAL" : "NONE",
        sample: [...tax, ...reg].some((r) => r.isSample) || ins.some((o) => o.isSample),
        missing: [!have[0] && "Road tax", !have[1] && "Registration", !have[2] && "Insurance"].filter(Boolean) as string[],
      });
    }
  }

  return (
    <div className="container-sv py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/admin" className="text-xs text-muted hover:text-accent">← Admin</Link>
          <h1 className="font-display font-extrabold text-3xl">Pricing, insurance &amp; offers</h1>
          <p className="text-sm text-muted">Location-based on-road pricing: rules, RTOs, ex-showroom prices, dealer quotes, offers, insurance rates and accessories. Every change is audited.</p>
        </div>
      </div>
      <PricingExtrasManager
        allowed={extras}
        states={states.map((s) => ({ code: s.code, name: s.name }))}
        models={models.map((m) => ({ id: m.id, label: `${m.brand.name} ${m.name}` }))}
        variants={variants.map((v) => ({ id: v.id, label: variantLabel.get(v.id)! }))}
        offers={offers.map((o) => ({
          id: o.id,
          target: o.variantId ? variantLabel.get(o.variantId) ?? "Removed variant" : o.modelId ? modelLabel.get(o.modelId) ?? "Removed model" : "—",
          type: o.type,
          title: o.title,
          amount: o.amountPaise === null ? null : Number(o.amountPaise) / 100,
          pct: o.pct,
          states: o.stateCodes,
          validFrom: o.validFrom.toISOString(),
          validTo: o.validTo.toISOString(),
          active: o.active,
          stackable: o.stackable,
          source: o.source,
        }))}
        tpRates={tpRates.map((t) => ({
          id: t.id,
          vehicleType: t.vehicleType,
          unit: t.unit,
          rangeFrom: t.rangeFrom,
          rangeTo: t.rangeTo,
          termYears: t.termYears,
          premium: Number(t.premiumPaise) / 100,
          effectiveFrom: t.effectiveFrom.toISOString(),
          effectiveTo: t.effectiveTo?.toISOString() ?? null,
          source: t.source,
        }))}
        odRules={allOdRules.map((o) => ({
          id: o.id,
          vehicleType: o.vehicleType,
          stateCode: o.stateCode,
          zone: o.zone,
          ccFrom: o.ccFrom,
          ccTo: o.ccTo,
          kwFrom: o.kwFrom,
          kwTo: o.kwTo,
          fuels: o.fuels,
          ratePct: o.ratePct,
          depreciationPct: o.depreciationPct,
          gstPct: o.gstPct,
          includesTp: o.includesTp,
          effectiveFrom: o.effectiveFrom.toISOString(),
          effectiveTo: o.effectiveTo?.toISOString() ?? null,
          isSample: o.isSample,
          source: o.source,
        }))}
        accessories={accessories.map((a) => ({
          id: a.id,
          variant: variantLabel.get(a.variantId) ?? "Removed variant",
          name: a.name,
          price: Number(a.pricePaise) / 100,
          optional: a.optional,
        }))}
        popularCities={popularCities}
      />
      {canRules && (
      <AdminPricingClient
        me={{
          id: session.userId,
          canVerify,
          canViewRules: permissions.has("pricing.rule.view"),
          canEditRules: permissions.has("pricing.rule.edit"),
          canViewRto: permissions.has("rto.view") || permissions.has("rto.edit"),
          canEditRto: permissions.has("rto.edit"),
          canConfirm: permissions.has("vehicles.price.approve"),
        }}
        coverage={coverage}
        states={states}
        districts={districts}
        rules={rules.map((r) => ({
          id: r.id,
          component: r.component,
          stateCode: r.stateCode,
          vehicleType: r.vehicleType,
          fuels: r.fuels,
          usage: r.usage,
          conditions: r.conditions,
          calc: r.calc,
          label: r.label,
          effectiveFrom: r.effectiveFrom.toISOString(),
          effectiveTo: r.effectiveTo?.toISOString() ?? null,
          priority: r.priority,
          sourceTitle: r.sourceTitle,
          sourceUrl: r.sourceUrl,
          notificationNo: r.notificationNo,
          isSample: r.isSample,
          status: r.status,
          createdBy: r.createdBy,
          verifiedBy: r.verifiedBy,
          verifiedAt: r.verifiedAt?.toISOString() ?? null,
        }))}
        rtos={rtos.map((r) => ({ code: r.code, name: r.name, stateCode: r.stateCode, districtId: r.districtId, active: r.active, source: r.source, pins: r._count.pins }))}
        variants={variants.map((v) => ({ id: v.id, label: `${v.model.brand.name} ${v.model.name} — ${v.name}` }))}
        confirmed={confirmed.map((c) => ({ id: c.id, variantId: c.variantId, rtoCode: c.rtoCode, total: c.totalPaise === null ? null : Number(c.totalPaise) / 100, at: c.calculatedAt.toISOString() }))}
      />
      )}
    </div>
  );
}
