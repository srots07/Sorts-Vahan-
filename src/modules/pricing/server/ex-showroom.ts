import type { Prisma } from "@prisma/client";

/**
 * The on-road engine reads ex-showroom prices from `ex_showroom_prices` (versioned), and only falls back to
 * `Variant.exShowroomPrice` when a variant has no row. Every admin price edit must therefore write here too,
 * or the site keeps showing the old price.
 *
 * Ends the current all-India price (effectiveTo = now) and starts a new one. State-specific prices and
 * future-dated rows are left alone. Returns false when the price is unchanged.
 */
export async function setAllIndiaExShowroom(
  db: Prisma.TransactionClient,
  args: { variantId: string; rupees: number; source: string; updatedBy?: string | null },
): Promise<boolean> {
  const now = new Date();
  const pricePaise = BigInt(Math.round(args.rupees)) * BigInt(100);
  const inForce = { variantId: args.variantId, stateCode: null, effectiveFrom: { lte: now }, OR: [{ effectiveTo: null }, { effectiveTo: { gt: now } }] };

  const current = await db.exShowroomPrice.findFirst({ where: inForce, orderBy: { effectiveFrom: "desc" } });
  if (current && current.pricePaise === pricePaise) return false;

  await db.exShowroomPrice.updateMany({ where: inForce, data: { effectiveTo: now } });
  await db.exShowroomPrice.create({
    data: {
      variantId: args.variantId,
      stateCode: null,
      pricePaise,
      effectiveFrom: now,
      source: args.source,
      updatedBy: args.updatedBy ?? null,
    },
  });
  return true;
}
