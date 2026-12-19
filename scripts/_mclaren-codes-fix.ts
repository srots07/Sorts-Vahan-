/**
 * Apply verified McLaren factory paint codes (20 colours across 750S, Artura, GTS)
 * and GTS official WLTP combined fuel economy (11.9 L/100km -> 8.4 km/l).
 * DEV DATABASE ONLY.
 */
import { PrismaClient } from "@prisma/client";

const p = new PrismaClient();

const CODES: Record<string, string> = {
  "Le Mans Grey": "895123",
  "McLaren Orange": "3211",
  "Onyx Black": "7205",
  "Silica White": "1257",
  "Smoked White": "14541",
  "Aurora Blue": "64515",
  "Ice Silver": "0311",
  "Amaranth Red": "44573",
  "Mantis Green": "5844",
  "Tanzanite Blue": "646144",
  "Tokyo Cyan": "645163",
  "Volcano Yellow": "2414",
  "Ceramic Grey": "1433",
  "Lantana Purple": "49628",
  "Flux Green": "545138",
  "Ember Orange": "34555",
};

async function main() {
  const host = (process.env.DATABASE_URL || "").split("@")[1]?.split(".")[0] ?? "";
  if (!host.startsWith(process.env.DEV_DATABASE_ENDPOINT!)) {
    throw new Error(`Refusing non-dev DB: ${host}`);
  }
  const ms = await p.model.findMany({
    where: { brand: { slug: "mclaren" }, deletedAt: null },
    include: { colours: true, variants: true },
  });

  let updatedColours = 0;
  for (const m of ms) {
    for (const c of m.colours) {
      const code = CODES[c.name];
      if (!code) {
        console.log(`NO CODE MAP: ${m.slug} / ${c.name}`);
        continue;
      }
      if (c.oemCode !== code) {
        await p.colour.update({ where: { id: c.id }, data: { oemCode: code } });
        updatedColours++;
        console.log(`[${m.slug}] colour "${c.name}" oemCode -> ${code}`);
      }
    }
    if (m.slug === "gts") {
      for (const v of m.variants) {
        const sp = { ...((v.specs as Record<string, unknown>) ?? {}) };
        if (sp.mileageArai == null) {
          sp.mileageArai = 8.4;
          await p.variant.update({ where: { id: v.id }, data: { specs: sp } });
          console.log(`[gts] variant "${v.name}" mileageArai -> 8.4 (WLTP 11.9 L/100km)`);
        }
      }
    }
  }
  console.log(`\nDONE: ${updatedColours} McLaren colour OEM codes updated.`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => p.$disconnect());
