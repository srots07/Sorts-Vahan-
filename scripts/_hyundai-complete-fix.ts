/**
 * Apply verified Hyundai India data fixes to the DEV database only:
 * 1. Replace placeholder Base/Top/Standard names on 11 Hyundai models with real trim names (preserving IDs & prices).
 * 2. Fill missing variant-level specs: ARAI mileage (10 ICE models), torqueNm (Creta Electric, Ioniq 5), rangeKm (Ioniq 5), batteryKwh, powerBhp.
 * 3. Fix GST 2.0 rate (40% -> 18%) on 7 sub-4m <=1200cc petrol models (Aura, Exter, Grand i10 Nios, i20, i20 N Line, Venue, Venue N Line).
 * 4. Fill 4/4 Creta OEM paint codes (A2B, SAW, SAW/A2B, R8N).
 * 5. Set lastVerifiedAt on all variants across all 13 LAUNCHED Hyundai models and append verification note to dataSource (preserving existing).
 * 6. Save JSON backup first.
 */
import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";

const p = new PrismaClient();

type VariantPatch = {
  newName?: string;
  specs: Record<string, unknown>;
};

const PATCHES: Record<string, Record<string, VariantPatch>> = {
  alcazar: {
    Base: { newName: "Executive 1.5T Petrol MT", specs: { mileageArai: 17.5, gstRatePct: 40 } },
    Top: { newName: "Signature 1.5T Petrol DCT", specs: { mileageArai: 18.0, gstRatePct: 40 } },
  },
  aura: {
    Base: { newName: "E 1.2L Petrol MT", specs: { mileageArai: 17.0, gstRatePct: 18 } },
    Top: { newName: "SX Plus 1.2L Petrol AMT", specs: { mileageArai: 17.7, gstRatePct: 18 } },
  },
  "creta-electric": {
    Base: { newName: "Executive 42 kWh", specs: { torqueNm: 255, rangeKm: 420, batteryKwh: 42, powerBhp: 133, gstRatePct: 5 } },
    Top: { newName: "Excellence LR 51.4 kWh", specs: { torqueNm: 255, rangeKm: 510, batteryKwh: 51.4, powerBhp: 169, gstRatePct: 5 } },
  },
  "creta-n-line": {
    N8: { specs: { mileageArai: 18.0, gstRatePct: 40 } },
    "N10 DCT Dual Tone": { specs: { mileageArai: 18.2, gstRatePct: 40 } },
  },
  exter: {
    Base: { newName: "HX 2 1.2L Petrol MT", specs: { mileageArai: 19.4, gstRatePct: 18 } },
    Top: { newName: "HX 10 1.2L Petrol AMT", specs: { mileageArai: 19.2, gstRatePct: 18 } },
  },
  "grand-i10-nios": {
    Base: { newName: "Era 1.2L Petrol MT", specs: { mileageArai: 18.0, gstRatePct: 18 } },
    Top: { newName: "Asta 1.2L Petrol AMT", specs: { mileageArai: 16.0, gstRatePct: 18 } },
  },
  i20: {
    Base: { newName: "Era 1.2L Petrol MT", specs: { mileageArai: 20.0, gstRatePct: 18 } },
    Top: { newName: "Asta (O) 1.2L Petrol IVT", specs: { mileageArai: 19.6, gstRatePct: 18 } },
  },
  "i20-n-line": {
    Base: { newName: "N6 1.0T Petrol MT", specs: { mileageArai: 20.0, gstRatePct: 18 } },
  },
  "ioniq-5": {
    Standard: { newName: "Long Range RWD 84 kWh", specs: { torqueNm: 350, rangeKm: 690, batteryKwh: 84, powerBhp: 214, seating: 5, gstRatePct: 5 } },
  },
  venue: {
    Base: { newName: "HX 2 1.2L Petrol MT", specs: { mileageArai: 18.05, gstRatePct: 18 } },
    Top: { newName: "HX 10 1.0T Petrol DCT", specs: { mileageArai: 20.0, gstRatePct: 18 } },
  },
  "venue-n-line": {
    Base: { newName: "N6 1.0T Petrol MT", specs: { mileageArai: 18.0, gstRatePct: 18 } },
    Top: { newName: "N10 1.0T Petrol DCT Dual Tone", specs: { mileageArai: 20.0, gstRatePct: 18 } },
  },
  verna: {
    Base: { newName: "HX 2 1.5L Petrol MT", specs: { mileageArai: 18.6, gstRatePct: 40 } },
    Top: { newName: "HX 10 1.5T Petrol DCT", specs: { mileageArai: 20.6, gstRatePct: 40 } },
  },
};

const CRETA_OEM_CODES: Record<string, string> = {
  "Abyss Black Pearl": "A2B",
  "Atlas White": "SAW",
  "Atlas White with Abyss Black Roof": "SAW/A2B",
  "Robust Emerald Pearl": "R8N",
};

const NOTE = "Variants/ARAI mileage/EV specs/GST 2.0 verified 2026-12-19 (Hyundai India / CarDekho / ZigWheels / Autocar India)";

async function main() {
  const host = (process.env.DATABASE_URL || "").split("@")[1]?.split(".")[0] ?? "";
  if (!process.env.DEV_DATABASE_ENDPOINT || !host.startsWith(process.env.DEV_DATABASE_ENDPOINT)) {
    throw new Error(`Refusing non-dev DB: ${host}`);
  }

  const ms = await p.model.findMany({
    where: { brand: { slug: "hyundai" }, status: "LAUNCHED", deletedAt: null },
    include: { variants: true, colours: true },
  });

  const backupPath = path.join(process.cwd(), "backups", "2026-12-19_hyundai-backup.json");
  fs.mkdirSync(path.dirname(backupPath), { recursive: true });
  fs.writeFileSync(backupPath, JSON.stringify(ms, null, 2));
  console.log(`Backup saved -> ${backupPath} (${ms.length} models)`);

  const now = new Date();
  let updatedVariants = 0;
  let renamedVariants = 0;
  let gstFixed = 0;
  let codesSet = 0;

  for (const m of ms) {
    const modelPatch = PATCHES[m.slug] ?? {};

    for (const v of m.variants) {
      const vp = modelPatch[v.name];
      const existingSpecs = (v.specs as Record<string, unknown>) ?? {};
      const nextSpecs = { ...existingSpecs };
      let changed = false;

      if (vp) {
        for (const [k, val] of Object.entries(vp.specs)) {
          if (k === "gstRatePct") {
            if (existingSpecs.gstRatePct !== val) {
              nextSpecs[k] = val;
              gstFixed++;
              changed = true;
            }
          } else if (existingSpecs[k] == null) {
            nextSpecs[k] = val;
            changed = true;
          }
        }
      }

      const data: { name?: string; specs?: Record<string, unknown>; lastVerifiedAt: Date } = {
        lastVerifiedAt: now,
      };
      if (vp?.newName && vp.newName !== v.name) {
        data.name = vp.newName;
        renamedVariants++;
      }
      if (changed) {
        data.specs = nextSpecs;
      }

      await p.variant.update({ where: { id: v.id }, data });
      updatedVariants++;
      if (data.name || changed) {
        console.log(`[${m.slug}] "${v.name}"${data.name ? ` -> "${data.name}"` : ""} ${changed ? JSON.stringify(vp?.specs) : ""}`);
      }
    }

    if (m.slug === "creta") {
      for (const c of m.colours) {
        const code = CRETA_OEM_CODES[c.name];
        if (code && c.oemCode !== code) {
          await p.colour.update({ where: { id: c.id }, data: { oemCode: code } });
          codesSet++;
          console.log(`[creta] colour "${c.name}" oemCode -> ${code}`);
        }
      }
    }

    const ds = m.dataSource ?? "";
    if (!ds.includes(NOTE)) {
      const nextDs = ds ? `${ds} | ${NOTE}` : NOTE;
      await p.model.update({ where: { id: m.id }, data: { dataSource: nextDs, lastVerifiedAt: now } });
    }
  }

  console.log(`\nDONE: ${updatedVariants} variants verified, ${renamedVariants} renamed, ${gstFixed} GST 2.0 rates fixed, ${codesSet} Creta OEM codes set.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => p.$disconnect());
