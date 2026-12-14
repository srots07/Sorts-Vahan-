import { PrismaClient } from "@prisma/client";
import { ensureTrucksSeeded } from "../src/modules/catalog/trucks-seed";

const prisma = new PrismaClient();

async function main() {
  // Reset in-process seed latch by importing a fresh run via direct brand sync path.
  await ensureTrucksSeeded(prisma);
  const trucks = await prisma.brand.findMany({
    where: { types: { has: "TRUCK" }, isActive: true },
    select: { name: true, slug: true, logo: true },
    orderBy: { name: "asc" },
  });
  console.log("active truck brands:", trucks.length);
  for (const b of trucks) console.log("-", b.slug, "=>", b.logo);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
