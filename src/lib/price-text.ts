/**
 * Price sentences (generated FAQ answers and the "starting price" pro) are stored as text,
 * so they go stale when a price changes. Call this after any ex-showroom price change.
 * Only the generated wording is touched; hand-written text is left alone.
 */
import type { Prisma } from "@prisma/client";

const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const short = (n: number) =>
  n >= 1e7 ? `₹${+(n / 1e7).toFixed(2)} crore` : n >= 1e5 ? `₹${+(n / 1e5).toFixed(2)} lakh` : rupees(n);

type PricedVariant = { name: string; exShowroomPrice: number };

/** `variants` must be sorted cheapest first and all priced. Returns the text unchanged when it is not a price sentence. */
export function rebuildPriceAnswer(answer: string, variants: PricedVariant[]): string {
  if (!variants.length) return answer;
  const lo = variants[0].exShowroomPrice;
  const hi = variants[variants.length - 1].exShowroomPrice;
  const priced = answer.match(/^(The .+? is priced at )₹.+?( \(ex-showroom\)\..*)$/);
  if (priced) return `${priced[1]}${lo === hi ? short(lo) : `${short(lo)} to ${short(hi)}`}${priced[2]}`;
  if (/^It comes in \d+ variants?: .*\(₹[\d,]+\)\.$/.test(answer)) {
    const list = variants.map((v) => `${v.name} (${rupees(v.exShowroomPrice)})`).join(", ");
    return `It comes in ${variants.length} variant${variants.length === 1 ? "" : "s"}: ${list}.`;
  }
  return answer;
}

export function rebuildPricePro(pro: string, variants: PricedVariant[]): string {
  if (!variants.length) return pro;
  return pro.replace(/^(Affordable starting price of )₹[\d,]+$/, `$1${rupees(variants[0].exShowroomPrice)}`);
}

export async function refreshPriceText(db: Prisma.TransactionClient, modelId: string): Promise<void> {
  const model = await db.model.findUnique({
    where: { id: modelId },
    select: {
      pros: true,
      faqs: { select: { id: true, answer: true } },
      variants: {
        where: { status: "PUBLISHED", exShowroomPrice: { gt: 0 } },
        orderBy: { exShowroomPrice: "asc" },
        select: { name: true, exShowroomPrice: true },
      },
    },
  });
  if (!model) return;
  for (const faq of model.faqs) {
    const answer = rebuildPriceAnswer(faq.answer, model.variants);
    if (answer !== faq.answer) await db.fAQ.update({ where: { id: faq.id }, data: { answer } });
  }
  const pros = model.pros.map((p) => rebuildPricePro(p, model.variants));
  if (pros.join("\n") !== model.pros.join("\n")) await db.model.update({ where: { id: modelId }, data: { pros } });
}
