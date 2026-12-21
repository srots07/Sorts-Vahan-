/**
 * Rebuilds the stored price sentences (see src/lib/price-text.ts) for every live model of one type.
 *
 *   npx tsx --env-file=.env --tsconfig tsconfig.json scripts/refresh-price-text.ts [BIKE|CAR|TRUCK|AUTO]
 */
import { PrismaClient, type VehicleType } from "@prisma/client";
import { refreshPriceText } from "../src/lib/price-text";
// @ts-expect-error plain .mjs helper without types
import { findProtectedTarget } from "./db/targets.mjs";

async function main() {
  const type = (process.argv[2] ?? "BIKE") as VehicleType;
  const blocked = findProtectedTarget(["DIRECT_URL", "DATABASE_URL"]);
  if (blocked) throw new Error(`Refusing: ${blocked}`);
  const prisma = new PrismaClient();
  try {
    const queue = await prisma.model.findMany({ where: { type, deletedAt: null, status: "LAUNCHED" }, select: { id: true } });
    const total = queue.length;
    await Promise.all(
      Array.from({ length: 6 }, async () => {
        for (let next = queue.shift(); next; next = queue.shift()) await refreshPriceText(prisma, next.id);
      }),
    );
    console.log(`${type}: checked ${total} models.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
