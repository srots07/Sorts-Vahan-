// Audi placeholder variant names -> CarDekho names (read 2026-12-18). DEV ONLY. --apply to write.
import { PrismaClient } from "@prisma/client";
const p = new PrismaClient();
const APPLY = process.argv.includes("--apply");
const CUTOFF = new Date("2026-12-18T16:15:00Z");
const R = [
  { slug:"q3-sportback", from:"Standard", to:"40 TFSI Quattro", price:5425000 },
  { slug:"q5", from:"Standard", to:"Premium Plus", price:6555000 },
  { slug:"q8", from:"Standard", to:"Quattro", price:11300000 },
  { slug:"rs-q8", from:"Standard", to:"Performance", price:23400000 },
  { slug:"sq8", from:"Standard", to:"V8 TFSI", price:18100000 },
];
(async () => {
  const host = (process.env.DATABASE_URL||"").split("@")[1]?.split(".")[0] ?? "";
  if (!host.startsWith(process.env.DEV_DATABASE_ENDPOINT!)) throw new Error("refusing: not dev DB ("+host+")");
  for (const r of R) {
    const m = await p.model.findUnique({ where:{ slug:r.slug }, include:{ variants:true } });
    if (!m) { console.log("MISSING", r.slug); continue; }
    if ([m.updatedAt, ...m.variants.map(v=>v.updatedAt)].some(d=>d>CUTOFF)) { console.log("SKIP (edited since 16:15)", r.slug); continue; }
    const v = m.variants.find(x=>x.name===r.from);
    if (!v) { console.log("no variant", r.from, "in", r.slug); continue; }
    if (v.exShowroomPrice !== r.price) { console.log("SKIP price mismatch", r.slug, v.exShowroomPrice, "vs", r.price); continue; }
    console.log(`${r.slug}: "${r.from}" -> "${r.to}" (₹${r.price} matches)`);
    if (APPLY) await p.$transaction([
      p.variant.update({ where:{ id:v.id }, data:{ name:r.to } }),
      p.model.update({ where:{ id:m.id }, data:{ dataSource:`CarDekho https://www.cardekho.com/audi/${r.slug} + /specs (read 2026-12-18)`, lastVerifiedAt:new Date() } }),
    ]);
  }
  console.log(APPLY ? "APPLIED" : "DRY RUN");
  await p.$disconnect();
})();
