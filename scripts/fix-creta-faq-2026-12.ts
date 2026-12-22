/**
 * Rebuilds the Hyundai Creta FAQ answers from the live, PUBLISHED data (they were generated once from draft variants
 * and went stale: 11 variants / 4 colours / 113.4 bhp against 25 trims / 10 colours / 115 bhp).
 *   npx tsx --env-file=.env --tsconfig tsconfig.json scripts/fix-creta-faq-2026-12.ts [--apply]
 * Dry run by default. Backs up the old rows to data/fixes/backups/ before writing.
 */
import { PrismaClient } from "@prisma/client";
import { mkdirSync, writeFileSync } from "node:fs";
import { refreshPriceText } from "../src/lib/price-text";

const prisma = new PrismaClient();
const apply = process.argv.includes("--apply");

(async () => {
  const model = await prisma.model.findUnique({
    where: { slug: "creta" },
    select: {
      id: true, name: true, brand: { select: { name: true } },
      faqs: { orderBy: { order: "asc" } },
      colours: { select: { name: true }, orderBy: { name: "asc" } },
      variants: { where: { status: "PUBLISHED", exShowroomPrice: { gt: 0 } }, orderBy: { exShowroomPrice: "asc" }, select: { name: true, specs: true } },
    },
  });
  if (!model || !model.variants.length) throw new Error("Creta or its published variants not found");
  const base = model.variants[0].specs as Record<string, number | undefined>;
  const full = `${model.brand.name} ${model.name}`;
  const num = (n: number | undefined) => (n == null ? null : +Number(n).toFixed(1));
  const answers = new Map<string, string>();
  if (base.engineCc && base.powerBhp && base.torqueNm) answers.set("What is the engine capacity of", `The ${full} has a ${base.engineCc}cc engine producing ${num(base.powerBhp)} bhp and ${num(base.torqueNm)} Nm of torque (petrol base variant).`);
  if (base.mileageArai) answers.set("What is the mileage of", `The ${full} returns about ${num(base.mileageArai)} km/l. Actual mileage varies with driving style and traffic.`);
  if (base.kerbWeightKg) answers.set("What is the kerb weight of", `The ${full} weighs ${base.kerbWeightKg} kg (kerb).`);
  if (model.colours.length) answers.set("What colours is the", `It is available in ${model.colours.length} colours: ${model.colours.map((c) => c.name).join(", ")}.`);

  const updates = model.faqs
    .map((f) => {
      const key = [...answers.keys()].find((k) => f.question.startsWith(k));
      return key ? { id: f.id, question: f.question, from: f.answer, to: answers.get(key)! } : null;
    })
    .filter((u): u is NonNullable<typeof u> => !!u && u.from !== u.to);
  for (const u of updates) console.log(`\n${u.question}\n  - ${u.from}\n  + ${u.to}`);
  if (!apply) return console.log(`\nDry run: ${updates.length} generic answers + price/variant answers would change. Re-run with --apply.`);

  mkdirSync("data/fixes/backups", { recursive: true });
  const file = `data/fixes/backups/creta-faq-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
  writeFileSync(file, JSON.stringify(model.faqs, null, 2));
  console.log("backup:", file);
  await prisma.$transaction(async (tx) => {
    await refreshPriceText(tx, model.id);
    for (const u of updates) await tx.fAQ.update({ where: { id: u.id }, data: { answer: u.to } });
  });
  console.log("applied");
})().finally(() => prisma.$disconnect());
