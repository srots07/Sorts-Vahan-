import type { Prisma, PrismaClient } from "@prisma/client";

/**
 * Pricing rows for the catalogue seeds. They only add what is missing: nothing is updated or deleted.
 * A slot that already has any row (an admin's own rate, or a retired rule) is left alone, so a seed
 * can't bring back old values or create two rows that conflict.
 */

export async function addMissingTpRates(prisma: PrismaClient, rows: Prisma.InsuranceTpRateCreateManyInput[]): Promise<void> {
  const existing = await prisma.insuranceTpRate.findMany({ select: { vehicleType: true, unit: true } });
  const key = (r: { vehicleType: string; unit?: string }) => `${r.vehicleType}|${r.unit ?? "CC"}`;
  const taken = new Set(existing.map(key));
  const data = rows.filter((r) => !taken.has(key(r)));
  if (data.length) await prisma.insuranceTpRate.createMany({ data });
}

export async function addMissingOdRules(prisma: PrismaClient, rows: Prisma.InsuranceOdEstimateRuleCreateManyInput[]): Promise<void> {
  const existing = await prisma.insuranceOdEstimateRule.findMany({ select: { vehicleType: true, zone: true } });
  const key = (r: { vehicleType: string; zone?: string }) => `${r.vehicleType}|${r.zone ?? "ALL"}`;
  const taken = new Set(existing.map(key));
  const data = rows.filter((r) => !taken.has(key(r)));
  if (data.length) await prisma.insuranceOdEstimateRule.createMany({ data });
}

export async function addMissingPricingRules(prisma: PrismaClient, rows: Prisma.PricingRuleCreateManyInput[]): Promise<void> {
  const existing = await prisma.pricingRule.findMany({
    select: { vehicleType: true, component: true, stateCode: true, usage: true, fuels: true },
  });
  const key = (r: { vehicleType?: string | null; component: string; stateCode?: string | null; usage?: string; fuels?: unknown }) =>
    [r.vehicleType, r.component, r.stateCode ?? "", r.usage ?? "PRIVATE", [...((r.fuels as string[] | undefined) ?? [])].sort()].join("|");
  const taken = new Set(existing.map(key));
  const data = rows.filter((r) => !taken.has(key(r)));
  if (data.length) await prisma.pricingRule.createMany({ data });
}
