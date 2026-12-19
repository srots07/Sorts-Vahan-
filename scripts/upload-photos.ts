/**
 * Upload brand logos and model photos from a folder on your computer to cloud storage,
 * and link them in the database. Safe to re-run: files already uploaded are skipped.
 *
 * Folder layout (names are matched loosely, case and spaces don't matter):
 *   <root>/<Brand name>/logo.png                 -> brand logo (logo.png / .webp / .svg / .jpg)
 *   <root>/<Brand name>/<Model name>/*.avif|jpg  -> model photos (sorted by file name; first = main photo)
 *   If a photo's file name contains a colour name (e.g. "racing-red-1.jpg"), it is linked to that colour.
 *
 * Run (dry run first, then --apply):
 *   npm run photos:upload -- "C:/Users/you/Downloads/bike image"
 *   npm run photos:upload -- "C:/Users/you/Downloads/bike image" --apply
 * Optional: --type CAR | BIKE | TRUCK | AUTO (limits model matching to that vehicle type)
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { PrismaClient, type VehicleType } from "@prisma/client";
import { storageConfig, newContentPath, putObject, publicObjectUrl } from "@/lib/storage";
import { detectMediaType, isSafeSvg } from "@/lib/media-sniff";

const p = new PrismaClient();
const IMG = /\.(avif|png|webp|jpe?g|svg)$/i;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

const args = process.argv.slice(2);
const root = args.find((a) => !a.startsWith("--") && !["CAR", "BIKE", "TRUCK", "AUTO"].includes(a));
const apply = args.includes("--apply");
const typeArg = args[args.indexOf("--type") + 1] as VehicleType | undefined;
const type = args.includes("--type") ? typeArg : undefined;

function images(dir: string) {
  return readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isFile() && IMG.test(d.name))
    .map((d) => d.name)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

/** Exact normalized name first, then "one contains the other"; ambiguous matches return null. */
function pick<T extends { name: string }>(items: T[], folder: string): T | null {
  const k = norm(folder);
  const exact = items.filter((i) => norm(i.name) === k);
  if (exact.length === 1) return exact[0];
  const loose = items.filter((i) => norm(i.name).includes(k) || k.includes(norm(i.name)));
  return loose.length === 1 ? loose[0] : null;
}

(async () => {
  if (!root || !existsSync(root)) throw new Error("Give the photo folder path, e.g. npm run photos:upload -- \"C:/.../bike image\"");
  const cfg = storageConfig();
  if (!cfg) throw new Error("Cloud storage isn't configured (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY / SUPABASE_STORAGE_BUCKET).");

  const logFile = path.join(root, ".uploaded.json");
  const done: Record<string, string> = existsSync(logFile) ? JSON.parse(readFileSync(logFile, "utf8")) : {};
  const save = () => writeFileSync(logFile, JSON.stringify(done, null, 1));

  async function upload(file: string, base: string) {
    const buf = readFileSync(file);
    const det = detectMediaType(buf);
    if (!det || det.kind !== "image") return null;
    if (det.mime === "image/svg+xml" && !isSafeSvg(buf.toString("utf8"))) return null;
    const obj = newContentPath(base, det.ext);
    const res = await putObject(cfg!, obj, buf, det.mime);
    if (!res.ok) throw new Error(`Upload failed for ${file}: ${res.status} ${await res.text()}`);
    return publicObjectUrl(cfg!, obj);
  }

  const brands = await p.brand.findMany({ select: { id: true, slug: true, name: true } });
  const unmatched: string[] = [];
  let logos = 0, photos = 0, coloured = 0;

  for (const bDir of readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory())) {
    const brandPath = path.join(root, bDir.name);
    const brand = pick(brands, bDir.name);
    if (!brand) { unmatched.push(`brand: ${bDir.name}`); continue; }

    // Brand logo
    const logo = images(brandPath).find((f) => /^logo\./i.test(f));
    if (logo && !done[`${bDir.name}/${logo}`]) {
      logos++;
      if (apply) {
        const url = await upload(path.join(brandPath, logo), `${brand.slug}-logo`);
        if (url) { await p.brand.update({ where: { id: brand.id }, data: { logo: url } }); done[`${bDir.name}/${logo}`] = url; save(); }
      }
    }

    const models = await p.model.findMany({
      where: { brandId: brand.id, deletedAt: null, ...(type ? { type } : {}) },
      select: { id: true, name: true, colours: { select: { id: true, name: true } }, _count: { select: { media: true } } },
    });
    for (const mDir of readdirSync(brandPath, { withFileTypes: true }).filter((d) => d.isDirectory())) {
      const model = pick(models, mDir.name);
      if (!model) { unmatched.push(`model: ${bDir.name}/${mDir.name}`); continue; }
      let order = model._count.media;
      for (const f of images(path.join(brandPath, mDir.name))) {
        const key = `${bDir.name}/${mDir.name}/${f}`;
        if (done[key]) continue;
        photos++;
        const colour = model.colours.find((c) => norm(f).includes(norm(c.name)));
        if (colour) coloured++;
        if (!apply) continue;
        const url = await upload(path.join(brandPath, mDir.name, f), norm(model.name) || "model");
        if (!url) continue;
        await p.media.create({
          data: { modelId: model.id, colourId: colour?.id ?? null, kind: order === 0 ? "OVERVIEW" : "EXTERIOR", url, alt: `${brand.name} ${model.name}`, order },
        });
        order++; done[key] = url; save();
      }
      console.log(`${brand.name} / ${model.name}: ok`);
    }
  }

  console.log(`\n${apply ? "Uploaded" : "Would upload"}: ${logos} logos, ${photos} photos (${coloured} matched to a colour by file name).`);
  if (unmatched.length) console.log(`\nNot matched (rename the folder to the brand/model name in the database):\n  ${unmatched.join("\n  ")}`);
  if (!apply) console.log("\nDry run only. Add --apply to upload.");
  await p.$disconnect();
})();
