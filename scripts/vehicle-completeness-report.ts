/**
 * Catalogue completeness report for every vehicle type (cars, bikes, trucks, autos).
 *
 *   npm run report:catalogue          all types
 *   npm run report:cars               cars only (same as: report:catalogue -- CAR)
 *
 * Read-only. Writes, per type, docs/<type>-missing-list.md and .csv, plus a summary in docs/catalogue-quality.md
 * (the summary only when all types are run).
 *
 * Each vehicle is scored only on the fields that apply to it:
 *   - every type has its own spec checklist, and EVs get battery/range instead of engine cc/mileage;
 *   - colours are scored for cars and bikes only, interior photos for cars only;
 *   - upcoming vehicles are scored on an expected price, one exterior photo and source only.
 * A vehicle's score is the average of its applicable categories (each 0–100%).
 * Brand, type and overall scores are the average of their vehicles' scores.
 */
import { PrismaClient, type VehicleType } from "@prisma/client";
import { writeFileSync } from "node:fs";
import path from "node:path";

const prisma = new PrismaClient();

// ---- rules ---------------------------------------------------------------

type SpecKey =
  | "engineCc" | "power" | "torque" | "mileage" | "battery" | "range"
  | "seating" | "dimensions" | "kerbWeight" | "gvw" | "payload" | "capacity";

const SPEC_LABEL: Record<SpecKey, string> = {
  engineCc: "engine cc",
  power: "power",
  torque: "torque",
  mileage: "mileage",
  battery: "battery",
  range: "range",
  seating: "seating",
  dimensions: "dimensions",
  kerbWeight: "kerb weight",
  gvw: "GVW",
  payload: "payload",
  capacity: "seating or payload",
};

type TypeRule = {
  noun: string; // singular, lower case
  nouns: string;
  file: string; // docs/<file>.md
  minExterior: number;
  minInterior: number; // 0 = interior photos not scored
  colours: boolean;
  specs: { ice: SpecKey[]; ev: SpecKey[] };
};

const RULES: Record<VehicleType, TypeRule> = {
  CAR: {
    noun: "car", nouns: "cars", file: "car-missing-list",
    minExterior: 8, minInterior: 4, colours: true,
    specs: {
      ice: ["engineCc", "power", "torque", "mileage", "seating", "dimensions"],
      ev: ["battery", "range", "power", "torque", "seating", "dimensions"],
    },
  },
  BIKE: {
    noun: "bike", nouns: "bikes", file: "bike-missing-list",
    minExterior: 6, minInterior: 0, colours: true,
    specs: {
      ice: ["engineCc", "power", "torque", "mileage", "kerbWeight"],
      ev: ["battery", "range", "power", "kerbWeight"],
    },
  },
  TRUCK: {
    noun: "truck", nouns: "trucks", file: "truck-missing-list",
    minExterior: 4, minInterior: 0, colours: false,
    specs: {
      ice: ["engineCc", "power", "torque", "mileage", "gvw", "payload"],
      ev: ["battery", "range", "power", "gvw", "payload"],
    },
  },
  AUTO: {
    noun: "auto", nouns: "autos", file: "auto-missing-list",
    minExterior: 4, minInterior: 0, colours: false,
    specs: {
      ice: ["engineCc", "power", "torque", "mileage", "capacity"],
      ev: ["battery", "range", "power", "capacity"],
    },
  },
};

const TYPES = Object.keys(RULES) as VehicleType[];
const EXTERIOR_KINDS = new Set(["EXTERIOR", "OVERVIEW", "WHEELS"]);
const INTERIOR_KINDS = new Set(["INTERIOR", "DASHBOARD", "SEATS", "INFOTAINMENT", "BOOT"]);
const GENERIC_VARIANT = /^(base|top|mid|middle|standard|std|default|variant\s*\d*|trim\s*\d*)$/i;
const isEv = (fuel: string) => /electric|^ev$|bev/i.test(fuel);

const CATEGORIES = ["variants", "specs", "colours", "photos", "price", "source"] as const;
type Category = (typeof CATEGORIES)[number];

// ---- helpers -------------------------------------------------------------

const num = (v: unknown) => typeof v === "number" && Number.isFinite(v) && v > 0;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const csv = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

function brandUrl(type: VehicleType, slug: string) {
  if (type === "CAR") return `/${slug}-cars`;
  const suffix = type === "TRUCK" ? "-trucks" : type === "AUTO" ? "-autos" : "-bikes";
  return slug.endsWith(suffix) ? `/${slug}` : `/${slug}${suffix}`;
}

type Row = {
  type: VehicleType;
  status: "LIVE" | "UPCOMING";
  brand: string;
  name: string;
  url: string;
  variants: number;
  photosExt: number;
  photosInt: number;
  colours: number;
  scores: Partial<Record<Category, number>>;
  score: number;
  missing: string[];
  missingSpecs: Set<SpecKey>;
  flags: Record<string, boolean>;
};

async function main() {
  const arg = process.argv[2]?.toUpperCase();
  const types = arg ? TYPES.filter((t) => t === arg) : TYPES;
  if (!types.length) throw new Error(`Unknown type "${process.argv[2]}". Use one of: ${TYPES.join(", ")}`);

  const all: Row[] = [];
  for (const type of types) {
    const { rows, variants } = await scoreType(type);
    writeTypeReport(type, rows, variants);
    all.push(...rows);
  }
  if (types.length === TYPES.length) writeSummary(all);
}

async function scoreType(type: VehicleType) {
  const rule = RULES[type];
  const models = await prisma.model.findMany({
    where: { type, deletedAt: null, status: { in: ["LAUNCHED", "UPCOMING"] } },
    orderBy: [{ brand: { name: "asc" } }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      seating: true,
      dimensions: true,
      expectedPriceMin: true,
      dataSource: true,
      lastVerifiedAt: true,
      brand: { select: { name: true, slug: true } },
      powertrains: {
        select: { fuel: true, engineCc: true, powerBhp: true, torqueNm: true, batteryKwh: true, motorKw: true, rangeKmClaimed: true },
      },
      variants: {
        where: { status: "PUBLISHED" },
        select: { id: true, name: true, fuel: true, exShowroomPrice: true, specs: true },
      },
      colours: { select: { id: true, imageUrl: true, _count: { select: { media: true } } } },
      media: { select: { kind: true } },
    },
  });

  // New columns, read with SQL so the report runs even before `prisma generate` picks them up.
  const ids = models.map((m) => m.id);
  const colourCodes = new Map(
    (await prisma.$queryRaw<{ id: string; oemCode: string | null }[]>`
      SELECT id, "oemCode" FROM "Colour" WHERE "modelId" = ANY(${ids})`).map((r) => [r.id, r.oemCode]),
  );
  const variantVerified = new Map(
    (await prisma.$queryRaw<{ id: string; lastVerifiedAt: Date | null }[]>`
      SELECT id, "lastVerifiedAt" FROM "Variant" WHERE "modelId" = ANY(${ids})`).map((r) => [r.id, r.lastVerifiedAt]),
  );

  const rows: Row[] = [];
  for (const m of models) {
    const upcoming = m.status === "UPCOMING";
    const missing: string[] = [];
    const missingSpecs = new Set<SpecKey>();
    const scores: Partial<Record<Category, number>> = {};
    const flags: Record<string, boolean> = {};
    const dims = (m.dimensions ?? {}) as Record<string, unknown>;
    const ext = m.media.filter((x) => EXTERIOR_KINDS.has(x.kind)).length;
    const int = m.media.filter((x) => INTERIOR_KINDS.has(x.kind)).length;

    // Photos
    const extScore = Math.min(ext / rule.minExterior, 1);
    if (upcoming) scores.photos = ext > 0 ? 1 : 0;
    else if (rule.minInterior) scores.photos = avg([extScore, Math.min(int / rule.minInterior, 1)]);
    else scores.photos = extScore;
    flags.noPhotos = ext + int === 0;
    flags.lowExterior = !upcoming && ext < rule.minExterior;
    flags.lowInterior = !upcoming && rule.minInterior > 0 && int < rule.minInterior;
    if (flags.noPhotos) missing.push("NO PHOTOS");
    else {
      if (flags.lowExterior) missing.push(`${ext}/${rule.minExterior} exterior photos`);
      if (flags.lowInterior) missing.push(int ? `${int}/${rule.minInterior} interior photos` : "no interior photos");
    }

    // Price
    if (upcoming) {
      scores.price = m.expectedPriceMin ? 1 : 0;
      if (!m.expectedPriceMin) missing.push("no expected price");
    } else {
      const priced = m.variants.filter((v) => v.exShowroomPrice > 0).length;
      scores.price = m.variants.length ? priced / m.variants.length : 0;
      if (m.variants.length && priced < m.variants.length) missing.push(`${m.variants.length - priced} variants without price`);
    }
    flags.price = (scores.price ?? 0) < 1;

    // Source
    const verifiedVariants = m.variants.filter((v) => variantVerified.get(v.id)).length;
    const modelVerified = Boolean(m.dataSource && m.lastVerifiedAt);
    scores.source =
      upcoming || !m.variants.length
        ? modelVerified ? 1 : 0
        : avg([modelVerified ? 1 : 0, verifiedVariants / m.variants.length]);
    if (!m.dataSource) missing.push("no data source");
    else if (!m.lastVerifiedAt) missing.push("not verified");
    if (!upcoming && m.variants.length && verifiedVariants < m.variants.length)
      missing.push(`${m.variants.length - verifiedVariants}/${m.variants.length} variants unverified`);
    flags.unverified = (scores.source ?? 0) < 1;

    if (!upcoming) {
      // Variants
      if (!m.variants.length) {
        scores.variants = 0;
        missing.push("NO VARIANTS");
      } else {
        const generic = m.variants.filter((v) => GENERIC_VARIANT.test(v.name.trim())).length;
        scores.variants = 1 - generic / m.variants.length;
        if (generic) missing.push("placeholder variant names (Base/Top/Standard)");
        flags.generic = generic > 0;
      }
      flags.singleVariant = m.variants.length === 1;

      // Specs: one cell per (variant × applicable field); a variant falls back to the model's powertrain and dimensions.
      let cells = 0;
      let filled = 0;
      for (const v of m.variants) {
        const s = (v.specs ?? {}) as Record<string, unknown>;
        const pt = m.powertrains.find((p) => p.fuel.toLowerCase() === v.fuel.toLowerCase()) ?? m.powertrains[0];
        const has: Record<SpecKey, boolean> = {
          engineCc: num(s.engineCc) || num(pt?.engineCc),
          power: num(s.powerBhp) || num(s.motorKw) || num(pt?.powerBhp) || num(pt?.motorKw),
          torque: num(s.torqueNm) || num(pt?.torqueNm),
          mileage: num(s.mileageArai) || num(s.mileageKmpl),
          battery: num(s.batteryKwh) || num(pt?.batteryKwh),
          range: num(s.rangeKm) || num(pt?.rangeKmClaimed),
          seating: num(s.seating) || num(m.seating),
          dimensions:
            (num(s.lengthMm) || num(dims.lengthMm)) &&
            (num(s.widthMm) || num(dims.widthMm)) &&
            (num(s.heightMm) || num(dims.heightMm)) &&
            (num(s.wheelbaseMm) || num(dims.wheelbaseMm)),
          kerbWeight: num(s.kerbWeightKg) || num(dims.kerbWeightKg),
          gvw: num(s.gvwKg),
          payload: num(s.payloadKg),
          capacity: num(s.seating) || num(m.seating) || num(s.payloadKg),
        };
        for (const k of isEv(v.fuel) ? rule.specs.ev : rule.specs.ice) {
          cells++;
          if (has[k]) filled++;
          else missingSpecs.add(k);
        }
      }
      scores.specs = cells ? filled / cells : 0;
      if (missingSpecs.size) missing.push(`specs: ${[...missingSpecs].map((k) => SPEC_LABEL[k]).join(", ")}`);

      // Colours: has colours, every colour has an OEM code, every colour has a photo.
      if (rule.colours) {
        if (!m.colours.length) {
          scores.colours = 0;
          missing.push("no colours");
        } else {
          const coded = m.colours.filter((c) => colourCodes.get(c.id)).length;
          const pictured = m.colours.filter((c) => c.imageUrl || c._count.media > 0).length;
          scores.colours = avg([1, coded / m.colours.length, pictured / m.colours.length]);
          if (pictured < m.colours.length) missing.push(`${plural(m.colours.length - pictured, "colour")} without photo`);
          if (coded < m.colours.length) missing.push(`${plural(m.colours.length - coded, "colour")} without OEM code`);
          flags.colourNoPhoto = pictured < m.colours.length;
          flags.colourNoCode = coded < m.colours.length;
        }
        flags.noColours = !m.colours.length;
      }
    }

    const applicable = CATEGORIES.filter((c) => scores[c] !== undefined);
    rows.push({
      type,
      status: upcoming ? "UPCOMING" : "LIVE",
      brand: m.brand.name,
      name: m.name,
      url: `${brandUrl(type, m.brand.slug)}/${m.slug}`,
      variants: m.variants.length,
      photosExt: ext,
      photosInt: int,
      colours: m.colours.length,
      scores,
      score: avg(applicable.map((c) => scores[c]!)),
      missing,
      missingSpecs,
      flags,
    });
  }
  return { rows, variants: models.reduce((n, m) => n + m.variants.length, 0) };
}

const catAvg = (c: Category, set: Row[]) => avg(set.filter((r) => r.scores[c] !== undefined).map((r) => r.scores[c]!));
const cellOf = (r: Row, c: Category) => (r.scores[c] === undefined ? "–" : pct(r.scores[c]!));
const today = () => new Date().toISOString().slice(0, 10);

function writeTypeReport(type: VehicleType, rows: Row[], totalVariants: number) {
  const rule = RULES[type];
  const { noun, nouns } = rule;
  const live = rows.filter((r) => r.status === "LIVE");
  const upcoming = rows.filter((r) => r.status === "UPCOMING");
  const count = (f: (r: Row) => boolean) => live.filter(f).length;
  const cats = CATEGORIES.filter((c) => rows.some((r) => r.scores[c] !== undefined));

  const md: string[] = [];
  md.push(`# ${cap(noun)} catalogue: completeness report`, "");
  md.push(
    `Generated ${today()} from the database by \`npm run report:catalogue\` ([scripts/vehicle-completeness-report.ts](../scripts/vehicle-completeness-report.ts)). Summary of all types: [catalogue-quality.md](catalogue-quality.md).`,
    "",
    `Live ${nouns}: ${live.length}. Upcoming ${nouns}: ${upcoming.length}. Published variants: ${totalVariants}.`,
    "",
    `**Overall quality score: ${pct(avg(rows.map((r) => r.score)))}** (live ${pct(avg(live.map((r) => r.score)))}, upcoming ${pct(avg(upcoming.map((r) => r.score)))}).`,
    "",
  );

  md.push("## How the score works", "");
  md.push(
    `Each ${noun} is scored only on fields that apply to it, then the categories are averaged:`,
    "",
    `| Category | Live ${noun} | Upcoming ${noun} |`,
    "|---|---|---|",
    "| Variants | share of variants with real names (not Base/Top/Standard) | – |",
    `| Specs | share of filled spec fields across variants. Fuel engine: ${rule.specs.ice.map((k) => SPEC_LABEL[k]).join(", ")}. EV: ${rule.specs.ev.map((k) => SPEC_LABEL[k]).join(", ")} | – |`,
    rule.colours ? "| Colours | average of: has colours, share with OEM code, share with a photo | – |" : "| Colours | not scored | – |",
    rule.minInterior
      ? `| Photos | average of exterior (target ${rule.minExterior}) and interior (target ${rule.minInterior}) coverage | at least 1 exterior photo |`
      : `| Photos | exterior photos (target ${rule.minExterior}) | at least 1 exterior photo |`,
    "| Price | share of variants with an ex-showroom price | expected price set |",
    "| Source | average of: model has source + verified date, share of variants verified | model has source + verified date |",
    "",
  );

  md.push("## Category scores", "", "| Category | Score |", "|---|---|");
  for (const c of cats) md.push(`| ${c} | ${pct(catAvg(c, rows))} |`);
  md.push("");

  md.push(`## Live ${nouns}: gaps`, "", `| Gap | ${cap(nouns)} |`, "|---|---|");
  const specKeys = [...new Set([...rule.specs.ice, ...rule.specs.ev])];
  const gaps: [string, number][] = [
    ["NO PHOTOS", count((r) => r.flags.noPhotos)],
    [`fewer than ${rule.minExterior} exterior photos`, count((r) => r.flags.lowExterior)],
    ...(rule.minInterior ? [[`fewer than ${rule.minInterior} interior photos`, count((r) => r.flags.lowInterior)] as [string, number]] : []),
    ...(rule.colours
      ? ([
          ["no colours", count((r) => r.flags.noColours)],
          ["colours without photo", count((r) => r.flags.colourNoPhoto)],
          ["colours without OEM code", count((r) => r.flags.colourNoCode)],
        ] as [string, number][])
      : []),
    ["placeholder variant names (Base/Top/Standard)", count((r) => r.flags.generic)],
    ["only 1 variant (check if more are sold)", count((r) => r.flags.singleVariant)],
    ["variants without price", count((r) => r.flags.price)],
    ["not fully source-verified", count((r) => r.flags.unverified)],
    ...specKeys.map((k) => [`missing spec: ${SPEC_LABEL[k]}`, count((r) => r.missingSpecs.has(k))] as [string, number]),
  ];
  for (const [label, n] of gaps.sort((a, b) => b[1] - a[1])) md.push(`| ${label} | ${n} |`);
  md.push("");

  md.push("## Brands", "", `| Brand | ${cap(nouns)} | Score | ${cats.map(cap).join(" | ")} |`, `|---|---|---|${cats.map(() => "---|").join("")}`);
  for (const { b, set, score } of byBrand(rows))
    md.push(`| ${b} | ${set.length} | **${pct(score)}** | ${cats.map((c) => pct(catAvg(c, set))).join(" | ")} |`);
  md.push("");

  const complete = rows.filter((r) => r.score >= 0.9999);
  md.push(`## Complete ${nouns} (100%)`, "", complete.length ? complete.map((r) => `${r.brand} ${r.name}`).join(", ") : "None yet.", "");

  for (const [title, set] of [[`Live ${nouns}`, live], [`Upcoming ${nouns}`, upcoming]] as const) {
    if (!set.length) continue;
    md.push(`## ${title}`, "");
    md.push(`| Brand | ${cap(noun)} | Score | ${cats.map((c) => cap(c)).join(" | ")} | Photos (ext/int) | Colours | Variants | Missing |`);
    md.push(`|---|---|---|${cats.map(() => "---|").join("")}---|---|---|---|`);
    for (const r of set)
      md.push(
        `| ${r.brand} | [${r.name}](${r.url}) | **${pct(r.score)}** | ${cats.map((c) => cellOf(r, c)).join(" | ")} | ${r.photosExt}/${r.photosInt} | ${r.colours} | ${r.variants} | ${r.missing.join("; ") || "–"} |`,
      );
    md.push("");
  }

  const header = ["status", "brand", noun, "url", "score", ...CATEGORIES.map((c) => `${c}_score`), "photos_exterior", "photos_interior", "colours", "variants", "missing"];
  const lines = [header.join(",")];
  for (const r of rows)
    lines.push(
      [
        r.status, r.brand, r.name, r.url, Math.round(r.score * 100),
        ...CATEGORIES.map((c) => (r.scores[c] === undefined ? "" : Math.round(r.scores[c]! * 100))),
        r.photosExt, r.photosInt, r.colours, r.variants, r.missing.join("; "),
      ].map(csv).join(","),
    );

  const docs = path.join(process.cwd(), "docs");
  writeFileSync(path.join(docs, `${rule.file}.md`), md.join("\n"));
  writeFileSync(path.join(docs, `${rule.file}.csv`), lines.join("\n") + "\n");
  console.log(`Wrote docs/${rule.file}.md and .csv: ${rows.length} ${nouns}, overall ${pct(avg(rows.map((r) => r.score)))}`);
}

function byBrand(rows: Row[]) {
  return [...new Set(rows.map((r) => r.brand))]
    .map((b) => ({ b, set: rows.filter((r) => r.brand === b) }))
    .map((x) => ({ ...x, score: avg(x.set.map((r) => r.score)) }))
    .sort((a, b) => a.score - b.score || a.b.localeCompare(b.b));
}

function writeSummary(rows: Row[]) {
  const md: string[] = [];
  md.push("# Catalogue quality: all vehicle types", "");
  md.push(`Generated ${today()} by \`npm run report:catalogue\`. Each type's checklist and the full per-vehicle lists are in the linked reports.`, "");
  md.push(`**Overall quality score: ${pct(avg(rows.map((r) => r.score)))}** across ${rows.length} live and upcoming vehicles.`, "");

  md.push("## By type", "", `| Type | Live | Upcoming | Score | ${CATEGORIES.map(cap).join(" | ")} | Report |`, `|---|---|---|---|${CATEGORIES.map(() => "---|").join("")}---|`);
  for (const t of TYPES) {
    const set = rows.filter((r) => r.type === t);
    const rule = RULES[t];
    md.push(
      `| ${cap(rule.nouns)} | ${set.filter((r) => r.status === "LIVE").length} | ${set.filter((r) => r.status === "UPCOMING").length} | **${pct(avg(set.map((r) => r.score)))}** | ${CATEGORIES.map((c) => (set.some((r) => r.scores[c] !== undefined) ? pct(catAvg(c, set)) : "–")).join(" | ")} | [${rule.file}.md](${rule.file}.md) |`,
    );
  }
  md.push("");

  md.push("## Biggest gaps (live vehicles)", "", "| Gap | Cars | Bikes | Trucks | Autos |", "|---|---|---|---|---|");
  const n = (t: VehicleType, f: (r: Row) => boolean) => rows.filter((r) => r.type === t && r.status === "LIVE" && f(r)).length;
  const line = (label: string, f: (r: Row) => boolean) => md.push(`| ${label} | ${TYPES.map((t) => n(t, f)).join(" | ")} |`);
  line("NO PHOTOS", (r) => r.flags.noPhotos);
  line("too few exterior photos", (r) => r.flags.lowExterior);
  line("placeholder variant names", (r) => r.flags.generic);
  line("only 1 variant", (r) => r.flags.singleVariant);
  line("specs incomplete", (r) => r.missingSpecs.size > 0);
  line("no colours (cars and bikes)", (r) => r.flags.noColours);
  line("variants without price", (r) => r.flags.price);
  line("not fully source-verified", (r) => r.flags.unverified);
  md.push("");

  md.push("## Weakest brands (10 per type)", "");
  for (const t of TYPES) {
    const brands = byBrand(rows.filter((r) => r.type === t)).slice(0, 10);
    md.push(`**${cap(RULES[t].nouns)}:** ${brands.map((x) => `${x.b} ${pct(x.score)}`).join(", ") || "none"}`, "");
  }

  writeFileSync(path.join(process.cwd(), "docs", "catalogue-quality.md"), md.join("\n"));
  console.log(`Wrote docs/catalogue-quality.md: ${rows.length} vehicles, overall ${pct(avg(rows.map((r) => r.score)))}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
