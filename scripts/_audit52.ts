import { PrismaClient } from "@prisma/client";
const p = new PrismaClient();
const brands = ["aston-martin","audi","bmw","byd","bentley","citroen"];
(async () => {
  const host = (process.env.DATABASE_URL||"").split("@")[1]?.split(".")[0];
  if (!host?.startsWith(process.env.DEV_DATABASE_ENDPOINT!)) throw new Error("not dev: "+host);
  const ms = await p.model.findMany({ where: { brand: { slug: { in: brands } }, type: "CAR", deletedAt: null },
    include: { brand: true, variants: true, powertrains: true, colours: { include: { _count: { select: { media: true } } } }, _count: { select: { media: true } } },
    orderBy: [{ brand: { name: "asc" } }, { name: "asc" }] });
  const out = ms.map(m => ({ brand: m.brand.name, name: m.name, slug: m.slug, status: m.status, seating: m.seating, dims: m.dimensions, updated: m.updatedAt,
    latestVariantEdit: m.variants.reduce((a,v)=> v.updatedAt>a?v.updatedAt:a, new Date(0)),
    media: m._count.media, colours: m.colours.map(c=>[c.name,c.hex,c._count.media]),
    variants: m.variants.map(v=>({ name: v.name, fuel: v.fuel, tx: v.transmission, price: v.exShowroomPrice, specs: v.specs })),
    powertrains: m.powertrains.map(({id,modelId,createdAt,...r})=>r) }));
  console.log(JSON.stringify(out, null, 1));
  await p.$disconnect();
})();
