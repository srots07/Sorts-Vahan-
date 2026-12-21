/**
 * Publish DRAFT models (Admin → Cars / Bikes → "Publish selected", or scripts/publish-models.ts).
 * Each model goes live with the status its data source listed (UPCOMING when the pack said so, else LAUNCHED).
 * Models that aren't DRAFT (already public, archived) or are deleted are skipped and reported.
 * Models without variants go live as "Price coming soon". One audit entry per published model.
 * Cache invalidation is the caller's job (the route revalidates; the CLI can't).
 */
import type { PrismaClient } from "@prisma/client";
import { packListedStatus } from "./pack-meta";

export type PublishCandidate = { id: string; name: string; status: string; deletedAt: Date | null; dataSource: string | null; brandName: string };
export type PublishPlan = {
  publish: Array<{ id: string; name: string; target: "LAUNCHED" | "UPCOMING" }>;
  skipped: Array<{ id: string; name: string | null; reason: string }>;
};

/** Pure: which of the requested ids get published, and as what. */
export function planPublish(ids: string[], rows: PublishCandidate[]): PublishPlan {
  const found = new Map(rows.map((r) => [r.id, r]));
  const plan: PublishPlan = { publish: [], skipped: [] };
  for (const id of new Set(ids)) {
    const m = found.get(id);
    const label = m ? `${m.brandName} ${m.name}` : null;
    if (!m) plan.skipped.push({ id, name: null, reason: "not found" });
    else if (m.deletedAt) plan.skipped.push({ id, name: label, reason: "deleted" });
    else if (m.status !== "DRAFT") plan.skipped.push({ id, name: label, reason: `already ${m.status}` });
    else plan.publish.push({ id, name: label!, target: packListedStatus(m.dataSource) ?? "LAUNCHED" });
  }
  return plan;
}

export type PublishResult = PublishPlan & {
  published: number;
  launched: number;
  upcoming: number;
  /** Brand listing segments to revalidate, e.g. "/tata-cars". */
  segments: string[];
};

export async function publishModels(
  prisma: PrismaClient,
  opts: { ids: string[]; userId: string; ipAddress?: string | null; userAgent?: string | null },
): Promise<PublishResult> {
  const rows = await prisma.model.findMany({
    where: { id: { in: [...new Set(opts.ids)] } },
    select: { id: true, name: true, type: true, status: true, deletedAt: true, dataSource: true, brand: { select: { name: true, slug: true } } },
  });
  const plan = planPublish(
    opts.ids,
    rows.map((r) => ({ id: r.id, name: r.name, status: r.status, deletedAt: r.deletedAt, dataSource: r.dataSource, brandName: r.brand.name })),
  );
  const idsFor = (s: "LAUNCHED" | "UPCOMING") => plan.publish.filter((m) => m.target === s).map((m) => m.id);

  if (plan.publish.length) {
    await prisma.$transaction(async (tx) => {
      // `status: "DRAFT"` in the WHERE as well: a model someone else published meanwhile is left alone.
      const launched = await tx.model.updateMany({ where: { id: { in: idsFor("LAUNCHED") }, status: "DRAFT", deletedAt: null }, data: { status: "LAUNCHED" } });
      const upcoming = await tx.model.updateMany({ where: { id: { in: idsFor("UPCOMING") }, status: "DRAFT", deletedAt: null }, data: { status: "UPCOMING" } });
      if (launched.count + upcoming.count !== plan.publish.length) throw new Error("Some models changed while publishing — refresh and try again.");
      await tx.auditLog.createMany({
        data: plan.publish.map((m) => ({
          userId: opts.userId,
          action: "MODEL_PUBLISH",
          entity: "Model",
          entityId: m.id,
          previousValue: { status: "DRAFT" },
          newValue: { status: m.target },
          ipAddress: opts.ipAddress ?? null,
          userAgent: opts.userAgent ?? null,
        })),
      });
    });
  }

  const published = new Set(plan.publish.map((m) => m.id));
  return {
    ...plan,
    published: plan.publish.length,
    launched: idsFor("LAUNCHED").length,
    upcoming: idsFor("UPCOMING").length,
    segments: [
      ...new Set(
        rows
          .filter((r) => published.has(r.id))
          .map((r) =>
            r.type === "CAR"
              ? `/${r.brand.slug}-cars`
              : r.type === "TRUCK"
                ? (r.brand.slug.endsWith("-trucks") ? `/${r.brand.slug}` : `/${r.brand.slug}-trucks`)
                : r.type === "AUTO"
                  ? `/${r.brand.slug}-autos`
                  : `/${r.brand.slug}-bikes`,
          ),
      ),
    ],
  };
}

/** Public pages that list models; revalidated after a publish. */
export const LISTING_PATHS = ["/", "/new-cars", "/new-bikes", "/new-trucks", "/new-autos", "/electric", "/scooters", "/upcoming-cars", "/upcoming-bikes", "/upcoming-trucks", "/upcoming-autos", "/new-buses", "/upcoming-buses", "/just-launched", "/search"];
