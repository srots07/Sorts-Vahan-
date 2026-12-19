/**
 * Idempotent folder-based importer for Bike images.
 *
 * Usage:
 *   1. Place images in: public/bike-images/<model-slug>/<filename>.(jpg|jpeg|png|webp|avif)
 *      - Example: public/bike-images/ninja-300/1.jpg
 *      - Colour match: if filename stem matches a model colour (e.g. lime-green.jpg -> "Lime Green"),
 *        it links `colourId` to that colour swatch automatically.
 *   2. Run:
 *      npx tsx --env-file=.env scripts/import-bike-images.ts
 *      npx tsx --env-file=.env scripts/import-bike-images.ts --dry-run
 */
import fs from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const ROOT_DIR = path.join(process.cwd(), "public", "bike-images");
const IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif"]);

function normalizeKey(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  if (!fs.existsSync(ROOT_DIR)) {
    fs.mkdirSync(ROOT_DIR, { recursive: true });
    console.log(`Created ${ROOT_DIR}. Add folders named by bike slug and re-run.`);
    return;
  }

  const entries = fs.readdirSync(ROOT_DIR, { withFileTypes: true });
  const folders = entries.filter((e) => e.isDirectory()).map((e) => e.name);

  if (folders.length === 0) {
    console.log(`No bike folders found in ${ROOT_DIR}.`);
    return;
  }

  let modelsMatched = 0;
  let mediaAdded = 0;
  let mediaSkipped = 0;
  let colourLinked = 0;
  const unknownSlugs: string[] = [];

  for (const slug of folders) {
    const folderPath = path.join(ROOT_DIR, slug);
    const files = fs
      .readdirSync(folderPath, { withFileTypes: true })
      .filter((f) => f.isFile() && IMAGE_EXTS.has(path.extname(f.name).toLowerCase()))
      .map((f) => f.name)
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

    if (files.length === 0) continue;

    const model = await prisma.model.findUnique({
      where: { slug },
      include: {
        brand: { select: { name: true } },
        colours: { select: { id: true, name: true, imageUrl: true } },
        media: { select: { url: true, order: true } },
      },
    });

    if (!model || model.deletedAt) {
      unknownSlugs.push(slug);
      continue;
    }

    modelsMatched++;
    const colourMap = new Map<string, { id: string; name: string; imageUrl: string | null }>();
    for (const c of model.colours) {
      colourMap.set(normalizeKey(c.name), c);
    }

    const existingUrls = new Set(model.media.map((m) => m.url));
    let nextOrder = model.media.reduce((max, m) => Math.max(max, m.order), -1) + 1;

    for (const file of files) {
      const url = `/bike-images/${slug}/${file}`;
      if (existingUrls.has(url)) {
        mediaSkipped++;
        continue;
      }

      const stem = path.basename(file, path.extname(file));
      const matchedColour = colourMap.get(normalizeKey(stem));
      const alt = matchedColour
        ? `${model.brand.name} ${model.name} - ${matchedColour.name}`
        : `${model.brand.name} ${model.name}`;

      if (dryRun) {
        console.log(`[dry-run] + ${url}${matchedColour ? ` (colour: ${matchedColour.name})` : ""}`);
      } else {
        await prisma.media.create({
          data: {
            modelId: model.id,
            colourId: matchedColour?.id ?? null,
            kind: "EXTERIOR",
            url,
            alt,
            order: nextOrder,
          },
        });
        if (matchedColour && !matchedColour.imageUrl) {
          await prisma.colour.update({
            where: { id: matchedColour.id },
            data: { imageUrl: url },
          });
        }
      }

      existingUrls.add(url);
      nextOrder++;
      mediaAdded++;
      if (matchedColour) colourLinked++;
    }
  }

  console.log(`\nDone${dryRun ? " (dry-run)" : ""}:`);
  console.log(`  Models matched : ${modelsMatched}`);
  console.log(`  Images added   : ${mediaAdded} (${colourLinked} linked to colour swatches)`);
  console.log(`  Images skipped : ${mediaSkipped} (already attached)`);
  if (unknownSlugs.length > 0) {
    console.log(`  Unknown slugs  : ${unknownSlugs.join(", ")}`);
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
