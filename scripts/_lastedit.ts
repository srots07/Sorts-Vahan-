import { PrismaClient } from "@prisma/client";
const p = new PrismaClient();
(async()=>{ for (const slug of ["aston-martin","audi"]) {
  const ms = await p.model.findMany({ where:{ brand:{ slug }, type:"CAR", deletedAt:null }, select:{ id:true, name:true, updatedAt:true, variants:{ select:{ updatedAt:true } }, colours:{ select:{ id:true } } } });
  const ids = ms.map(m=>m.id);
  const media = await p.media.aggregate({ where:{ modelId:{ in:ids } }, _max:{ createdAt:true }, _count:true });
  const latest = ms.flatMap(m=>[m.updatedAt,...m.variants.map(v=>v.updatedAt)]).sort((a,b)=>+b-+a)[0];
  console.log(slug, "| model/variant last edit:", latest.toISOString().slice(0,16), "| newest photo:", media._max.createdAt?.toISOString().slice(0,16), "| photos:", media._count, "| colours:", ms.reduce((n,m)=>n+m.colours.length,0));
} await p.$disconnect(); })();
