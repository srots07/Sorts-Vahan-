import type { Prisma } from "@prisma/client";

/**
 * Trims a discontinued model down to what its page still needs: one photo plus its variants
 * (so the page can show the last ex-showroom price and specs). Extra photos, colours, FAQs and
 * pros/cons are deleted. Safe to run more than once.
 */
export async function pruneDiscontinuedModel(tx: Prisma.TransactionClient, modelId: string) {
  const keep = await tx.media.findFirst({
    where: { modelId, kind: { not: "VIDEO" } },
    orderBy: [{ kind: "asc" }, { order: "asc" }], // OVERVIEW sorts first in the MediaKind enum
    select: { id: true },
  });
  if (keep) await tx.media.update({ where: { id: keep.id }, data: { kind: "OVERVIEW", order: 0, colourId: null } });
  const media = await tx.media.deleteMany({ where: { modelId, ...(keep ? { id: { not: keep.id } } : {}) } });
  const colours = await tx.colour.deleteMany({ where: { modelId } });
  const faqs = await tx.fAQ.deleteMany({ where: { modelId } });
  await tx.model.update({ where: { id: modelId }, data: { pros: [], cons: [], spin360Frames: [] } });
  return { keptPhoto: !!keep, media: media.count, colours: colours.count, faqs: faqs.count };
}
