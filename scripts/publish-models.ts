/**
 * Publish DRAFT models from the command line (same logic as Admin → Cars / Bikes → "Publish selected").
 *
 *   npm run publish:models -- --as admin@example.com tata/nexon hyundai/creta          # dry run (default)
 *   npm run publish:models -- --as admin@example.com tata/nexon hyundai/creta --apply
 *
 * Each argument is <brand-slug>/<model-slug>. --as names the admin the change is recorded under; that user
 * must hold the `vehicles.publish` permission (see `npm run rbac:seed`). Running servers pick the change up
 * when their catalogue cache refreshes (at most 5 minutes); the admin button invalidates it immediately.
 */
import { PrismaClient } from "@prisma/client";
import { getUserPermissions } from "../src/lib/rbac";
import { publishModels } from "../src/modules/catalog/publish";

async function main() {
  const args = process.argv.slice(2);
  const asIdx = args.indexOf("--as");
  const email = asIdx >= 0 ? args[asIdx + 1]?.toLowerCase() : undefined;
  const apply = args.includes("--apply");
  const refs = args.filter((a, i) => !a.startsWith("--") && i !== asIdx + 1);
  if (!email || refs.length === 0) throw new Error("usage: publish-models.ts --as <admin email> <brand/model>... [--apply]");

  const prisma = new PrismaClient();
  try {
    const user = await prisma.user.findUnique({ where: { email }, select: { id: true, email: true, status: true } });
    if (!user) throw new Error(`No user ${email}`);
    if (!(await getUserPermissions(user.id)).includes("vehicles.publish")) throw new Error(`${email} lacks the vehicles.publish permission (try: npm run rbac:seed)`);

    const ids: string[] = [];
    for (const ref of refs) {
      const [brandSlug, slug] = ref.split("/");
      const m = await prisma.model.findFirst({ where: { slug, brand: { slug: brandSlug } }, select: { id: true, name: true, status: true, deletedAt: true, variants: { select: { id: true }, take: 1 } } });
      if (!m) throw new Error(`Model not found: ${ref}`);
      console.log(`${ref.padEnd(32)} ${m.deletedAt ? "DELETED" : m.status.padEnd(9)} ${m.variants.length ? "priced" : "no variants → Price coming soon"}`);
      ids.push(m.id);
    }

    if (!apply) {
      console.log(`\nDry run: ${ids.length} model(s) checked. Re-run with --apply to publish.`);
      return;
    }
    const r = await publishModels(prisma, { ids, userId: user.id, userAgent: "cli:scripts/publish-models.ts" });
    console.log(`\nPublished ${r.published} (${r.launched} launched, ${r.upcoming} upcoming) as ${user.email}.`);
    for (const s of r.skipped) console.log(`  skipped ${s.name ?? s.id}: ${s.reason}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
