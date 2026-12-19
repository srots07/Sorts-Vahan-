// One-off: BMW variant/spec corrections from CarDekho (read 2026-12-18). DEV ONLY. Run with --apply to write.
import { PrismaClient } from "@prisma/client";
const p = new PrismaClient();
const APPLY = process.argv.includes("--apply");
const CD = "https://www.cardekho.com/bmw/";
type V = { match?: string; name: string; price?: number; fuel?: string; specs: Record<string, number | null> };
type C = { slug: string; src: string; seating?: number; dims?: Record<string, number>; variants?: V[] };
const C: C[] = [
 { slug:"2-series-gran-coupe", src:"2-series", seating:5, dims:{lengthMm:4546,widthMm:1800,heightMm:1445,wheelbaseMm:2670,bootLitres:430},
   variants:[{match:"Standard",name:"218 M Sport",price:4580000,specs:{powerBhp:154,mileageArai:16.35,zeroTo100s:8.6}},
             {name:"218 M Sport Pro",price:4890000,specs:{engineCc:1499,powerBhp:154,torqueNm:230,mileageArai:16.35,zeroTo100s:8.6}}]},
 { slug:"3-series", src:"3-series", seating:5, dims:{lengthMm:4709,widthMm:1827,heightMm:1442,wheelbaseMm:2651,bootLitres:480,kerbWeightKg:1745,groundClearanceMm:130},
   variants:[{match:"Standard",name:"M340i xDrive",price:7780000,specs:{powerBhp:368.78,mileageArai:13.02,zeroTo100s:4.4}}]},
 { slug:"3-series-lwb", src:"3-series-gran-limousine", seating:5, dims:{lengthMm:4823,widthMm:1827,heightMm:1441,bootLitres:480,kerbWeightKg:1640,groundClearanceMm:136},
   variants:[{match:"Standard",name:"330Li M Sport",specs:{mileageArai:15.39}}]},
 { slug:"4-series-convertible", src:"m440i", seating:4, dims:{lengthMm:4770,widthMm:1852,heightMm:1394,wheelbaseMm:2851,bootLitres:385,groundClearanceMm:126},
   variants:[{match:"Standard",name:"M440i xDrive Convertible",price:11100000,specs:{zeroTo100s:4.9}}]},
 { slug:"5-series-long-wheelbase", src:"5-series", seating:5, dims:{lengthMm:5165,widthMm:2156,heightMm:1518,wheelbaseMm:3105,bootLitres:500,groundClearanceMm:158},
   variants:[{match:"Standard",name:"530Li",price:7700000,specs:{mileageArai:15.7}}]},
 { slug:"7-series", src:"7-series", seating:5,
   variants:[{match:"Standard",name:"740",specs:{powerBhp:394,torqueNm:540,zeroTo100s:5.4}}]},
 { slug:"m2", src:"m2", seating:4, dims:{lengthMm:4587,widthMm:1887,heightMm:1395,wheelbaseMm:2747,bootLitres:390,kerbWeightKg:1700,groundClearanceMm:119},
   variants:[{match:"Standard",name:"M2 Coupe",price:10600000,specs:{mileageArai:10.19}},
             {name:"M2 CS",price:16600000,specs:{engineCc:2993,powerBhp:523,torqueNm:650,mileageArai:10.19,zeroTo100s:3.8}}]},
 { slug:"m4-cs", src:"m4-cs", seating:4, dims:{lengthMm:4794,widthMm:1887,heightMm:1393,wheelbaseMm:2857,groundClearanceMm:120},
   variants:[{match:"Standard",name:"M4 CS xDrive",price:17900000,specs:{powerBhp:543,mileageArai:9.7}}]},
 { slug:"m4-competition", src:"m4-competition", seating:4, dims:{lengthMm:4794,widthMm:1887,heightMm:1393,wheelbaseMm:2857,bootLitres:440,kerbWeightKg:1725,groundClearanceMm:120},
   variants:[{match:"Standard",name:"M4 Competition xDrive",price:16300000,specs:{powerBhp:503,mileageArai:9.7,zeroTo100s:3.5}}]},
 { slug:"m5", src:"m5", seating:5, dims:{lengthMm:4983,widthMm:1903,heightMm:1469,groundClearanceMm:115},
   variants:[{match:"Standard",name:"M5 xDrive",specs:{powerBhp:717,torqueNm:1000,mileageArai:49.75}}]},
 { slug:"m8-coupe-competition", src:"m8-coupe-competition", seating:5, dims:{lengthMm:4867,widthMm:2137,heightMm:1362,wheelbaseMm:3003,bootLitres:420,kerbWeightKg:1945,groundClearanceMm:130},
   variants:[{match:"Standard",name:"50 Jahre M Edition",specs:{powerBhp:616.87,mileageArai:8.7}}]},
 { slug:"x1", src:"x1", seating:5, dims:{lengthMm:4447,widthMm:1821,heightMm:1598,wheelbaseMm:2670,bootLitres:500},
   variants:[{match:"Standard",name:"sDrive18i M Sport",fuel:"Petrol",specs:{engineCc:1499,powerBhp:134.1,torqueNm:230,mileageArai:16.35,zeroTo100s:9.2,bootSpaceL:null}}]},
 { slug:"x1-long-wheelbase", src:"x1-lwb", seating:5, dims:{lengthMm:4616,widthMm:2104,heightMm:1641,wheelbaseMm:2800,bootLitres:540},
   variants:[{match:"Standard",name:"sDrive18Li M Sport",price:4990000,specs:{powerBhp:154.21,mileageArai:15.5,zeroTo100s:9.3}}]},
 { slug:"x3", src:"x3", seating:5, dims:{lengthMm:4708,widthMm:1891,heightMm:1676},
   variants:[{match:"Base",name:"xDrive20 M Sport",price:6990000,specs:{engineCc:1998,torqueNm:310,mileageArai:13.38,zeroTo100s:7.8}},
             {match:"Top",name:"xDrive20d M Sport",price:7820000,fuel:"Diesel",specs:{engineCc:1995,powerBhp:194,torqueNm:400,mileageArai:17.86,zeroTo100s:7.7}}]},
 { slug:"x5", src:"x5", seating:5, dims:{lengthMm:4922,widthMm:2004,heightMm:1745,wheelbaseMm:2975,bootLitres:645,kerbWeightKg:2170} },
 { slug:"x6", src:"x6", seating:5,
   variants:[{match:"Standard",name:"M60i xDrive",specs:{mileageArai:8.06}}]},
 { slug:"x7", src:"x7", seating:6, dims:{lengthMm:5181,widthMm:2000,heightMm:1835,wheelbaseMm:3105,bootLitres:750,groundClearanceMm:220},
   variants:[{match:"Base",name:"xDrive40i M Sport Signature",price:12600000,specs:{mileageArai:11.29}},
             {match:"Top",name:"xDrive40d M Sport",price:13900000,fuel:"Diesel",specs:{engineCc:2993,powerBhp:335.25,torqueNm:700,mileageArai:14.31,zeroTo100s:5.9}}]},
 { slug:"xm", src:"xm", seating:5, dims:{lengthMm:5155,widthMm:2000,heightMm:1745,wheelbaseMm:2651,bootLitres:390,kerbWeightKg:2785,groundClearanceMm:140},
   variants:[{match:"Standard",name:"xDrive",specs:{powerBhp:643.69,torqueNm:800}}]},
 { slug:"z4", src:"z4", seating:2, dims:{lengthMm:4324,widthMm:1864,heightMm:1304,wheelbaseMm:2740,bootLitres:281,kerbWeightKg:1610,groundClearanceMm:114},
   variants:[{match:"Base",name:"M40i",specs:{mileageArai:8.5}}]},
 { slug:"i4", src:"i4", seating:5, dims:{lengthMm:4783,widthMm:2073,heightMm:1448,wheelbaseMm:2540,bootLitres:470,kerbWeightKg:1920},
   variants:[{match:"Base",name:"eDrive35 M Sport",specs:{batteryKwh:70.2,rangeKm:483,torqueNm:null}},
             {match:"Top",name:"eDrive40 M Sport",specs:{batteryKwh:83.9,rangeKm:590,torqueNm:430,zeroTo100s:5.7}}]},
 { slug:"i5", src:"i5", seating:5, dims:{lengthMm:5060,widthMm:2156,heightMm:1505,wheelbaseMm:2995,bootLitres:490,groundClearanceMm:136},
   variants:[{match:"Standard",name:"M60 xDrive",specs:{powerBhp:592.73,torqueNm:795,rangeKm:516,batteryKwh:83.9}}]},
 { slug:"i5-long-wheelbase", src:"i5-lwb", seating:5, dims:{lengthMm:5175,widthMm:2156,heightMm:1520,wheelbaseMm:3105,bootLitres:490},
   variants:[{match:"Standard",name:"eDrive35L M Sport",fuel:"Electric",specs:{powerBhp:268,torqueNm:410,rangeKm:669,batteryKwh:81.6,zeroTo100s:6.7,gstRatePct:5}}]},
 { slug:"i7", src:"i7", seating:5,
   variants:[{match:"Base",name:"50 xDrive",specs:{powerBhp:449,torqueNm:660,rangeKm:728,batteryKwh:112.5,zeroTo100s:5.5}},
             {match:"Top",name:"M70 xDrive",specs:{powerBhp:671,torqueNm:1015,rangeKm:686,batteryKwh:112.5,zeroTo100s:3.8}}]},
 { slug:"ix", src:"ix", seating:5, dims:{lengthMm:4953,widthMm:2230,heightMm:1695,wheelbaseMm:3014,bootLitres:500,kerbWeightKg:2285,groundClearanceMm:202},
   variants:[{match:"Standard",name:"xDrive50",specs:{powerBhp:516.29,torqueNm:765,rangeKm:575,zeroTo100s:6.1}}]},
 { slug:"ix1-lwb", src:"ix1", seating:5, dims:{lengthMm:4616,widthMm:1845,heightMm:1612,wheelbaseMm:2800,bootLitres:490,groundClearanceMm:170},
   variants:[{match:"Standard",name:"iX1 LWB",specs:{powerBhp:204,rangeKm:531,batteryKwh:66.4,zeroTo100s:8.6}}]},
];
const CUTOFF = new Date("2026-12-18T11:31:00Z"); // last BMW edit seen in audit
(async () => {
  const host = (process.env.DATABASE_URL||"").split("@")[1]?.split(".")[0] ?? "";
  if (!host.startsWith(process.env.DEV_DATABASE_ENDPOINT!)) throw new Error("refusing: not dev DB ("+host+")");
  const now = new Date();
  for (const c of C) {
    const m = await p.model.findUnique({ where:{ slug:c.slug }, include:{ variants:true } });
    if (!m) { console.log("MISSING", c.slug); continue; }
    const touched = [m.updatedAt, ...m.variants.map(v=>v.updatedAt)].some(d=>d>CUTOFF);
    if (touched) { console.log("SKIP (edited by someone else since audit)", c.slug); continue; }
    const ops: any[] = [];
    const dims = { ...(m.dimensions as any ?? {}) };
    for (const [k,v] of Object.entries(c.dims ?? {})) if (dims[k] == null) dims[k] = v;
    ops.push(p.model.update({ where:{ id:m.id }, data:{ seating: m.seating ?? c.seating, dimensions: dims,
      dataSource: `CarDekho ${CD}${c.src} + /specs (read 2026-12-18)`, lastVerifiedAt: now } }));
    const list = c.variants ?? [];
    list.forEach((v, i) => {
      const ex = v.match ? m.variants.find(x=>x.name===v.match) : undefined;
      const rank = { trimRank:i+1, isBase:i===0, isTop:i===list.length-1 && list.length>1 };
      const fixed = Object.fromEntries(Object.entries(v.specs).filter(([,x])=>x!=null));
      if (ex) {
        const specs: any = { ...(ex.specs as any), ...fixed };
        for (const [k,x] of Object.entries(v.specs)) if (x==null) delete specs[k];
        if (v.fuel==="Electric") { delete specs.engineCc; delete specs.mileageArai; }
        console.log(`${c.slug}: "${ex.name}" -> "${v.name}"${v.price&&v.price!==ex.exShowroomPrice?` price ${ex.exShowroomPrice}->${v.price}`:""}${v.fuel&&v.fuel!==ex.fuel?` fuel ${ex.fuel}->${v.fuel}`:""}`);
        ops.push(p.variant.update({ where:{ id:ex.id }, data:{ name:v.name, fuel:v.fuel ?? ex.fuel, exShowroomPrice:v.price ?? ex.exShowroomPrice, specs, ...rank } }));
        if (v.price && v.price!==ex.exShowroomPrice) ops.push(p.priceHistory.create({ data:{ variantId:ex.id, oldPrice:ex.exShowroomPrice, newPrice:v.price, changedBy:"research:cardekho 2026-12-18" } }));
      } else if (v.match) { console.log(`${c.slug}: no variant named "${v.match}" — skipped`); }
      else {
        const tpl = m.variants[0];
        console.log(`${c.slug}: + "${v.name}" ${v.price}`);
        ops.push(p.variant.create({ data:{ modelId:m.id, name:v.name, fuel:v.fuel ?? tpl.fuel, transmission:tpl.transmission, exShowroomPrice:v.price!,
          specs:{ gstRatePct:(tpl.specs as any).gstRatePct, ...fixed }, features:tpl.features ?? {}, ...rank } }));
      }
    });
    if (APPLY) await p.$transaction(ops);
  }
  console.log(APPLY ? "APPLIED" : "DRY RUN (no writes)");
  await p.$disconnect();
})();
