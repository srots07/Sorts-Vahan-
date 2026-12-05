import { PrismaClient } from "@prisma/client";
import { ensureCarBrandsSeeded } from "../src/modules/catalog/car-brands-seed";

const prisma = new PrismaClient();

async function main() {
  const before = await prisma.brand.count({
    where: { type: { in: ["CAR", "BOTH"] }, isActive: true },
  });
  console.log("active car brands before:", before);
  await ensureCarBrandsSeeded(prisma);
  const after = await prisma.brand.findMany({
    where: { type: { in: ["CAR", "BOTH"] }, isActive: true },
    select: { name: true, slug: true, logo: true },
    orderBy: { name: "asc" },
  });
  console.log("active car brands after:", after.length);
  for (const b of after) console.log("-", b.slug, "=>", b.logo);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
