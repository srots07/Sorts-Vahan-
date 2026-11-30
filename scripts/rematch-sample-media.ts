/**
 * Attach gallery photos from retired sample models (`*-sample`) onto the live
 * published pack models that share the same base slug.
 *
 *   npx tsx --env-file=.env scripts/rematch-sample-media.ts
 *   npx tsx --env-file=.env scripts/rematch-sample-media.ts --apply
 *
 * Skips known-dead Unsplash URLs. Does not overwrite media already on a live model.
 */
import { PrismaClient } from "@prisma/client";
import { revalidateCatalog } from "@/lib/catalog";

const BROKEN_URL_PARTS = ["photo-1549317661-bd82d83b72df"];
const apply = process.argv.includes("--apply");
const prisma = new PrismaClient();

function isBroken(url: string) {
  return BROKEN_URL_PARTS.some((p) => url.includes(p));
}

async function main() {
  const samples = await prisma.model.findMany({
    where: { isSample: true, media: { some: {} } },
    select: {
      id: true,
      slug: true,
      name: true,
      media: { select: { id: true, url: true, kind: true, alt: true, order: true, colourId: true } },
      colours: { select: { id: true, name: true, hex: true, hex2: true, imageUrl: true, priceDelta: true } },
    },
  });

  const live = await prisma.model.findMany({
    where: { isSample: false, deletedAt: null },
    select: {
      id: true,
      slug: true,
      name: true,
      _count: { select: { media: true, colours: true } },
    },
  });
  const liveBySlug = new Map(live.map((m) => [m.slug, m]));

  let mediaMoves = 0;
  let colourCreates = 0;
  let skippedBroken = 0;
  const plan: Array<{ from: string; to: string; media: number; colours: number }> = [];

  for (const s of samples) {
    const base = s.slug.replace(/-sample$/, "");
    const target = liveBySlug.get(base);
    if (!target) continue;
    if (target._count.media > 0) continue;

    const usable = s.media.filter((m) => !isBroken(m.url));
    skippedBroken += s.media.length - usable.length;
    const coloursToCopy =
      target._count.colours === 0
        ? s.colours.filter((c) => c.imageUrl && !isBroken(c.imageUrl))
        : [];

    if (!usable.length && !coloursToCopy.length) continue;
    plan.push({ from: s.slug, to: target.slug, media: usable.length, colours: coloursToCopy.length });

    if (!apply) {
      mediaMoves += usable.length;
      colourCreates += coloursToCopy.length;
      continue;
    }

    if (usable.length) {
      // Copy rows (keep samples intact for rollback).
      await prisma.media.createMany({
        data: usable.map((m) => ({
          modelId: target.id,
          kind: m.kind,
          url: m.url,
          alt: m.alt,
          order: m.order,
          colourId: null,
        })),
      });
      mediaMoves += usable.length;
    }

    for (const c of coloursToCopy) {
      await prisma.colour.create({
        data: {
          modelId: target.id,
          name: c.name,
          hex: c.hex,
          hex2: c.hex2,
          imageUrl: c.imageUrl,
          priceDelta: c.priceDelta,
        },
      });
      colourCreates += 1;
    }
  }

  console.log(`Models to fill : ${plan.length}`);
  console.log(`Media to copy  : ${mediaMoves}`);
  console.log(`Colours to copy: ${colourCreates}`);
  console.log(`Broken skipped : ${skippedBroken}`);
  console.log(plan.slice(0, 15).map((p) => `${p.from} → ${p.to} (${p.media} media, ${p.colours} colours)`).join("\n"));

  if (!apply) {
    console.log("\nDry run — nothing written. Re-run with --apply.");
    return;
  }

  try {
    revalidateCatalog();
  } catch {
    console.log("! catalog cache revalidate skipped outside Next runtime");
  }
  console.log("✓ done — hard-refresh listings to see photos (cache ≤ 5 min otherwise)");
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
