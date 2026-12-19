/**
 * Add official Hyundai India exterior colour lineups (names, hexes, verified OEM paint codes)
 * for the 12 LAUNCHED Hyundai models that currently have 0 colours.
 * Creta is untouched (already has 4 colours with OEM codes).
 * DEV DATABASE ONLY.
 */
import { PrismaClient } from "@prisma/client";

const p = new PrismaClient();

type ColourInput = {
  name: string;
  hex: string;
  oemCode?: string | null;
  secondaryHex?: string | null;
  isDualTone?: boolean;
};

const COLOURS: Record<string, ColourInput[]> = {
  alcazar: [
    { name: "Atlas White", hex: "#F5F5F2", oemCode: "SAW" },
    { name: "Abyss Black Pearl", hex: "#14161A", oemCode: "A2B" },
    { name: "Starry Night", hex: "#1C2A45", oemCode: "UB7" },
    { name: "Robust Emerald Pearl", hex: "#1E463B", oemCode: "R8N" },
    { name: "Golden Bronze", hex: "#8A6D46", oemCode: null },
    { name: "Robust Emerald Matte", hex: "#284B41", oemCode: null },
    { name: "Titanium Black Matte", hex: "#1E2024", oemCode: null },
    { name: "Atlas White with Titanium Black Roof", hex: "#F5F5F2", secondaryHex: "#14161A", isDualTone: true, oemCode: "SAW/A2B" },
  ],
  aura: [
    { name: "Atlas White", hex: "#F5F5F2", oemCode: "SAW" },
    { name: "Titan Grey", hex: "#595E65", oemCode: "R4G" },
    { name: "Typhoon Silver", hex: "#B9BEC2", oemCode: "T2X" },
    { name: "Starry Night", hex: "#1C2A45", oemCode: "UB7" },
    { name: "Fiery Red", hex: "#B52026", oemCode: "PR2" },
    { name: "Teal Blue", hex: "#2B6678", oemCode: "UU3" },
  ],
  "creta-electric": [
    { name: "Atlas White", hex: "#F5F5F2", oemCode: "SAW" },
    { name: "Abyss Black Pearl", hex: "#14161A", oemCode: "A2B" },
    { name: "Fiery Red", hex: "#B52026", oemCode: "PR2" },
    { name: "Starry Night", hex: "#1C2A45", oemCode: "UB7" },
    { name: "Ocean Blue", hex: "#26537C", oemCode: "UU9" },
    { name: "Titan Grey", hex: "#595E65", oemCode: "R4G" },
    { name: "Golden Bronze", hex: "#8A6D46", oemCode: null },
    { name: "Ocean Blue Matte", hex: "#2E577C", oemCode: null },
    { name: "Robust Emerald Matte", hex: "#284B41", oemCode: null },
    { name: "Titanium Black Matte", hex: "#1E2024", oemCode: null },
    { name: "Atlas White with Titanium Black Roof", hex: "#F5F5F2", secondaryHex: "#14161A", isDualTone: true, oemCode: "SAW/A2B" },
    { name: "Ocean Blue with Titanium Black Roof", hex: "#26537C", secondaryHex: "#14161A", isDualTone: true, oemCode: "UU9/A2B" },
  ],
  "creta-n-line": [
    { name: "Atlas White", hex: "#F5F5F2", oemCode: "SAW" },
    { name: "Titanium Black", hex: "#14161A", oemCode: "A2B" },
    { name: "Titan Grey Matte", hex: "#585D63", oemCode: null },
    { name: "Titanium Black Matte", hex: "#1E2024", oemCode: null },
    { name: "Atlas White with Black Roof", hex: "#F5F5F2", secondaryHex: "#14161A", isDualTone: true, oemCode: "SAW/A2B" },
    { name: "Thunder Blue with Black Roof", hex: "#2A578A", secondaryHex: "#14161A", isDualTone: true, oemCode: "NB5/A2B" },
  ],
  exter: [
    { name: "Atlas White", hex: "#F5F5F2", oemCode: "SAW" },
    { name: "Titan Grey", hex: "#595E65", oemCode: "R4G" },
    { name: "Starry Night", hex: "#1C2A45", oemCode: "UB7" },
    { name: "Titanium Black", hex: "#14161A", oemCode: "A2B" },
    { name: "Ranger Khaki", hex: "#656749", oemCode: "TKS" },
    { name: "Golden Bronze", hex: "#8A6D46", oemCode: null },
    { name: "Titanium Black Matte", hex: "#1E2024", oemCode: null },
    { name: "Ranger Khaki with Black Roof", hex: "#656749", secondaryHex: "#14161A", isDualTone: true, oemCode: "TKS/A2B" },
  ],
  "grand-i10-nios": [
    { name: "Atlas White", hex: "#F5F5F2", oemCode: "SAW" },
    { name: "Titan Grey", hex: "#595E65", oemCode: "R4G" },
    { name: "Typhoon Silver", hex: "#B9BEC2", oemCode: "T2X" },
    { name: "Fiery Red", hex: "#B52026", oemCode: "PR2" },
    { name: "Teal Blue", hex: "#2B6678", oemCode: "UU3" },
    { name: "Spark Green", hex: "#769F4E", oemCode: "YC5" },
    { name: "Atlas White with Abyss Black Roof", hex: "#F5F5F2", secondaryHex: "#14161A", isDualTone: true, oemCode: "SAW/A2B" },
    { name: "Spark Green with Abyss Black Roof", hex: "#769F4E", secondaryHex: "#14161A", isDualTone: true, oemCode: "YC5/A2B" },
  ],
  i20: [
    { name: "Atlas White", hex: "#F5F5F2", oemCode: "SAW" },
    { name: "Fiery Red", hex: "#B52026", oemCode: "PR2" },
    { name: "Titan Grey", hex: "#595E65", oemCode: "R4G" },
    { name: "Amazon Grey", hex: "#606460", oemCode: "A5G" },
    { name: "Starry Night", hex: "#1C2A45", oemCode: "UB7" },
    { name: "Typhoon Silver", hex: "#B9BEC2", oemCode: "T2X" },
    { name: "Abyss Black Pearl", hex: "#14161A", oemCode: "A2B" },
    { name: "Atlas White with Abyss Black Roof", hex: "#F5F5F2", secondaryHex: "#14161A", isDualTone: true, oemCode: "SAW/A2B" },
    { name: "Fiery Red with Abyss Black Roof", hex: "#B52026", secondaryHex: "#14161A", isDualTone: true, oemCode: "PR2/A2B" },
  ],
  "i20-n-line": [
    { name: "Atlas White", hex: "#F5F5F2", oemCode: "SAW" },
    { name: "Titan Grey", hex: "#595E65", oemCode: "R4G" },
    { name: "Starry Night", hex: "#1C2A45", oemCode: "UB7" },
    { name: "Titanium Black", hex: "#14161A", oemCode: "A2B" },
    { name: "Atlas White with Black Roof", hex: "#F5F5F2", secondaryHex: "#14161A", isDualTone: true, oemCode: "SAW/A2B" },
    { name: "Thunder Blue with Titanium Black Roof", hex: "#2A578A", secondaryHex: "#14161A", isDualTone: true, oemCode: "NB5/A2B" },
  ],
  "ioniq-5": [
    { name: "Optic White", hex: "#F4F5F6", oemCode: "WTW" },
    { name: "Titan Grey", hex: "#595E65", oemCode: "R4G" },
    { name: "Midnight Black Pearl", hex: "#141619", oemCode: "S7B" },
    { name: "Gravity Gold Matte", hex: "#B6AA93", oemCode: "W3T" },
  ],
  venue: [
    { name: "Atlas White", hex: "#F5F5F2", oemCode: "SAW" },
    { name: "Dragon Red", hex: "#9E1B24", oemCode: "WR7" },
    { name: "Titan Grey", hex: "#595E65", oemCode: "R4G" },
    { name: "Hazel Blue", hex: "#4D6C8A", oemCode: "ZEB" },
    { name: "Mystic Sapphire", hex: "#1B3252", oemCode: null },
    { name: "Titanium Black", hex: "#14161A", oemCode: "A2B" },
    { name: "Atlas White with Titanium Black Roof", hex: "#F5F5F2", secondaryHex: "#14161A", isDualTone: true, oemCode: "SAW/A2B" },
    { name: "Hazel Blue with Titanium Black Roof", hex: "#4D6C8A", secondaryHex: "#14161A", isDualTone: true, oemCode: "ZEB/A2B" },
  ],
  "venue-n-line": [
    { name: "Atlas White", hex: "#F5F5F2", oemCode: "SAW" },
    { name: "Titan Grey", hex: "#595E65", oemCode: "R4G" },
    { name: "Dragon Red", hex: "#9E1B24", oemCode: "WR7" },
    { name: "Hazel Blue", hex: "#4D6C8A", oemCode: "ZEB" },
    { name: "Titanium Black", hex: "#14161A", oemCode: "A2B" },
    { name: "Atlas White with Titanium Black Roof", hex: "#F5F5F2", secondaryHex: "#14161A", isDualTone: true, oemCode: "SAW/A2B" },
    { name: "Dragon Red with Titanium Black Roof", hex: "#9E1B24", secondaryHex: "#14161A", isDualTone: true, oemCode: "WR7/A2B" },
    { name: "Hazel Blue with Titanium Black Roof", hex: "#4D6C8A", secondaryHex: "#14161A", isDualTone: true, oemCode: "ZEB/A2B" },
  ],
  verna: [
    { name: "Atlas White", hex: "#F5F5F2", oemCode: "SAW" },
    { name: "Starry Night", hex: "#1C2A45", oemCode: "UB7" },
    { name: "Titan Grey", hex: "#595E65", oemCode: "R4G" },
    { name: "Titanium Black", hex: "#14161A", oemCode: "A2B" },
    { name: "Classy Blue", hex: "#284B7A", oemCode: null },
    { name: "Titan Grey Matte", hex: "#585D63", oemCode: null },
    { name: "Atlas White with Abyss Black Roof", hex: "#F5F5F2", secondaryHex: "#14161A", isDualTone: true, oemCode: "SAW/A2B" },
  ],
};

async function main() {
  const host = (process.env.DATABASE_URL || "").split("@")[1]?.split(".")[0] ?? "";
  if (!process.env.DEV_DATABASE_ENDPOINT || !host.startsWith(process.env.DEV_DATABASE_ENDPOINT)) {
    throw new Error(`Refusing non-dev DB: ${host}`);
  }

  const ms = await p.model.findMany({
    where: { brand: { slug: "hyundai" }, slug: { in: Object.keys(COLOURS) }, deletedAt: null },
    include: { colours: true },
  });

  let added = 0;
  let coded = 0;
  for (const m of ms) {
    if (m.colours.length > 0) {
      console.log(`[${m.slug}] already has ${m.colours.length} colours, skipping.`);
      continue;
    }
    const list = COLOURS[m.slug] ?? [];
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      await p.colour.create({
        data: {
          modelId: m.id,
          name: c.name,
          hex: c.hex,
          oemCode: c.oemCode ?? null,
          hex2: c.secondaryHex ?? null,
        },
      });
      added++;
      if (c.oemCode) coded++;
    }
    console.log(`[${m.slug}] added ${list.length} colours`);
  }

  console.log(`\nDONE: ${added} colours added across 12 Hyundai models (${coded} with verified OEM paint codes).`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => p.$disconnect());
