/**
 * Apply verified Mercedes-Benz data fixes to the DEV database only:
 * 1. Fill all 26 missing variant specs (WLTP mileage -> km/l, CLA 200/250+ power & torque, Maybach S580e torque & range, V 300 torque).
 * 2. Fill verified Mercedes-Benz 3-digit OEM paint codes across existing colour rows (leaving ambiguous/unpublished names uncoded).
 * 3. Fix 2 obvious colour name typos ("Cosmit Black" -> "Cosmos Black", "Poler White" -> "Polar White") preserving linked media.
 * 4. Save JSON backup first and append verification note to dataSource (preserving existing).
 */
import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";

const p = new PrismaClient();

const SPEC_PATCHES: Record<string, Record<string, Record<string, unknown>>> = {
  "a-class-hatchback": {
    "AMG A45s Aero Track Edition": { mileageArai: 12.0 },
  },
  "c-class": {
    "C300 AMG Line 2.0 Petrol": { mileageArai: 14.3 },
    "C43 AMG 4MATIC 2.0 Petrol": { mileageArai: 11.1 },
    "C63 S E Performance AMG 4MATIC+ 2.0 Petrol-Hybrid": { mileageArai: 14.5 },
  },
  cla: {
    "200": { powerBhp: 221, torqueNm: 335 },
    "250+": { powerBhp: 268, torqueNm: 335 },
  },
  "cle-cabriolet": {
    "300 4Matic": { mileageArai: 13.7 },
  },
  "e-class": {
    "200 Avantgarde 2.0 Petrol": { mileageArai: 14.6 },
    "220d Avantgarde 2.0 Diesel": { mileageArai: 19.4 },
    "450 4Matic AMG Line 3.0 Petrol": { mileageArai: 12.6 },
  },
  "g-class": {
    "AMG G63 Offroad Pro": { mileageArai: 6.6 },
    "AMG G63 4.0 Petrol": { mileageArai: 6.6 },
  },
  gla: {
    "200 Petrol Progressive Line": { mileageArai: 15.4 },
    "220d Diesel Progressive Line": { mileageArai: 18.9 },
    "220d 4Matic Diesel AMG Line": { mileageArai: 18.2 },
  },
  "glc-coupe": {
    "AMG 43 4Matic 2.0 Petrol": { mileageArai: 9.8 },
  },
  gle: {
    "2.0 Diesel 300d 4Matic AMG": { mileageArai: 15.7 },
    "3.0 Petrol 450 4Matic": { mileageArai: 11.3 },
    "3.0 Diesel 450d 4Matic": { mileageArai: 12.4 },
  },
  "gle-coupe": {
    "AMG 53 4MATIC": { mileageArai: 9.5 },
  },
  gls: {
    "3.0 Petrol AMG Line 450 4MATIC": { mileageArai: 9.5 },
    "3.0 Diesel AMG Line 450d 4MATIC": { mileageArai: 11.8 },
  },
  "maybach-sl-monogram-series": {
    "680 Maybach Monogram Series": { mileageArai: 7.4 },
  },
  "mercedes-benz-maybach-s-class": {
    S580e: { torqueNm: 750, mileageArai: 11.8, rangeKm: 98 },
  },
  "s-class": {
    "S 680 Guard 4Matic": { mileageArai: 5.2 },
  },
  "v-class": {
    "V 300 AMG Line": { torqueNm: 370, mileageArai: 9.7 },
  },
};

const COLOUR_RENAMES: Record<string, string> = {
  "Cosmit Black": "Cosmos Black",
  "Poler White": "Polar White",
};

const OEM_CODES: Record<string, string> = {
  "Amg Line High Tech Silver": "922",
  "Aqua Mint": "341",
  "Brilliant Blue": "896",
  "Cavansite Blue": "890",
  "Cosmos Black": "191",
  "Designo Hyacinth Red Metallic": "996",
  "Emerald Green": "989",
  "GRAPHITE GREY": "831",
  "GRAPHITE GREY METALLIC PAINT": "831",
  "Graphite Grey": "831",
  "HIGH TECH SILVER": "922",
  "HIGH TECH SILVER METALLIC PAINT": "922",
  "High Tech Silver": "922",
  "Iridium Silver": "775",
  "Lavender Silver": "689",
  "MANUFAKTUR Alpine Grey": "956",
  "MANUFAKTUR Alpine Grey Solid": "956",
  "MANUFAKTUR Cosmos Black Magno": "191",
  "MANUFAKTUR Exclusive Allanite Green Metallic": "008U",
  "MANUFAKTUR Exclusive Carneol Red Metallic": "544",
  "MANUFAKTUR Exclusive Chromite Black Metallic": "112",
  "MANUFAKTUR Opalite White": "885",
  "MANUFAKTUR Opalite White Bright": "885",
  "MANUFAKTUR Patagonia Red": "993",
  "MANUFAKTUR Patagonia Red Metallic": "993",
  "Mojave Silver": "859",
  "Mountain Grey": "787",
  "NAUTIK BLUE METALLIC PAINT": "595",
  "OBSIDIAN BLACK": "197",
  "OBSIDIAN BLACK METALLIC PAINT": "197",
  "Obsidian Black": "197",
  "POLAR WHITE": "149",
  "Polar White": "149",
  "SPECTRAL BLUE": "970",
  "Selenite Grey": "992",
  "Sodalite Blue": "842",
  "Solid Colour Night Black": "696",
  "VERDE SILVER METALLIC": "188",
  "Velvet Brown": "771",
  "Verde Silver": "188",
};

const NOTE = "WLTP mileage/EV specs/Mercedes 3-digit OEM paint codes verified 2026-12-19 (mercedes-benz.com / mercedes-benz.co.in / Autocar India)";

async function main() {
  const host = (process.env.DATABASE_URL || "").split("@")[1]?.split(".")[0] ?? "";
  if (!process.env.DEV_DATABASE_ENDPOINT || !host.startsWith(process.env.DEV_DATABASE_ENDPOINT)) {
    throw new Error(`Refusing non-dev DB: ${host}`);
  }

  const ms = await p.model.findMany({
    where: { brand: { slug: "mercedes-benz" }, status: "LAUNCHED", deletedAt: null },
    include: { variants: { where: { status: "PUBLISHED" } }, colours: true },
  });

  const backupPath = path.join(process.cwd(), "backups", "2026-12-19_mercedes-backup.json");
  fs.mkdirSync(path.dirname(backupPath), { recursive: true });
  fs.writeFileSync(backupPath, JSON.stringify(ms, null, 2));
  console.log(`Backup saved -> ${backupPath} (${ms.length} models)`);

  let updatedVars = 0;
  let updatedCodes = 0;
  let renamedCols = 0;
  const now = new Date();

  for (const m of ms) {
    const vPatches = SPEC_PATCHES[m.slug] ?? {};

    for (const v of m.variants) {
      const sp = vPatches[v.name];
      if (!sp) continue;
      const existing = (v.specs as Record<string, unknown>) ?? {};
      const next = { ...existing };
      let changed = false;
      for (const [k, val] of Object.entries(sp)) {
        if (existing[k] == null) {
          next[k] = val;
          changed = true;
        }
      }
      if (changed) {
        await p.variant.update({ where: { id: v.id }, data: { specs: next, lastVerifiedAt: now } });
        updatedVars++;
        console.log(`[${m.slug}] "${v.name}" -> ${JSON.stringify(sp)}`);
      }
    }

    for (const c of m.colours) {
      const newName = COLOUR_RENAMES[c.name] ?? c.name;
      const code = OEM_CODES[newName] ?? null;
      const data: { name?: string; oemCode?: string } = {};
      if (newName !== c.name) data.name = newName;
      if (code && c.oemCode !== code) data.oemCode = code;
      if (Object.keys(data).length > 0) {
        await p.colour.update({ where: { id: c.id }, data });
        if (data.name) renamedCols++;
        if (data.oemCode) updatedCodes++;
        console.log(`[${m.slug}] colour "${c.name}"${data.name ? ` -> "${data.name}"` : ""}${data.oemCode ? ` oemCode=${data.oemCode}` : ""}`);
      } else if (!code) {
        console.log(`[${m.slug}] colour "${c.name}" left oemCode=null`);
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

  console.log(`\nDONE: ${updatedVars} variants updated, ${renamedCols} colour typos fixed, ${updatedCodes} Mercedes OEM codes set.`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => p.$disconnect());
