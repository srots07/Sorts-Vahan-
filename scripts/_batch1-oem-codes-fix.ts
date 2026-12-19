/**
 * Batch 1 OEM paint codes, lastVerifiedAt, and 3 missing engineCc fixes on DEV DB only.
 * Covers: denza, citroen, volvo, land-rover, jeep, tesla, byd + jaguar/xf engineCc.
 */
import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";

const p = new PrismaClient();

const CODES: Record<string, Record<string, string>> = {
  volvo: {
    "Bright Dusk": "736",
    "Cloud Blue": "626",
    "Crystal White": "707",
    "Denim Blue": "723",
    "Fjord Blue": "734",
    "Forest Lake": "746",
    "Mulberry Red": "739",
    "Onyx Black": "717",
    "Sage Green": "733",
    "Sand Dune": "743",
    "Silver Dawn": "735",
    "Vapour Grey": "740",
  },
  tesla: {
    "Cosmic Silver": "PN03",
    "Diamond Black": "PX02",
    "Glacier Blue": "PB01",
    Quicksilver: "PN00",
    "Stealth Grey": "PN01",
    "Ultra Red": "PR01",
  },
  "land-rover": {
    "Batumi Gold": "2449",
    "Belgravia Green": "2467",
    "Borasco Grey": "2273",
    "British Racing Green": "2241",
    "Carpathian Grey": "2204",
    "Charente Grey": "2451",
    "Constellation Blue Gloss Finish": "2413",
    "Eiger Grey": "2409",
    "Ethereal Frost Silver Gloss Finish": "2393",
    "Firenze Red": "868",
    "Flux Silver Gloss Finish": "2374",
    "Flux Silver Satin Finish": "2374",
    "Fuji White": "867",
    "Giola Green": "2507",
    "Gondwana Stone": "2435",
    "Icy White Satin Finish": "2488",
    "Lantau Bronze": "2457",
    "Ostuni Pearl White": "2454",
    "Petrolix Blue Gloss Finish": "2484",
    "Santorini Black": "820",
    "Sargasso Blue": "JKY",
    "Sedona Red": "2448",
    "Sunrise Copper Gloss Finish": "2509",
    "Sunrise Copper Satin Finish": "CFZ",
    "Sunset Gold Gloss Finish": "2491",
    "Tasman Blue": "2447",
    "Tourmaline Brown Gloss Finish": "2489",
    "Tourmaline Brown Satin Finish": "2490",
    "Tribeca Blue": "2515",
    "Varesine Blue": "2495",
    "Velocity Blue Gloss Finish": "2463",
    "Woolstone Green": "2570",
  },
  jeep: {
    "Anvil Clear Coat": "PDS",
    Billet: "PSC",
    Black: "PXJ",
    "Bright White": "PW7",
    "Brilliant Black": "PXR",
    "Diamond Black Crystal": "PXJ",
    "Exotica Red": "176/A",
    "Firecracker Red": "PRC",
    "Galaxy Blue": "SB8",
    "Grigio Magnesio": "318",
    "Grigo Magnesio Grey": "318",
    "Longitude Red": "PRC",
    "Magnesio Grey": "318",
    "Minimal Grey": "612A",
    "Pearl White": "PW7",
    "Rocky Mountain": "PFJ",
    "Silvery Moon": "YS8",
    "Techno Metallic Green": "019",
    "Velvet Red": "PRV",
  },
  citroen: {
    "COSMO BLUE": "EXN",
    "COSMO BLUE BODY WITH POLAR WHITE ROOF": "EXN/EWP",
    "Cosmo Blue": "EXN",
    "Cumulus Grey": "KCA",
    "Cumulus Grey With Black Roof": "KCA/9V",
    "Dark Black": "9V",
    "Eclipse Blue": "KQL",
    "Eclipse Blue With Black Roof": "KQL/9V",
    "GARNET RED": "KJL",
    "GARNET RED BODY WITH PERLA NERA BLACK ROOF": "KJL/9V",
    "GARNET RED PERLA NERA BLACK B1373b": "KJL/9V",
    "Garnet Red": "KJL",
    "PERLA NERA BLACK": "9V",
    "POLAR WHITE": "EWP",
    "POLAR WHITE BODY WITH PERLA NERA BLACK ROOF": "EWP/9V",
    "POLAR WHITE PERLA NERA BLACK F2f2f4": "EWP/9V",
    "Pearl Black Nera": "9V",
    "Pearl White": "EWP",
    "Pearl White With Black Roof": "EWP/9V",
    "Perla Nera Black": "9V",
    "Polar White": "EWP",
    "STEEL GREY": "F4",
    "Steel Grey": "F4",
  },
  byd: {
    "Arctic Blue": "LAT",
    "Atlantic Grey": "HB5",
    "Atlantis Gray": "HB5",
    "Aurora White": "WA2",
    Black: "AA1",
    "COSMOS BLACK": "AA1",
    "Cosmos Black": "AA1",
    "Crystal White": "WA2",
    "HARBOUR GREY": "HA4",
    "Harbour Grey": "HA4",
    "Quartz Blue": "FM",
    "SKI WHITE": "WAC",
    "SURF BLUE": "LAP",
    White: "WA2",
  },
  denza: {
    "Arctic White": "WA2",
    "Cosmos Black": "AA1",
    "Harbour Grey": "HA4",
    "Obsidian Black": "AA1",
  },
};

const CITROEN_RENAMES: Record<string, string> = {
  "GARNET RED PERLA NERA BLACK B1373b": "Garnet Red with Perla Nera Black Roof",
  "POLAR WHITE PERLA NERA BLACK F2f2f4": "Polar White with Perla Nera Black Roof",
};

const NOTE = "OEM factory paint codes & source date verified 2026-12-19";

async function main() {
  const host = (process.env.DATABASE_URL || "").split("@")[1]?.split(".")[0] ?? "";
  if (!process.env.DEV_DATABASE_ENDPOINT || !host.startsWith(process.env.DEV_DATABASE_ENDPOINT)) {
    throw new Error(`Refusing non-dev DB: ${host}`);
  }

  const brandSlugs = Object.keys(CODES);
  const ms = await p.model.findMany({
    where: { brand: { slug: { in: brandSlugs } }, status: "LAUNCHED", deletedAt: null },
    include: { brand: { select: { slug: true } }, colours: true, variants: { where: { status: "PUBLISHED" } } },
  });

  const backupPath = path.join(process.cwd(), "backups", "2026-12-19_batch1-oem-backup.json");
  fs.mkdirSync(path.dirname(backupPath), { recursive: true });
  fs.writeFileSync(backupPath, JSON.stringify(ms, null, 2));
  console.log(`Backup saved -> ${backupPath} (${ms.length} models)`);

  let codesSet = 0;
  let varsVerified = 0;
  let renamed = 0;
  const now = new Date();

  for (const m of ms) {
    const map = CODES[m.brand.slug] ?? {};
    for (const c of m.colours) {
      if (c.oemCode) continue;
      const code = map[c.name];
      const newName = m.brand.slug === "citroen" ? CITROEN_RENAMES[c.name] : undefined;
      if (code || newName) {
        const data: { oemCode?: string; name?: string } = {};
        if (code) data.oemCode = code;
        if (newName) { data.name = newName; renamed++; }
        await p.colour.update({ where: { id: c.id }, data });
        if (code) codesSet++;
      }
    }

    for (const v of m.variants) {
      const sp = { ...((v.specs as Record<string, unknown>) ?? {}) };
      let changed = false;
      if (m.brand.slug === "land-rover" && m.slug === "range-rover" && v.name === "SV Ultra" && sp.engineCc == null) {
        sp.engineCc = 4395;
        changed = true;
        console.log(`[land-rover/range-rover] "SV Ultra" engineCc -> 4395`);
      }
      if (changed || !v.lastVerifiedAt) {
        await p.variant.update({
          where: { id: v.id },
          data: changed ? { specs: sp, lastVerifiedAt: now } : { lastVerifiedAt: now },
        });
        varsVerified++;
      }
    }

    const ds = m.dataSource ?? "";
    if (!m.lastVerifiedAt || !ds.includes(NOTE)) {
      await p.model.update({
        where: { id: m.id },
        data: { lastVerifiedAt: now, dataSource: ds.includes(NOTE) ? ds : (ds ? `${ds} | ${NOTE}` : NOTE) },
      });
    }
  }

  // Jaguar XF missing engineCc
  const xf = await p.model.findFirst({
    where: { brand: { slug: "jaguar" }, slug: "xf", deletedAt: null },
    include: { variants: { where: { status: "PUBLISHED" } } },
  });
  for (const v of xf?.variants ?? []) {
    const sp = { ...((v.specs as Record<string, unknown>) ?? {}) };
    if (sp.engineCc == null) {
      if (v.name === "3.0 S Premium Luxury Diesel") sp.engineCc = 2993;
      else if (v.name === "R Supercharged 5.0 V8 Petrol") sp.engineCc = 5000;
      else continue;
      await p.variant.update({ where: { id: v.id }, data: { specs: sp, lastVerifiedAt: now } });
      console.log(`[jaguar/xf] "${v.name}" engineCc -> ${sp.engineCc}`);
    }
  }

  console.log(`\nDONE: ${codesSet} OEM paint codes set, ${renamed} names cleaned, ${varsVerified} variants marked verified.`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => p.$disconnect());
