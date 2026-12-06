import fs from "node:fs";
import path from "node:path";

const roots = [
  "src/app/new-cars/page.tsx",
  "src/app/new-bikes/page.tsx",
  "src/app/new-trucks/page.tsx",
  "src/app/new-autos/page.tsx",
  "src/app/scooters/page.tsx",
  "src/app/electric/page.tsx",
  "src/app/just-launched/page.tsx",
  "src/app/upcoming-cars/page.tsx",
  "src/app/upcoming-bikes/page.tsx",
  "src/app/upcoming-trucks/page.tsx",
  "src/app/upcoming-autos/page.tsx",
  "src/app/new-trucks/[category]/page.tsx",
  "src/app/new-autos/[category]/page.tsx",
  "src/app/[segment]/page.tsx",
];

for (const rel of roots) {
  const file = path.join(process.cwd(), rel);
  let s = fs.readFileSync(file, "utf8");
  const before = s;
  s = s.replace(/items, brands, inlineAd, currentCity/g, "items, brands, topAd, inlineAd, bottomAd, currentCity");
  s = s.replace(/inlineAd=\{inlineAd\}/g, "topAd={topAd}\n      inlineAd={inlineAd}\n      bottomAd={bottomAd}");
  if (s !== before) {
    fs.writeFileSync(file, s);
    console.log("patched", rel);
  } else {
    console.log("skip", rel);
  }
}
