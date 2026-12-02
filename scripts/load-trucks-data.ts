/**
 * Idempotent CLI loader for popular Indian Commercial Trucks (from TrucksDekho / cardekho.com).
 *
 *   npx tsx --env-file=.env scripts/load-trucks-data.ts
 */
import { PrismaClient } from "@prisma/client";
import { ensureTrucksSeeded } from "../src/modules/catalog/trucks-seed";

const prisma = new PrismaClient();

ensureTrucksSeeded(prisma)
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
