// Restore 5 BMW spec values overwritten by _bmw-fix.ts (2026-12-18). DEV ONLY.
import { PrismaClient } from "@prisma/client";
const p = new PrismaClient();
const R = [
  { slug:"2-series-gran-coupe", variant:"218 M Sport", key:"powerBhp", from:154, to:153.9 },
  { slug:"3-series", variant:"M340i xDrive", key:"powerBhp", from:368.78, to:368.9 },
  { slug:"m8-coupe-competition", variant:"50 Jahre M Edition", key:"powerBhp", from:616.87, to:616.4 },
  { slug:"ix1-lwb", variant:"iX1 LWB", key:"powerBhp", from:204, to:201.2 },
  { slug:"ix1-lwb", variant:"iX1 LWB", key:"batteryKwh", from:66.4, to:66.45 },
];
(async () => {
  const host = (process.env.DATABASE_URL||"").split("@")[1]?.split(".")[0] ?? "";
  if (!host.startsWith(process.env.DEV_DATABASE_ENDPOINT!)) throw new Error("refusing: not dev DB ("+host+")");
  const sys = await p.user.findFirst({ where:{ email:{ contains:"system", mode:"insensitive" } }, select:{ id:true, email:true } });
  console.log("audit user:", sys?.email ?? "none");
  for (const r of R) {
    const v = await p.variant.findFirst({ where:{ name:r.variant, model:{ slug:r.slug } } });
    if (!v) { console.log("NOT FOUND", r.slug, r.variant); continue; }
    const specs: any = v.specs;
    if (specs[r.key] !== r.from) { console.log(`SKIP ${r.slug} ${r.key}: is ${specs[r.key]}, expected ${r.from}`); continue; }
    const ops: any[] = [p.variant.update({ where:{ id:v.id }, data:{ specs:{ ...specs, [r.key]: r.to } } })];
    if (sys) ops.push(p.auditLog.create({ data:{ userId:sys.id, action:"spec.restore", entity:"Variant", entityId:v.id,
      previousValue:{ [r.key]: r.from }, newValue:{ [r.key]: r.to }, diff:{ reason:"Restore original value overwritten by research pass 2026-12-18 (fill-empty-only rule)", model:r.slug } } }));
    await p.$transaction(ops);
    console.log(`restored ${r.slug} / ${r.variant} ${r.key}: ${r.from} -> ${r.to}`);
  }
  await p.$disconnect();
})();
