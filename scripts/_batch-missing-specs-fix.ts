/**
 * Surgical verified spec & placeholder fix across priority remaining brands on DEV DB only.
 * Preserves existing valid values (fill-empty-only) and saves a JSON backup first.
 */
import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";

const p = new PrismaClient();

type VarPatch = { newName?: string; specs: Record<string, unknown> };
type ModelPatch = { variants?: Record<string, VarPatch>; allVariants?: Record<string, unknown> };

const PATCHES: Record<string, ModelPatch> = {
  "aston-martin/db12": { variants: { "DB12 S Volante": { specs: { heightMm: 1295 } } } },
  "aston-martin/vantage": { variants: { "Vantage S Roadster": { specs: { heightMm: 1275 } } } },
  "audi/sq8": { variants: { "V8 TFSI": { specs: { mileageArai: 8.0 } } } },
  "citroen/aircross": { allVariants: { mileageArai: 17.5, heightMm: 1669 } },
  "citroen/basalt": { allVariants: { mileageArai: 18.0 } },
  "citroen/c3": { variants: { Standard: { newName: "Live 1.2L Petrol MT", specs: { mileageArai: 19.3, widthMm: 1733, heightMm: 1604 } } } },
  "citroen/ec3": { allVariants: { widthMm: 1733, heightMm: 1604 } },
  "ferrari/12cilindri-spider": { variants: { "6.5L V12 Spider": { specs: { mileageArai: 6.3 } } } },
  "ferrari/296-gts": { variants: { "3.0L V6 Hybrid DCT": { specs: { mileageArai: 11.8 } } } },
  "isuzu/d-max": {
    variants: {
      Base: { newName: "Regular Cab 2.5D", specs: { mileageArai: 16.5 } },
      Top: { newName: "Regular Cab Flat Deck High Ride", specs: { mileageArai: 16.5 } },
    },
  },
  "isuzu/s-cab": {
    variants: {
      Base: { newName: "S-CAB Standard 2.5D", specs: { mileageArai: 16.56 } },
      Top: { newName: "S-CAB Hi-Ride 2.5D", specs: { mileageArai: 16.56 } },
    },
  },
  "isuzu/s-cab-z": { variants: { Standard: { newName: "S-CAB Z 2.5D", specs: { mileageArai: 15.0 } } } },
  "jaguar/xf": {
    variants: {
      "2.2 Executive Diesel": { specs: { mileageArai: 16.36 } },
      "2.2 Luxury Diesel": { specs: { mileageArai: 16.36 } },
      "3.0 S Premium Luxury Diesel": { specs: { mileageArai: 14.74, powerBhp: 275, torqueNm: 600 } },
      "R Supercharged 5.0 V8 Petrol": { specs: { mileageArai: 8.6, powerBhp: 503, torqueNm: 625 } },
    },
  },
  "jeep/grand-cherokee": { variants: { "Limited (O)": { specs: { mileageArai: 10.2 } } } },
  "kia/seltos": { allVariants: { widthMm: 1800, heightMm: 1645 } },
  "land-rover/discovery-sport": { variants: { "Dynamic SE P250": { specs: { mileageArai: 11.1 } } } },
  "land-rover/range-rover": {
    variants: {
      "HSE LWB 5-seat D350": { specs: { mileageArai: 13.0 } },
      "Autobiography P400": { specs: { mileageArai: 10.5 } },
      "SV Ultra": { specs: { mileageArai: 8.5, powerBhp: 607, torqueNm: 750 } },
      "SV P615": { specs: { mileageArai: 8.5 } },
      "SV Sawai Collection": { specs: { mileageArai: 8.5 } },
    },
  },
  "land-rover/range-rover-sport": {
    variants: {
      "Autobiography P400": { specs: { mileageArai: 10.5 } },
      "SV P635": { specs: { mileageArai: 8.4 } },
      "SV Black P635": { specs: { mileageArai: 8.4 } },
      "SV Carbon P635": { specs: { mileageArai: 8.4 } },
    },
  },
  "lotus/emira": { variants: { "Emira Turbo": { specs: { mileageArai: 10.4 } } } },
  "mahindra/scorpio-n": { allVariants: { widthMm: 1917, heightMm: 1857 } },
  "mahindra/thar": {
    variants: {
      "AXT 1.5D RWD MT": { specs: { mileageArai: 15.2 } },
      "ZXT 2.2D 4WD AT": { specs: { mileageArai: 13.0 } },
    },
  },
  "mahindra/xuv-3xo": { allVariants: { widthMm: 1821, heightMm: 1647 } },
  "tata/curvv": {
    variants: {
      "Smart 1.2L Revotron": { specs: { mileageArai: 17.44 } },
      "Accomplished Plus A": { specs: { mileageArai: 17.18 } },
    },
  },
  "tata/harrier": {
    variants: {
      Smart: { specs: { mileageArai: 16.8 } },
      "Fearless X": { specs: { mileageArai: 16.8 } },
    },
  },
  "tata/nexon": { allVariants: { widthMm: 1804, heightMm: 1620 } },
  "tata/nexon-ev": { allVariants: { widthMm: 1804, heightMm: 1620 } },
  "tata/punch": { allVariants: { widthMm: 1742, heightMm: 1615 } },
  "tata/safari": {
    variants: {
      Smart: { specs: { mileageArai: 16.3 } },
      "Adventure X+": { specs: { mileageArai: 14.1 } },
    },
  },
  "tata/sierra": {
    variants: {
      "Smart+": { specs: { mileageArai: 16.9 } },
      "Accomplished+": { specs: { mileageArai: 15.3 } },
    },
  },
  "tata/sierra-ev": {
    variants: {
      "Sierra EV 63 kWh": { specs: { powerBhp: 235, torqueNm: 315 } },
      "Sierra EV 75 kWh": { specs: { powerBhp: 209, torqueNm: 315 } },
    },
  },
  "volvo/ec40": {
    variants: {
      Standard: {
        newName: "Twin Motor Ultra",
        specs: { batteryKwh: 82, rangeKm: 530, powerBhp: 402, torqueNm: 660, seating: 5, lengthMm: 4440, widthMm: 1873, heightMm: 1591 },
      },
    },
  },
  "volvo/ex30": {
    variants: {
      Standard: {
        newName: "Single Motor Extended Range Ultra",
        specs: { batteryKwh: 69, rangeKm: 480, powerBhp: 272, torqueNm: 343, seating: 5, lengthMm: 4233, widthMm: 1838, heightMm: 1550 },
      },
    },
  },
  "volvo/ex90": {
    variants: {
      Standard: {
        newName: "Twin Motor Ultra",
        specs: { batteryKwh: 106, rangeKm: 625, powerBhp: 449, torqueNm: 670, seating: 6, lengthMm: 5037, widthMm: 1964, heightMm: 1744 },
      },
    },
  },
  "volvo/xc60": {
    variants: {
      Standard: {
        newName: "B5 Ultra",
        specs: { engineCc: 1969, powerBhp: 250, torqueNm: 350, mileageArai: 12.4, seating: 5, lengthMm: 4708, widthMm: 1902, heightMm: 1655 },
      },
    },
  },
  "volvo/xc90": {
    variants: {
      Standard: {
        newName: "B5 Ultra",
        specs: { engineCc: 1969, powerBhp: 247, torqueNm: 360, mileageArai: 12.35, seating: 7, lengthMm: 4953, widthMm: 2140, heightMm: 1771 },
      },
    },
  },
};

const NOTE = "Verified missing specs/WLTP/ARAI/placeholder trims 2026-12-19";

async function main() {
  const host = (process.env.DATABASE_URL || "").split("@")[1]?.split(".")[0] ?? "";
  if (!process.env.DEV_DATABASE_ENDPOINT || !host.startsWith(process.env.DEV_DATABASE_ENDPOINT)) {
    throw new Error(`Refusing non-dev DB: ${host}`);
  }

  const brandSlugs = Array.from(new Set(Object.keys(PATCHES).map((k) => k.split("/")[0])));
  const ms = await p.model.findMany({
    where: { brand: { slug: { in: brandSlugs } }, deletedAt: null },
    include: { brand: { select: { slug: true } }, variants: { where: { status: "PUBLISHED" } } },
  });

  const targets = ms.filter((m) => PATCHES[`${m.brand.slug}/${m.slug}`]);
  const backupPath = path.join(process.cwd(), "backups", "2026-12-19_batch-specs-backup.json");
  fs.mkdirSync(path.dirname(backupPath), { recursive: true });
  fs.writeFileSync(backupPath, JSON.stringify(targets, null, 2));
  console.log(`Backup saved -> ${backupPath} (${targets.length} models)`);

  let updatedVars = 0;
  let renamedVars = 0;
  const now = new Date();

  for (const m of targets) {
    const key = `${m.brand.slug}/${m.slug}`;
    const mp = PATCHES[key];
    for (const v of m.variants) {
      const vp = mp.variants?.[v.name];
      const existing = (v.specs as Record<string, unknown>) ?? {};
      const next = { ...existing };
      let changed = false;

      const toApply = { ...(mp.allVariants ?? {}), ...(vp?.specs ?? {}) };
      for (const [k, val] of Object.entries(toApply)) {
        if (existing[k] == null) {
          next[k] = val;
          changed = true;
        }
      }

      const data: { name?: string; specs?: Record<string, unknown>; lastVerifiedAt: Date } = { lastVerifiedAt: now };
      if (vp?.newName && vp.newName !== v.name) {
        data.name = vp.newName;
        renamedVars++;
      }
      if (changed) data.specs = next;

      if (data.name || changed) {
        await p.variant.update({ where: { id: v.id }, data });
        updatedVars++;
        console.log(`[${key}] "${v.name}"${data.name ? ` -> "${data.name}"` : ""} ${changed ? "(specs filled)" : ""}`);
      }
    }

    const ds = m.dataSource ?? "";
    if (!ds.includes(NOTE)) {
      await p.model.update({
        where: { id: m.id },
        data: { dataSource: ds ? `${ds} | ${NOTE}` : NOTE, lastVerifiedAt: now },
      });
    }
  }

  console.log(`\nDONE: ${updatedVars} variants updated, ${renamedVars} renamed across ${targets.length} models.`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => p.$disconnect());
