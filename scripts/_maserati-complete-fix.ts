/**
 * Apply verified Maserati data fixes to the DEV database only:
 * 1. Rename 4 GranCabrio English/typo colour names to proper Italian names (preserving linked Media).
 * 2. Fill 40/42 verified OEM factory paint codes across GT2 Stradale, GranCabrio, GranTurismo, Grecale.
 *    (GranCabrio "White" and "Yellow" left uncoded until their photos are visually confirmed.)
 * 3. Fill 6 missing ICE mileage figures (GranCabrio, GranTurismo, 4 Grecale variants) from official WLTP combined L/100 km -> km/l.
 * 4. Save a JSON backup before updating.
 */
import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";

const p = new PrismaClient();

const GRANCABRIO_RENAMES: Record<string, string> = {
  "Gray Garnito": "Grigio Granito",
  "Gray Lava": "Grigio Lava",
  "Gray Pitera": "Grigio Pietra",
  "Rad Italian": "Rosso Italiano",
};

const OEM_CODES: Record<string, Record<string, string>> = {
  "gt2-stradale": {
    "Bianco Audace": "753A",
    "Blu Infinito": "543B",
    "Devil Orange": "583B",
    "Giallo Genio": "553B",
    "Grigio Incognito": "785A",
    "Grigio Lamiera Matte Fuoriserie": "180C",
    "Grigio Mistero": "548C",
    "Nero Essenza": "601",
    "Night Interaction": "080B",
    "Rosso Vincente": "567B",
  },
  grancabrio: {
    "Bianco Eldorado": "229025",
    "Blu Nettuno": "226916",
    "Blu Sofisticato": "266890",
    "Bordeaux Pontevecchio": "266137",
    "Grigio Granito": "266663",
    "Grigio Lava": "035B",
    "Grigio Pietra": "1001/C",
    "Grigio Alfieri": "226687",
    "Grigio Touring": "226689",
    Nero: "820/A",
    "Nero Carbonio": "290501",
    "Rosso Italiano": "15082",
    "Rosso Trionfale": "266144",
  },
  granturismo: {
    Bianco: "268/A",
    "Giallo Corse": "702/C",
    "Grigio Cangiante Fuoriserie": "911/C",
    "Grigio Maratea Matte": "690/B",
    "Nero Assoluto": "815/B",
    "Rosso Granturismo Fuoriserie": "109/C",
  },
  grecale: {
    Bianco: "268/A",
    "Bianco Astro": "252B",
    "Blu Intenso": "486B",
    "Blu Pastello Fuoriserie": "Q2G8",
    "Devil Orange": "583B",
    "Grigio Lava": "035B",
    "Grigio Lava Opaco": "272/C",
    "Nero Tempesta": "408C",
    "Night Interaction": "080B",
    "Rame Folgore": "121B",
    "Verde Royale": "922B",
  },
};

// Official WLTP combined L/100 km converted to km/l (100 / L_per_100km)
const MILEAGE_UPDATES: Record<string, Record<string, { kmpl: number; note: string }>> = {
  grancabrio: {
    Modena: { kmpl: 9.6, note: "WLTP combined 10.2-10.6 L/100km (midpoint 10.4)" },
  },
  granturismo: {
    Modena: { kmpl: 9.8, note: "WLTP combined 10.2 L/100km" },
  },
  grecale: {
    Grecale: { kmpl: 11.2, note: "WLTP combined 8.7-9.2 L/100km (midpoint 8.95)" },
    "Grecale Modena": { kmpl: 11.0, note: "WLTP combined 8.8-9.3 L/100km (midpoint 9.05)" },
    "Grecale Modena V6": { kmpl: 9.2, note: "WLTP combined 10.6-11.1 L/100km (midpoint 10.85)" },
    "Grecale Trofeo V6": { kmpl: 8.9, note: "WLTP combined 11.2 L/100km" },
  },
};

async function main() {
  const host = (process.env.DATABASE_URL || "").split("@")[1]?.split(".")[0] ?? "";
  if (!process.env.DEV_DATABASE_ENDPOINT || !host.startsWith(process.env.DEV_DATABASE_ENDPOINT)) {
    throw new Error(`Refusing non-dev DB: ${host}`);
  }

  const ms = await p.model.findMany({
    where: { brand: { slug: "maserati" }, deletedAt: null },
    include: { colours: true, variants: true },
  });

  // Save backup first
  const backupPath = path.join(process.cwd(), "backups", "2026-12-19_maserati-backup.json");
  fs.mkdirSync(path.dirname(backupPath), { recursive: true });
  fs.writeFileSync(backupPath, JSON.stringify(ms, null, 2));
  console.log(`Backup saved -> ${backupPath} (${ms.length} models)`);

  let renamedColours = 0;
  let updatedCodes = 0;
  let updatedMileages = 0;

  for (const m of ms) {
    const codeMap = OEM_CODES[m.slug] ?? {};
    const mileageMap = MILEAGE_UPDATES[m.slug] ?? {};

    for (const c of m.colours) {
      let targetName = c.name;
      if (m.slug === "grancabrio" && GRANCABRIO_RENAMES[c.name]) {
        targetName = GRANCABRIO_RENAMES[c.name];
      }
      const targetCode = codeMap[targetName] ?? null;

      const data: { name?: string; oemCode?: string } = {};
      if (targetName !== c.name) data.name = targetName;
      if (targetCode && c.oemCode !== targetCode) data.oemCode = targetCode;

      if (Object.keys(data).length > 0) {
        await p.colour.update({ where: { id: c.id }, data });
        if (data.name) {
          renamedColours++;
          console.log(`[${m.slug}] rename "${c.name}" -> "${data.name}" (photo preserved)`);
        }
        if (data.oemCode) {
          updatedCodes++;
          console.log(`[${m.slug}] colour "${targetName}" oemCode -> ${data.oemCode}`);
        }
      } else if (!targetCode) {
        console.log(`[${m.slug}] colour "${c.name}" left oemCode=null (needs photo verification)`);
      }
    }

    for (const v of m.variants) {
      const mInfo = mileageMap[v.name];
      if (!mInfo) continue;
      const sp = { ...((v.specs as Record<string, unknown>) ?? {}) };
      if (sp.mileageArai == null) {
        sp.mileageArai = mInfo.kmpl;
        await p.variant.update({ where: { id: v.id }, data: { specs: sp } });
        updatedMileages++;
        console.log(`[${m.slug}] variant "${v.name}" mileageArai -> ${mInfo.kmpl} (${mInfo.note})`);
      }
    }
  }

  console.log(`\nDONE: ${renamedColours} renamed, ${updatedCodes} OEM codes set, ${updatedMileages} mileage values added.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => p.$disconnect());
