import type { Prisma } from "@prisma/client";

/**
 * Writes a versioned ex-showroom price for all-India (`stateCode: null, cityId: null`),
 * one state (`stateCode: "MH", cityId: null`), or one city (`stateCode: "MH", cityId`).
 * Ends the current in-force row for that `(variantId, stateCode, cityId)` and inserts a new row.
 */
export async function setExShowroomPrice(
  db: Prisma.TransactionClient,
  args: { variantId: string; stateCode: string | null; cityId?: string | null; rupees: number; source: string; updatedBy?: string | null },
): Promise<boolean> {
  const now = new Date();
  const cityId = args.cityId ?? null;
  const pricePaise = BigInt(Math.round(args.rupees)) * BigInt(100);
  const inForce = {
    variantId: args.variantId,
    stateCode: args.stateCode,
    cityId,
    effectiveFrom: { lte: now },
    OR: [{ effectiveTo: null }, { effectiveTo: { gt: now } }],
  };

  const current = await db.exShowroomPrice.findFirst({ where: inForce, orderBy: { effectiveFrom: "desc" } });
  if (current && current.pricePaise === pricePaise) return false;

  await db.exShowroomPrice.updateMany({ where: inForce, data: { effectiveTo: now } });
  await db.exShowroomPrice.create({
    data: {
      variantId: args.variantId,
      stateCode: args.stateCode,
      cityId,
      pricePaise,
      effectiveFrom: now,
      source: args.source,
      updatedBy: args.updatedBy ?? null,
    },
  });
  return true;
}

/**
 * The on-road engine reads ex-showroom prices from `ex_showroom_prices` (versioned), and only falls back to
 * `Variant.exShowroomPrice` when a variant has no row. Every admin price edit must therefore write here too,
 * or the site keeps showing the old price.
 */
export async function setAllIndiaExShowroom(
  db: Prisma.TransactionClient,
  args: { variantId: string; rupees: number; source: string; updatedBy?: string | null },
): Promise<boolean> {
  return setExShowroomPrice(db, { ...args, stateCode: null });
}
