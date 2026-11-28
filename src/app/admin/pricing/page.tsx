import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSession, isAdminRole } from "@/lib/auth";
import { PRICING_EDITORS, PRICING_VERIFIERS } from "@/modules/pricing/server/admin";
import { AdminPricingClient, type CoverageCell } from "@/components/admin/AdminPricingClient";

export const metadata = { title: "Pricing rules" };

export default async function AdminPricingPage() {
  const session = await getSession();
  if (!session || !isAdminRole(session.role)) redirect("/login?next=/admin/pricing");
  if (!PRICING_EDITORS.includes(session.role)) redirect("/admin");

  const now = new Date();
  const [rules, states, odRules, rtos, districts, variants, confirmed] = await Promise.all([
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
  ]);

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
          <h1 className="font-display font-extrabold text-3xl">Pricing rules</h1>
          <p className="text-sm text-muted">Location-based on-road pricing: rules, RTOs, ex-showroom prices and dealer quotes. Every change is audited.</p>
        </div>
      </div>
      <AdminPricingClient
        me={{ id: session.userId, canVerify: PRICING_VERIFIERS.includes(session.role) }}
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
    </div>
  );
}
