/**
 * Apply verified Bentley data fixes to the DEV database only:
 * 1. Replace placeholder Base/Top/Standard names on all 5 Bentley models with real Bentley trim names (preserving IDs & prices).
 * 2. Fill official Bentley dimensions, kerb weight, boot space, fuel tank, WLTP mileage, and PHEV electric range.
 * 3. Upgrade Top trims on Continental GT, GTC, and Flying Spur to Speed Ultra Performance Hybrid (771 bhp / 1000 Nm).
 * 4. Fill 42/45 verified Bentley factory paint codes (Dark Teal & NīLa Blue left uncoded).
 * 5. Set lastVerifiedAt on all 5 models & 9 variants and append verification note to dataSource (preserving existing).
 * 6. Save JSON backup first.
 */
import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";

const p = new PrismaClient();

type VariantPatch = {
  newName: string;
  specs: Record<string, unknown>;
  overwritePower?: boolean;
};

const VARIANT_PATCHES: Record<string, Record<string, VariantPatch>> = {
  bentayga: {
    Base: {
      newName: "V8 4.0L",
      specs: { widthMm: 1998, wheelbaseMm: 2995, mileageArai: 7.8, zeroTo100s: 4.5, topSpeedKmph: 290, gstRatePct: 40 },
    },
    Top: {
      newName: "V8 Azure 4.0L",
      specs: { widthMm: 1998, wheelbaseMm: 2995, mileageArai: 7.8, zeroTo100s: 4.5, topSpeedKmph: 290, gstRatePct: 40 },
    },
  },
  "bentayga-extended-wheelbase": {
    Standard: {
      newName: "EWB V8 4.0L",
      specs: { widthMm: 2222, kerbWeightKg: 2514, mileageArai: 7.22, gstRatePct: 40 },
    },
  },
  "continental-gt": {
    Base: {
      newName: "4.0L V8 Hybrid",
      specs: { widthMm: 1965, mileageArai: 9.7, rangeKm: 81, gstRatePct: 40 },
    },
    Top: {
      newName: "Speed 4.0L V8 Hybrid",
      overwritePower: true,
      specs: { widthMm: 1965, powerBhp: 771, torqueNm: 1000, zeroTo100s: 3.2, topSpeedKmph: 335, mileageArai: 9.7, rangeKm: 81, gstRatePct: 40 },
    },
  },
  "continental-gt-convertible": {
    Base: {
      newName: "GTC 4.0L V8 Hybrid",
      specs: { lengthMm: 4895, widthMm: 1966, heightMm: 1392, wheelbaseMm: 2851, bootSpaceL: 134, fuelTankL: 80, mileageArai: 9.7, rangeKm: 82, gstRatePct: 40 },
    },
    Top: {
      newName: "GTC Speed 4.0L V8 Hybrid",
      overwritePower: true,
      specs: { lengthMm: 4895, widthMm: 1966, heightMm: 1392, wheelbaseMm: 2851, bootSpaceL: 134, fuelTankL: 80, powerBhp: 771, torqueNm: 1000, zeroTo100s: 3.4, topSpeedKmph: 285, mileageArai: 9.7, rangeKm: 82, gstRatePct: 40 },
    },
  },
  "flying-spur": {
    Base: {
      newName: "4.0L V8 Hybrid",
      specs: { widthMm: 2013, mileageArai: 9.7, rangeKm: 80, gstRatePct: 40 },
    },
    Top: {
      newName: "Speed 4.0L V8 Hybrid",
      overwritePower: true,
      specs: { widthMm: 2013, powerBhp: 771, torqueNm: 1000, zeroTo100s: 3.5, topSpeedKmph: 285, mileageArai: 9.7, rangeKm: 80, gstRatePct: 40 },
    },
  },
};

const OEM_CODES: Record<string, string> = {
  "Alpine Green": "6608",
  "Apple Green": "6628",
  "Bentayga Bronze": "6837",
  "Black Crystal": "6923",
  "Black Sapphire Over Sequin Blue": "6905/6523",
  "Black Velvet": "6904",
  "Blue Crystal": "6532",
  "Breeze By Mulliner": "6776",
  Bronze: "6804",
  Burgundy: "6303",
  Camel: "6832",
  "Claret By Mulliner": "6322",
  "Cumbrian Green": "6615",
  "Glacier White": "6906",
  "Gravity Grey": "6155",
  "Grey Violet": "6401",
  Ice: "6752",
  "Khamun By Mulliner": "6122",
  "Light Windsor Blue": "6537",
  Magenta: "6408",
  "Magnetic Over Rose Gold": "6775/6842",
  "Monaco Yellow (Solid) By Mulliner": "6103",
  Moonbeam: "6714",
  "Old English White (Solid) By Mulliner": "6964",
  "Onyx Black": "6935",
  "Orange Flame": "6201",
  "Radium By Mulliner": "6640",
  "Rose Gold": "6842",
  "Rose Gold Over Magnetic": "6842/6775",
  "Silver Storm": "6703",
  "Special Magnolia": "6959",
  "St James Red": "6301",
  Verdant: "6685",
  "Windsor Blue": "6519",
};

const NOTE = "Official Bentley Motors WLTP/dimensions/factory paint codes verified 2026-12-19 (bentleymotors.com / bentleymedia.com / Autocar India EWB 7.22 kmpl; PHEV mileage uses WLTP discharged 10.3 L/100km -> 9.7 kmpl)";

async function main() {
  const host = (process.env.DATABASE_URL || "").split("@")[1]?.split(".")[0] ?? "";
  if (!process.env.DEV_DATABASE_ENDPOINT || !host.startsWith(process.env.DEV_DATABASE_ENDPOINT)) {
    throw new Error(`Refusing non-dev DB: ${host}`);
  }

  const ms = await p.model.findMany({
    where: { brand: { slug: "bentley" }, deletedAt: null },
    include: { variants: true, colours: true },
  });

  const backupPath = path.join(process.cwd(), "backups", "2026-12-19_bentley-backup.json");
  fs.mkdirSync(path.dirname(backupPath), { recursive: true });
  fs.writeFileSync(backupPath, JSON.stringify(ms, null, 2));
  console.log(`Backup saved -> ${backupPath} (${ms.length} models)`);

  const now = new Date();
  let renamed = 0;
  let codesSet = 0;

  for (const m of ms) {
    const patches = VARIANT_PATCHES[m.slug] ?? {};

    for (const v of m.variants) {
      const vp = patches[v.name];
      const existing = (v.specs as Record<string, unknown>) ?? {};
      const next = { ...existing };

      if (vp) {
        for (const [k, val] of Object.entries(vp.specs)) {
          if (vp.overwritePower && ["powerBhp", "torqueNm", "zeroTo100s", "topSpeedKmph"].includes(k)) {
            next[k] = val;
          } else if (existing[k] == null || k === "gstRatePct") {
            next[k] = val;
          }
        }
      }

      const data: { name?: string; specs: Record<string, unknown>; lastVerifiedAt: Date } = {
        specs: next,
        lastVerifiedAt: now,
      };
      if (vp?.newName && vp.newName !== v.name) {
        data.name = vp.newName;
        renamed++;
      }

      await p.variant.update({ where: { id: v.id }, data });
      console.log(`[${m.slug}] "${v.name}"${data.name ? ` -> "${data.name}"` : ""} updated`);
    }

    for (const c of m.colours) {
      const code = OEM_CODES[c.name];
      if (code && c.oemCode !== code) {
        await p.colour.update({ where: { id: c.id }, data: { oemCode: code } });
        codesSet++;
        console.log(`[${m.slug}] colour "${c.name}" oemCode -> ${code}`);
      } else if (!code) {
        console.log(`[${m.slug}] colour "${c.name}" left oemCode=null (no published public code)`);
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

  console.log(`\nDONE: ${renamed} variants renamed, ${codesSet} Bentley OEM codes set, ${ms.length} models verified.`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => p.$disconnect());
