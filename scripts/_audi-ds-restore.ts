import { PrismaClient } from "@prisma/client";
const p = new PrismaClient();
(async()=>{ const host=(process.env.DATABASE_URL||"").split("@")[1]?.split(".")[0]??""; if(!host.startsWith(process.env.DEV_DATABASE_ENDPOINT!)) throw new Error("not dev");
 for (const slug of ["q3-sportback","q5","q8","rs-q8","sq8"]) { const m = await p.model.findUnique({ where:{ slug } }); if (!m?.dataSource?.startsWith("CarDekho")) continue;
  const ds = `Sorts Vahan data pack (Nov 2026); listed as LAUNCHED; fuel Petrol; variant name: ${m.dataSource}`;
  await p.model.update({ where:{ id:m.id }, data:{ dataSource: ds } }); console.log(slug, "->", ds); } await p.$disconnect(); })();
