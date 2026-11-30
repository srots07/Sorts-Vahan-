/**
 * Finish the Sorts Vahan data-pack upload:
 *  1. Attach local brand-logo files still missing on brands (placeholder pack logos).
 *  2. Activate every brand that has non-sample models.
 *  3. Publish all DRAFT pack models (LAUNCHED / UPCOMING from dataSource).
 *
 *   npx tsx --env-file=.env scripts/apply-pack-finish.ts
 *   npx tsx --env-file=.env scripts/apply-pack-finish.ts --apply
 */
import { existsSync } from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { revalidateCatalog } from "@/lib/catalog";
import { getUserPermissions } from "@/lib/rbac";
import { PACK_TAG } from "@/modules/catalog/pack-meta";
import { LISTING_PATHS, publishModels } from "@/modules/catalog/publish";

const apply = process.argv.includes("--apply");
const prisma = new PrismaClient();

function logoFor(slug: string, type: "CAR" | "BIKE" | "BOTH"): string | null {
  const publicDir = path.join(process.cwd(), "public");
  const dirs = type === "CAR" ? ["cars"] : type === "BIKE" ? ["bikes"] : ["cars", "bikes"];
  const aliases = [slug, slug.replace(/-bikes$/, ""), slug === "hero" ? "hero-motocorp" : ""].filter(Boolean);
  for (const d of dirs) {
    for (const a of aliases) {
      for (const ext of [".png", ".svg", ".webp", ".jpg"]) {
        const rel = path.join("brand-logos", d, `${a}${ext}`);
        if (existsSync(path.join(publicDir, rel))) return `/${rel.replace(/\\/g, "/")}`;
      }
    }
  }
  return null;
}

async function main() {
  const adminEmail = "admin@gaadihub.in";
  const admin = await prisma.user.findUnique({ where: { email: adminEmail }, select: { id: true, email: true } });
  if (!admin) throw new Error(`Missing admin ${adminEmail}`);
  if (!(await getUserPermissions(admin.id)).includes("vehicles.publish")) {
    throw new Error(`${adminEmail} lacks vehicles.publish — run: npm run rbac:seed`);
  }

  const brands = await prisma.brand.findMany({
    select: { id: true, slug: true, type: true, logo: true, isActive: true, _count: { select: { models: { where: { deletedAt: null, isSample: false } } } } },
  });

  const logoUpdates: Array<{ id: string; slug: string; logo: string }> = [];
  for (const b of brands) {
    if (!b.logo.includes("ui-avatars") && !b.logo.startsWith("http")) continue;
    const file = logoFor(b.slug, b.type);
    if (file && file !== b.logo) logoUpdates.push({ id: b.id, slug: b.slug, logo: file });
  }

  const activate = brands.filter((b) => !b.isActive && b._count.models > 0);

  const drafts = await prisma.model.findMany({
    where: { deletedAt: null, isSample: false, status: "DRAFT", dataSource: { startsWith: PACK_TAG } },
    select: { id: true },
  });

  console.log(`Logos to attach : ${logoUpdates.length}`);
  console.log(`Brands to activate: ${activate.length}`);
  console.log(`Drafts to publish : ${drafts.length}`);

  if (!apply) {
    console.log("\nDry run — nothing written. Re-run with --apply.");
    return;
  }

  if (logoUpdates.length) {
    await prisma.$transaction(logoUpdates.map((u) => prisma.brand.update({ where: { id: u.id }, data: { logo: u.logo } })));
    console.log(`✓ logos attached: ${logoUpdates.map((u) => u.slug).join(", ")}`);
  }

  if (activate.length) {
    await prisma.brand.updateMany({ where: { id: { in: activate.map((b) => b.id) } }, data: { isActive: true } });
    console.log(`✓ brands activated: ${activate.length}`);
  }

  if (drafts.length) {
    const r = await publishModels(prisma, {
      ids: drafts.map((d) => d.id),
      userId: admin.id,
      userAgent: "cli:scripts/apply-pack-finish.ts",
    });
    console.log(`✓ published ${r.published} (launched ${r.launched}, upcoming ${r.upcoming})`);
    if (r.skipped.length) console.log(`  skipped ${r.skipped.length}`);
  }

  // Bust listing caches so the site picks this up immediately.
  try {
    const { revalidatePath, revalidateTag } = await import("next/cache");
    for (const p of LISTING_PATHS) revalidatePath(p);
    revalidateTag("catalog", { expire: 0 });
  } catch {
    // CLI outside Next runtime — fall back to catalog helper if available.
    try {
      await revalidateCatalog();
    } catch {
      console.log("! cache revalidate skipped (run outside next); public pages refresh within ~5 min");
    }
  }

  console.log("Done.");
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
