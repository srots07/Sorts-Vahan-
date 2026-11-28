import type { PrismaClient } from "@prisma/client";
import { CITY_DISTRICTS, STATES, slugify, stateCodeByName, titleCase } from "../location-data";

/**
 * India Post PIN directory import (data.gov.in "All India Pincode Directory", OGL-India).
 * Accepts both published layouts:
 *  - CircleName,RegionName,DivisionName,OfficeName,Pincode,OfficeType,Delivery,District,StateName,Latitude,Longitude
 *  - officename,pincode,officeType,Deliverystatus,divisionname,regionname,circlename,Taluk,Districtname,statename
 * Re-runnable: states/districts are upserted, PIN rows replaced, cities created per district,
 * and default PIN → RTO links rebuilt for RTOs that have a district.
 */

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      if (row.some((x) => x !== "")) rows.push(row);
      row = [];
    } else field += c;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

export type PinRow = { pin: string; office: string; district: string; stateCode: string; lat: number | null; lng: number | null };

export function normaliseRows(table: string[][]): { rows: PinRow[]; skipped: number; unknownStates: string[] } {
  const header = table[0].map((h) => h.trim().toLowerCase());
  const col = (...names: string[]) => header.findIndex((h) => names.includes(h));
  const iPin = col("pincode");
  const iOffice = col("officename");
  const iDistrict = col("district", "districtname");
  const iState = col("statename");
  const iLat = col("latitude");
  const iLng = col("longitude");
  if ([iPin, iOffice, iDistrict, iState].some((i) => i < 0)) throw new Error(`Unrecognised CSV header: ${table[0].join(",")}`);

  const num = (v: string | undefined) => {
    const n = parseFloat(v ?? "");
    return Number.isFinite(n) ? n : null;
  };
  const missing = (v: string | undefined) => !v || !v.trim() || v.trim().toUpperCase() === "NA";

  // Pass 1: PIN → district/state from rows that have both (offices sharing a PIN share a district).
  const byPin = new Map<string, { district: string; stateCode: string }>();
  for (const r of table.slice(1)) {
    const pin = (r[iPin] ?? "").trim();
    const stateCode = stateCodeByName(r[iState] ?? "");
    if (/^\d{6}$/.test(pin) && stateCode && !missing(r[iDistrict]) && !byPin.has(pin)) {
      byPin.set(pin, { district: r[iDistrict].trim().toUpperCase(), stateCode });
    }
  }

  // Pass 2: rows with "NA" district/state borrow them from a sibling office with the same PIN.
  const rows: PinRow[] = [];
  const unknown = new Set<string>();
  let skipped = 0;
  for (const r of table.slice(1)) {
    const pin = (r[iPin] ?? "").trim();
    if (!/^\d{6}$/.test(pin)) {
      skipped++;
      continue;
    }
    let stateCode = stateCodeByName(r[iState] ?? "");
    let district = missing(r[iDistrict]) ? null : r[iDistrict].trim().toUpperCase();
    if (!stateCode || !district) {
      const sib = byPin.get(pin);
      if (sib && (!stateCode || stateCode === sib.stateCode)) {
        stateCode = sib.stateCode;
        district = district ?? sib.district;
      }
    }
    if (!stateCode || !district) {
      if (!stateCode && r[iState]) unknown.add(r[iState]);
      skipped++;
      continue;
    }
    rows.push({
      pin,
      office: (r[iOffice] ?? "").trim(),
      district,
      stateCode,
      lat: iLat >= 0 ? num(r[iLat]) : null,
      lng: iLng >= 0 ? num(r[iLng]) : null,
    });
  }
  return { rows, skipped, unknownStates: [...unknown] };
}

export async function importPincodes(prisma: PrismaClient, rows: PinRow[], log: (m: string) => void = console.log) {
  // 1. States
  for (const s of STATES) await prisma.state.upsert({ where: { code: s.code }, create: { code: s.code, name: s.name }, update: { name: s.name } });

  // 2. Districts
  const districtKeys = new Map<string, { stateCode: string; name: string; slug: string }>();
  for (const r of rows) {
    const slug = slugify(r.district);
    districtKeys.set(`${r.stateCode}:${slug}`, { stateCode: r.stateCode, name: titleCase(r.district), slug });
  }
  await prisma.district.createMany({ data: [...districtKeys.values()], skipDuplicates: true });
  const districts = await prisma.district.findMany({ select: { id: true, stateCode: true, slug: true } });
  const districtId = new Map(districts.map((d) => [`${d.stateCode}:${d.slug}`, d.id]));
  log(`districts: ${districts.length}`);

  // 3. PIN rows (replace)
  await prisma.pinCode.deleteMany({});
  const data = rows.map((r) => ({
    pin: r.pin,
    officeName: r.office,
    districtId: districtId.get(`${r.stateCode}:${slugify(r.district)}`)!,
    stateCode: r.stateCode,
    lat: r.lat,
    lng: r.lng,
  }));
  for (let i = 0; i < data.length; i += 5000) {
    await prisma.pinCode.createMany({ data: data.slice(i, i + 5000) });
    log(`pin rows: ${Math.min(i + 5000, data.length)}/${data.length}`);
  }

  // 4. Cities: link existing app cities to their district, then one city per remaining district.
  const stateName = new Map(STATES.map((s) => [s.code, s.name]));
  for (const [slug, m] of Object.entries(CITY_DISTRICTS)) {
    const dId = districtId.get(`${m.stateCode}:${slugify(m.district)}`) ?? null;
    const existing = await prisma.city.findUnique({ where: { slug } });
    if (existing) await prisma.city.update({ where: { slug }, data: { stateCode: m.stateCode, districtId: dId, state: stateName.get(m.stateCode)! } });
    else if (slug === "kadapa") {
      await prisma.city.create({ data: { name: "Kadapa", slug, state: stateName.get(m.stateCode)!, stateCode: m.stateCode, districtId: dId, isPopular: false } });
    }
  }
  const linked = new Set((await prisma.city.findMany({ where: { districtId: { not: null } }, select: { districtId: true } })).map((c) => c.districtId));
  const taken = new Set((await prisma.city.findMany({ select: { slug: true } })).map((c) => c.slug));
  const toCreate = [];
  for (const d of await prisma.district.findMany()) {
    if (linked.has(d.id)) continue;
    const name = d.stateCode === "DL" && !/delhi/i.test(d.name) ? `${d.name} Delhi` : d.name;
    let slug = slugify(name);
    if (taken.has(slug)) slug = `${slug}-${d.stateCode.toLowerCase()}`;
    taken.add(slug);
    toCreate.push({ name, slug, state: stateName.get(d.stateCode)!, stateCode: d.stateCode, districtId: d.id, isPopular: false });
  }
  if (toCreate.length) await prisma.city.createMany({ data: toCreate, skipDuplicates: true });
  log(`cities created: ${toCreate.length}`);

  // 5. Default PIN → RTO links for RTOs that know their district.
  await rebuildDefaultPinRtoMap(prisma, log);
}

export async function rebuildDefaultPinRtoMap(prisma: PrismaClient, log: (m: string) => void = console.log) {
  const rtos = await prisma.rtoOffice.findMany({ where: { districtId: { not: null }, active: true } });
  let links = 0;
  for (const rto of rtos) {
    const pins = await prisma.pinCode.findMany({ where: { districtId: rto.districtId! }, distinct: ["pin"], select: { pin: true } });
    if (!pins.length) continue;
    await prisma.pinRtoMap.createMany({ data: pins.map((p) => ({ pin: p.pin, rtoCode: rto.code, isDefault: true })), skipDuplicates: true });
    links += pins.length;
  }
  log(`pin→rto default links: ${links}`);
}
