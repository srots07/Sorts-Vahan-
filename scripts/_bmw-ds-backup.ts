import { PrismaClient } from "@prisma/client";
import { writeFileSync } from "node:fs";
const p = new PrismaClient();
(async()=>{ const host=(process.env.DATABASE_URL||"").split("@")[1]?.split(".")[0]??""; if(!host.startsWith(process.env.DEV_DATABASE_ENDPOINT!)) throw new Error("not dev");
 const rows = await p.model.findMany({ where:{ brand:{ slug:"bmw" }, type:"CAR" }, select:{ id:true, slug:true, name:true, dataSource:true, lastVerifiedAt:true, updatedAt:true }, orderBy:{ name:"asc" } });
 writeFileSync(process.argv[2], JSON.stringify({ takenAt:new Date().toISOString(), host, rows }, null, 1));
 console.log(rows.length, "BMW models backed up; latest updatedAt:", rows.map(r=>r.updatedAt).sort((a,b)=>+b-+a)[0].toISOString()); await p.$disconnect(); })();
