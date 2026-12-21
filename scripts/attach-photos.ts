/**
 * Upload a reviewed, ordered set of photos for ONE model and link them with the right kind and colour.
 *
 *   npm run photos:attach -- <plan.json>            dry run
 *   npm run photos:attach -- <plan.json> --apply    upload + write (backup of the model's media first)
 *
 * plan.json:
 * { "brand": "Hyundai", "slug": "alcazar", "dir": "C:/.../photos",
 *   "photos": [ { "file": "front.avif", "kind": "OVERVIEW", "alt": "front three-quarter",
 *                 "colour": "Atlas White", "newColourHex": "#E2E2E3" } ] }
 * - photos are placed first, in plan order; existing photos keep their relative order after them;
 * - "colour" must match a colour of the model; with "newColourHex" a missing colour is created;
 * - a file already uploaded for this model (same plan key) is skipped on re-run.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { PrismaClient, type MediaKind } from "@prisma/client";
import { storageConfig, newContentPath, putObject, publicObjectUrl } from "@/lib/storage";
import { detectMediaType } from "@/lib/media-sniff";

type Photo = { file: string; kind: MediaKind; alt: string; colour?: string; newColourHex?: string };
type Plan = { brand: string; slug: string; dir: string; photos: Photo[] };

const KINDS = new Set(["OVERVIEW", "EXTERIOR", "INTERIOR", "INFOTAINMENT", "DASHBOARD", "SEATS", "BOOT", "ENGINE", "WHEELS"]);

(async () => {
  const [planFile, flag] = process.argv.slice(2);
  if (!planFile) throw new Error("Usage: photos:attach <plan.json> [--apply]");
  const apply = flag === "--apply";
  const plan: Plan = JSON.parse(readFileSync(planFile, "utf8"));
  if (plan.brand === "BMW") throw new Error("BMW is blocked.");
  const cfg = storageConfig();
  if (!cfg) throw new Error("Cloud storage isn't configured.");

  const p = new PrismaClient();
  try {
    const m = await p.model.findFirstOrThrow({
      where: { slug: plan.slug, brand: { name: plan.brand }, deletedAt: null },
      include: { colours: true, media: { orderBy: [{ order: "asc" }, { createdAt: "asc" }] } },
    });
    // validate everything before touching anything
    for (const ph of plan.photos) {
      if (!KINDS.has(ph.kind)) throw new Error(`${ph.file}: bad kind ${ph.kind}`);
      if (!existsSync(path.join(plan.dir, ph.file))) throw new Error(`${ph.file}: file not found`);
      const det = detectMediaType(readFileSync(path.join(plan.dir, ph.file)));
      if (!det || det.kind !== "image" || det.mime === "image/svg+xml") throw new Error(`${ph.file}: not a raster image`);
      if (ph.colour && !m.colours.some((c) => c.name === ph.colour) && !ph.newColourHex)
        throw new Error(`${ph.file}: colour "${ph.colour}" not on ${m.name} (add newColourHex to create it)`);
    }
    const newColours = [...new Set(plan.photos.filter((ph) => ph.colour && !m.colours.some((c) => c.name === ph.colour)).map((ph) => ph.colour!))];
    console.log(`${plan.brand} ${m.name}: ${m.media.length} existing photos, adding ${plan.photos.length}${newColours.length ? `, new colours: ${newColours.join(", ")}` : ""}`);
    for (const [i, ph] of plan.photos.entries()) console.log(`  ${String(i).padStart(2)} ${ph.kind.padEnd(9)} ${(ph.colour ?? "").padEnd(24)} ${ph.file}`);
    if (!apply) { console.log("\nDry run: nothing uploaded. Re-run with --apply."); return; }

    mkdirSync(path.join("data", "fixes", "backups"), { recursive: true });
    writeFileSync(path.join("data", "fixes", "backups", `${plan.slug}-media-${new Date().toISOString().replace(/[:.]/g, "-")}.json`), JSON.stringify({ media: m.media, colours: m.colours }, null, 1));

    const colourId = new Map(m.colours.map((c) => [c.name, c.id]));
    for (const name of newColours) {
      const hex = plan.photos.find((ph) => ph.colour === name)!.newColourHex!;
      colourId.set(name, (await p.colour.create({ data: { modelId: m.id, name, hex } })).id);
    }
    const logFile = planFile.replace(/\.json$/, "") + ".uploaded.json";
    const done: Record<string, string> = existsSync(logFile) ? JSON.parse(readFileSync(logFile, "utf8")) : {};
    const created: string[] = [];
    for (const ph of plan.photos) {
      // Key by model + full path: a reused plan file with the same file name must not reuse another photo's upload.
      const logKey = `${plan.slug}:${path.resolve(plan.dir, ph.file)}`;
      let url = done[logKey];
      if (!url) {
        const buf = readFileSync(path.join(plan.dir, ph.file));
        const det = detectMediaType(buf)!;
        const obj = newContentPath(plan.slug.replace(/[^a-z0-9]/g, ""), det.ext);
        const res = await putObject(cfg, obj, buf, det.mime);
        if (!res.ok) throw new Error(`Upload failed for ${ph.file}: ${res.status} ${await res.text()}`);
        url = publicObjectUrl(cfg, obj);
        done[logKey] = url;
        writeFileSync(logFile, JSON.stringify(done, null, 1));
      }
      if (m.media.some((x) => x.url === url)) continue;
      const media = await p.media.create({
        data: { modelId: m.id, kind: ph.kind, url, alt: `${plan.brand} ${m.name} ${ph.alt}`, colourId: ph.colour ? colourId.get(ph.colour)! : null, order: 0 },
      });
      created.push(media.id);
    }
    // final order: plan photos first, then the existing ones (an older OVERVIEW becomes EXTERIOR)
    let order = 0;
    for (const id of created) await p.media.update({ where: { id }, data: { order: order++ } });
    const hasNewOverview = plan.photos.some((ph) => ph.kind === "OVERVIEW");
    for (const x of m.media)
      await p.media.update({ where: { id: x.id }, data: { order: order++, ...(hasNewOverview && x.kind === "OVERVIEW" ? { kind: "EXTERIOR" } : {}) } });

    const after = await p.media.findMany({ where: { modelId: m.id }, orderBy: { order: "asc" }, include: { colour: { select: { name: true } } } });
    let bad = 0;
    for (const x of after) {
      if (!/^https?:\/\//.test(x.url)) continue; // site-relative files (public/) aren't fetchable here
      const r = await fetch(x.url, { method: "HEAD" });
      if (!r.ok) bad++;
    }
    console.log(`\nDone: ${created.length} photos linked, ${after.length} total, ${bad} broken links.`);
  } finally {
    await p.$disconnect();
  }
})().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
