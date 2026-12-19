/**
 * Fill the last 7 missing Hyundai ARAI mileage values on the DEV database only:
 * - Exter (5 petrol AMT trims): 19.2 km/l (official Hyundai India ARAI)
 * - Grand i10 Nios (2 Dual CNG trims): 27.0 km/kg (official Hyundai India ARAI)
 */
import { PrismaClient } from "@prisma/client";

const p = new PrismaClient();

const EXTER_AMT_NAMES = new Set([
  "HX3 Petrol AMT",
  "HX4+ Petrol AMT",
  "HX6 Petrol AMT",
  "HX8 Petrol AMT",
  "HX10 Petrol AMT",
]);

const NIOS_CNG_NAMES = new Set([
  "1.2 Dual CNG Magna MT",
  "1.2 Dual CNG Sportz MT",
]);

async function main() {
  const host = (process.env.DATABASE_URL || "").split("@")[1]?.split(".")[0] ?? "";
  if (!process.env.DEV_DATABASE_ENDPOINT || !host.startsWith(process.env.DEV_DATABASE_ENDPOINT)) {
    throw new Error(`Refusing non-dev DB: ${host}`);
  }

  const ms = await p.model.findMany({
    where: { brand: { slug: "hyundai" }, slug: { in: ["exter", "grand-i10-nios"] }, deletedAt: null },
    include: { variants: { where: { status: "PUBLISHED" } } },
  });

  let updated = 0;
  for (const m of ms) {
    for (const v of m.variants) {
      const sp = { ...((v.specs as Record<string, unknown>) ?? {}) };
      if (m.slug === "exter" && EXTER_AMT_NAMES.has(v.name) && sp.mileageArai == null) {
        sp.mileageArai = 19.2;
        await p.variant.update({ where: { id: v.id }, data: { specs: sp } });
        updated++;
        console.log(`[exter] "${v.name}" mileageArai -> 19.2`);
      } else if (m.slug === "grand-i10-nios" && NIOS_CNG_NAMES.has(v.name) && sp.mileageArai == null) {
        sp.mileageArai = 27.0;
        await p.variant.update({ where: { id: v.id }, data: { specs: sp } });
        updated++;
        console.log(`[grand-i10-nios] "${v.name}" mileageArai -> 27.0`);
      }
    }
  }
  console.log(`\nDONE: ${updated} Hyundai variants updated.`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => p.$disconnect());
