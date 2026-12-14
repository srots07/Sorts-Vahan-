/**
 * Idempotent loader for popular Indian Commercial Trucks (from TrucksDekho / cardekho.com).
 * Safe to re-run against both dev and production databases.
 *
 *   npx tsx --env-file=.env scripts/load-trucks-data.ts
 */
import fs from "fs";
import path from "path";
import type { PrismaClient, VehicleType } from "@prisma/client";
import { addBrandType } from "./brand-types";

const TRUCK_LOGOS_DIR = path.join(process.cwd(), "public", "brand-logos", "trucks");

/** Slug → filename stem under public/brand-logos/trucks/ */
const TRUCK_LOGO_STEM: Record<string, string> = {
  "tata-trucks": "tata",
  "ashok-leyland": "ashok-leyland",
  eicher: "eicher",
  "mahindra-trucks": "mahindra",
  "force-motors-trucks": "force-motors",
  "toyota-trucks": "toyota",
  "maruti-trucks": "maruti-suzuki",
  bharatbenz: "bharatbenz",
  "sml-isuzu": "sml-isuzu",
  "volvo-trucks": "volvo",
  scania: "scania",
  man: "man",
  amw: "amw",
  montra: "montra",
  "i-board": "i-board",
  "evage-motors": "evage-motors",
  "eka-mobility": "eka-mobility",
  "omega-seiki-mobility": "omega-seiki-mobility",
  "ipl-tech": "ipl-tech",
  "blue-energy-motors": "blue-energy-motors",
  "isuzu-trucks": "isuzu",
  "kia-trucks": "kia-trucks",
  "hindustan-motors": "hindustan-motors",
  piaggio: "piaggio",
  "euler-motors": "euler-motors",
  altigreen: "altigreen",
  "bajaj-auto": "bajaj-auto",
  "atul-auto": "atul-auto",
  "kinetic-green": "kinetic-green",
  "yc-electric": "yc-electric",
  "daimler-india": "daimler-india",
  kamaz: "kamaz",
  hino: "hino",
  "ud-trucks": "ud-trucks",
  "jbm-auto": "jbm-auto",
  "switch-mobility": "switch-mobility",
  "olectra-greentech": "olectra-greentech",
  sany: "sany",
  "schwing-stetter": "schwing-stetter",
  "propel-industries": "propel-industries",
  "jupiter-electric": "jupiter-electric",
  hexall: "hexall",
  beml: "beml",
};

/**
 * Resolves a local truck logo PNG by brand slug (and optional display name).
 * Prefer this over DB `logo` so SVG placeholders never reach the All brands grid.
 */
export function resolveLocalTruckBrandLogo(slug: string, name?: string, withVersion = false): string | null {
  let files: string[];
  try {
    files = fs.readdirSync(TRUCK_LOGOS_DIR);
  } catch {
    return null;
  }

  const byStem = new Map<string, string>();
  for (const f of files) {
    if (!f.toLowerCase().endsWith(".png")) continue;
    byStem.set(path.basename(f, ".png").toLowerCase(), f);
  }

  const candidates = [
    TRUCK_LOGO_STEM[slug.toLowerCase()],
    slug.toLowerCase(),
    slug.toLowerCase().replace(/-trucks?$/, ""),
  ].filter(Boolean) as string[];

  if (name) {
    const norm = name
      .toLowerCase()
      .replace(/\b(commercial|trucks?|motors)\b/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    if (norm) candidates.push(norm);
  }

  for (const key of candidates) {
    const hit = byStem.get(key);
    if (!hit) continue;
    if (!withVersion) return `/brand-logos/trucks/${hit}`;
    try {
      const mtime = Math.floor(fs.statSync(path.join(TRUCK_LOGOS_DIR, hit)).mtimeMs / 1000);
      return `/brand-logos/trucks/${hit}?v=${mtime}`;
    } catch {
      return `/brand-logos/trucks/${hit}`;
    }
  }
  return null;
}

const TRUCK_BRANDS: Array<{
  name: string;
  slug: string;
  type: VehicleType;
  country: string;
  about: string;
  logo: string;
}> = [
  {
    name: "Tata",
    slug: "tata-trucks",
    type: "TRUCK",
    country: "India",
    about: "India's largest commercial vehicle manufacturer across SCV, LCV, ICV, and heavy-duty tippers.",
    logo: "/brand-logos/trucks/tata.png", // shared with cars/tata.png
  },
  {
    name: "Ashok Leyland",
    slug: "ashok-leyland",
    type: "TRUCK",
    country: "India",
    about: "Flagship Hinduja Group commercial vehicle brand known for Dost LCVs and Ecomet haulage trucks.",
    logo: "/brand-logos/trucks/ashok-leyland.png",
  },
  {
    name: "Eicher",
    slug: "eicher",
    type: "TRUCK",
    country: "India",
    about: "VE Commercial Vehicles brand delivering high fuel-efficiency Pro Series light and medium-duty trucks.",
    logo: "/brand-logos/trucks/eicher.png",
  },
  {
    name: "Mahindra",
    slug: "mahindra-trucks",
    type: "TRUCK",
    country: "India",
    about: "Leading Indian pickup and small commercial vehicle maker including Bolero Pik-Up, Jeeto, and Veero.",
    logo: "/brand-logos/trucks/mahindra.png?v=10",
  },
  {
    name: "Force Motors",
    slug: "force-motors-trucks",
    type: "TRUCK",
    country: "India",
    about: "Trax, Traveller, and commercial pickup / LCV specialist from Force Motors.",
    logo: "/brand-logos/trucks/force-motors.png", // shared with cars/force-motors.png
  },
  {
    name: "Toyota",
    slug: "toyota-trucks",
    type: "TRUCK",
    country: "Japan / India",
    about: "Hilux and commercial utility pickups known for durability and resale.",
    logo: "/brand-logos/trucks/toyota.png?v=5",
  },
  {
    name: "Maruti Suzuki",
    slug: "maruti-trucks",
    type: "TRUCK",
    country: "India",
    about: "Last-mile mini truck specialist offering the petrol & S-CNG Super Carry across India.",
    logo: "/brand-logos/trucks/maruti-suzuki.png", // shared with cars/maruti-suzuki.png
  },
  {
    name: "BharatBenz",
    slug: "bharatbenz",
    type: "TRUCK",
    country: "India (Daimler)",
    about: "Daimler India Commercial Vehicles brand built for heavy-duty haulage, mining tippers, and fleet reliability.",
    logo: "/brand-logos/trucks/bharatbenz.png?v=6",
  },
  {
    name: "SML Isuzu",
    slug: "sml-isuzu",
    type: "TRUCK",
    country: "India / Japan",
    about: "Commercial vehicle manufacturer known for light and medium-duty trucks, tippers, and buses.",
    logo: "/brand-logos/trucks/sml-isuzu.png?v=2",
  },
  {
    name: "Volvo Trucks",
    slug: "volvo-trucks",
    type: "TRUCK",
    country: "Sweden / India",
    about: "Global heavy-duty commercial truck leader renowned for mining tippers, pullers, and long-haul efficiency.",
    logo: "/brand-logos/trucks/volvo.png",
  },
  {
    name: "Scania",
    slug: "scania",
    type: "TRUCK",
    country: "Sweden / India",
    about: "Premium heavy-duty trucks and mining tippers engineered for high-payload performance and sustainability.",
    logo: "/brand-logos/trucks/scania.png?v=2",
  },
  {
    name: "MAN",
    slug: "man",
    type: "TRUCK",
    country: "Germany / India",
    about: "German commercial vehicle maker offering heavy-duty haulage trucks and construction tippers.",
    logo: "/brand-logos/trucks/man.png?v=2",
  },
  {
    name: "AMW",
    slug: "amw",
    type: "TRUCK",
    country: "India",
    about: "Asia MotorWorks commercial vehicle brand specializing in heavy-duty tippers, tractor-trailers, and haulage trucks.",
    logo: "/brand-logos/trucks/amw.png?v=2",
  },
  {
    name: "Montra",
    slug: "montra",
    type: "TRUCK",
    country: "India",
    about: "Murugappa Group EV brand offering electric heavy-duty trucks and last-mile cargo vehicles.",
    logo: "/brand-logos/trucks/montra.png?v=2",
  },
  {
    name: "I-BOARD",
    slug: "i-board",
    type: "TRUCK",
    country: "India",
    about: "Commercial electric mobility and heavy-duty EV truck manufacturer.",
    logo: "/brand-logos/trucks/i-board.png?v=2",
  },
  {
    name: "Evage Motors",
    slug: "evage-motors",
    type: "TRUCK",
    country: "India",
    about: "Indian electric commercial vehicle startup building modular EV delivery trucks.",
    logo: "/brand-logos/trucks/evage-motors.png",
  },
  {
    name: "EKA",
    slug: "eka-mobility",
    type: "TRUCK",
    country: "India",
    about: "Electric commercial vehicle manufacturer delivering zero-emission LCVs, SCVs, and electric buses.",
    logo: "/brand-logos/trucks/eka-mobility.png?v=2",
  },
  {
    name: "OSM",
    slug: "omega-seiki-mobility",
    type: "TRUCK",
    country: "India",
    about: "Omega Seiki Mobility electric commercial vehicle maker offering Rage+ cargo EVs and last-mile logistics trucks.",
    logo: "/brand-logos/trucks/omega-seiki-mobility.png?v=2",
  },
  {
    name: "IPL Tech",
    slug: "ipl-tech",
    type: "TRUCK",
    country: "India",
    about: "Indian electric heavy-duty commercial truck manufacturer (Rhino series).",
    logo: "/brand-logos/trucks/ipl-tech.png",
  },
  {
    name: "Blue Energy",
    slug: "blue-energy-motors",
    type: "TRUCK",
    country: "India",
    about: "Clean-energy heavy-duty truck manufacturer pioneering LNG and electric long-haul trucks in India.",
    logo: "/brand-logos/trucks/blue-energy-motors.png?v=2",
  },
  {
    name: "Isuzu",
    slug: "isuzu-trucks",
    type: "TRUCK",
    country: "Japan / India",
    about: "D-Max pickup and S-CAB commercial range for rugged payload and lifestyle utility.",
    logo: "/brand-logos/trucks/isuzu.png",
  },
  {
    name: "KIA",
    slug: "kia-trucks",
    type: "TRUCK",
    country: "South Korea",
    about: "Commercial pickup and light utility vehicle manufacturer.",
    logo: "/brand-logos/cars/kia.png",
  },
  {
    name: "Hindustan Motors",
    slug: "hindustan-motors",
    type: "TRUCK",
    country: "India",
    about: "Classic Indian automotive and light commercial pickup manufacturer.",
    logo: "/brand-logos/trucks/hindustan-motors.png?v=2",
  },
  {
    name: "Piaggio",
    slug: "piaggio",
    type: "TRUCK",
    country: "Italy / India",
    about: "Last-mile commercial cargo and mini-truck specialist with the Ape Xtra and Porter series.",
    logo: "/brand-logos/trucks/piaggio.png?v=2",
  },
  {
    name: "Euler Motors",
    slug: "euler-motors",
    type: "TRUCK",
    country: "India",
    about: "Indian electric commercial vehicle startup building high-payload EV cargo mini trucks.",
    logo: "/brand-logos/trucks/euler-motors.png?v=2",
  },
  {
    name: "Altigreen",
    slug: "altigreen",
    type: "TRUCK",
    country: "India",
    about: "Electric last-mile commercial vehicle manufacturer engineered for Indian road and payload conditions.",
    logo: "/brand-logos/trucks/altigreen.png?v=3",
  },
  {
    name: "Bajaj Auto",
    slug: "bajaj-auto",
    type: "TRUCK",
    country: "India",
    about: "Leading Indian three-wheeler and compact commercial cargo vehicle manufacturer.",
    logo: "/brand-logos/trucks/bajaj-auto.png?v=2",
  },
  {
    name: "Atul Auto",
    slug: "atul-auto",
    type: "TRUCK",
    country: "India",
    about: "Indian commercial three-wheeler and last-mile cargo mini-truck manufacturer.",
    logo: "/brand-logos/trucks/atul-auto.png?v=2",
  },
  {
    name: "Kinetic Green",
    slug: "kinetic-green",
    type: "TRUCK",
    country: "India",
    about: "Electric three-wheeler and compact cargo EV manufacturer.",
    logo: "/brand-logos/trucks/kinetic-green.png?v=2",
  },
  {
    name: "YC Electric",
    slug: "yc-electric",
    type: "TRUCK",
    country: "India",
    about: "Electric cargo and last-mile commercial vehicle manufacturer.",
    logo: "/brand-logos/trucks/yc-electric.png?v=2",
  },
  {
    name: "Daimler India",
    slug: "daimler-india",
    type: "TRUCK",
    country: "India / Germany",
    about: "Daimler India Commercial Vehicles (DICV) manufacturing heavy-duty trucks and tractor-trailers.",
    logo: "/brand-logos/trucks/daimler-india.png?v=2",
  },
  {
    name: "KamAZ",
    slug: "kamaz",
    type: "TRUCK",
    country: "Russia / India",
    about: "Heavy-duty off-road trucks, mining tippers, and tractor-trailers.",
    logo: "/brand-logos/trucks/kamaz.png?v=2",
  },
  {
    name: "Hino",
    slug: "hino",
    type: "TRUCK",
    country: "Japan",
    about: "Toyota Group commercial truck and heavy-duty diesel engine manufacturer.",
    logo: "/brand-logos/trucks/hino.png?v=2",
  },
  {
    name: "UD Trucks",
    slug: "ud-trucks",
    type: "TRUCK",
    country: "Japan",
    about: "Heavy-duty commercial trucks and logistics haulage vehicles.",
    logo: "/brand-logos/trucks/ud-trucks.png?v=2",
  },
  {
    name: "JBM Auto",
    slug: "jbm-auto",
    type: "TRUCK",
    country: "India",
    about: "Commercial EV and automotive systems manufacturer producing electric buses and commercial vehicles.",
    logo: "/brand-logos/trucks/jbm-auto.png?v=2",
  },
  {
    name: "Switch Mobility",
    slug: "switch-mobility",
    type: "TRUCK",
    country: "India / UK",
    about: "Hinduja Group electric commercial vehicle arm building zero-emission light commercial vehicles.",
    logo: "/brand-logos/trucks/switch-mobility.png?v=2",
  },
  {
    name: "Olectra Greentech",
    slug: "olectra-greentech",
    type: "TRUCK",
    country: "India",
    about: "Indian electric mobility manufacturer producing heavy-duty electric tippers and commercial EVs.",
    logo: "/brand-logos/trucks/olectra-greentech.png?v=2",
  },
  {
    name: "Sany",
    slug: "sany",
    type: "TRUCK",
    country: "China / India",
    about: "Heavy-duty mining tippers, construction trucks, and tractor-trailers.",
    logo: "/brand-logos/trucks/sany.png?v=2",
  },
  {
    name: "Schwing Stetter",
    slug: "schwing-stetter",
    type: "TRUCK",
    country: "Germany / India",
    about: "Concrete mixer trucks, tippers, and heavy construction commercial vehicles.",
    logo: "/brand-logos/trucks/schwing-stetter.png?v=2",
  },
  {
    name: "Propel Industries",
    slug: "propel-industries",
    type: "TRUCK",
    country: "India",
    about: "Indian manufacturer of electric heavy-duty mining and construction tipper trucks.",
    logo: "/brand-logos/trucks/propel-industries.png?v=2",
  },
  {
    name: "Jupiter Electric",
    slug: "jupiter-electric",
    type: "TRUCK",
    country: "India",
    about: "Jupiter Electric Mobility commercial EV trucks and tippers.",
    logo: "/brand-logos/trucks/jupiter-electric.png?v=2",
  },
  {
    name: "Hexall",
    slug: "hexall",
    type: "TRUCK",
    country: "India",
    about: "Electric commercial tipper and heavy-duty EV truck manufacturer.",
    logo: "/brand-logos/trucks/hexall.png?v=2",
  },
  {
    name: "BEML",
    slug: "beml",
    type: "TRUCK",
    country: "India",
    about: "Heavy-duty mining dumpers, defense trucks, and tractor-trailers.",
    logo: "/brand-logos/trucks/beml.png?v=2",
  },
];

type TruckSpec = {
  brandSlug: string;
  name: string;
  slug: string;
  bodyType: string;
  segment: string;
  popularity: number;
  expertScore: number;
  summary: string;
  pros: string[];
  cons: string[];
  verdict: string;
  specs: Record<string, string | number | boolean>;
  variants: Array<{
    name: string;
    fuel: string;
    transmission: string;
    exShowroomPrice: number;
    isBase?: boolean;
    isTop?: boolean;
  }>;
  colours: Array<{ name: string; hex: string }>;
};

const TRUCKS: TruckSpec[] = [
  {
    brandSlug: "tata-trucks",
    name: "Ace Gold",
    slug: "ace-gold",
    bodyType: "Mini Truck",
    segment: "SCV (Under 2T)",
    popularity: 95,
    expertScore: 8.8,
    summary: "India's iconic Chhota Hathi mini truck for last-mile urban delivery, available in Petrol, Diesel, and CNG.",
    pros: ["Unmatched resale value and service network", "Available in Petrol, Diesel & CNG", "Tight turning radius for narrow lanes"],
    cons: ["Basic cabin comfort", "Modest highway top speed"],
    verdict: "The safest all-round mini truck for urban logistics and first-time fleet owners.",
    specs: {
      gvwKg: 1835,
      payloadKg: 900,
      engineCc: 702,
      powerBhp: 22,
      torqueNm: 55,
      mileageArai: 21.4,
      wheelbaseMm: 2100,
      fuelTankLitres: 30,
      tyres: "4",
    },
    variants: [
      { name: "Petrol CX", fuel: "Petrol", transmission: "Manual", exShowroomPrice: 484000, isBase: true },
      { name: "Diesel", fuel: "Diesel", transmission: "Manual", exShowroomPrice: 615000 },
      { name: "CNG Plus", fuel: "CNG", transmission: "Manual", exShowroomPrice: 687000, isTop: true },
    ],
    colours: [
      { name: "Arctic White", hex: "#F8FAFC" },
      { name: "Blazing Red", hex: "#DC2626" },
    ],
  },
  {
    brandSlug: "tata-trucks",
    name: "Intra V30",
    slug: "intra-v30",
    bodyType: "Pickup Truck",
    segment: "SCV (2T - 3T)",
    popularity: 88,
    expertScore: 8.6,
    summary: "Modern compact pickup with 1,300 kg payload, Eco switch, and car-like cabin ergonomics.",
    pros: ["Strong 1,300 kg payload", "Comfortable walk-through cabin", "Low NVH levels"],
    cons: ["No CNG variant on V30", "Slightly stiffer rear ride when empty"],
    verdict: "Ideal step-up from a mini truck for inter-city FMCG and agri transport.",
    specs: {
      gvwKg: 2565,
      payloadKg: 1300,
      engineCc: 1496,
      powerBhp: 70,
      torqueNm: 140,
      mileageArai: 17.0,
      wheelbaseMm: 2450,
      fuelTankLitres: 35,
      tyres: "4",
    },
    variants: [
      { name: "CLB Non-AC", fuel: "Diesel", transmission: "Manual", exShowroomPrice: 766000, isBase: true },
      { name: "CLB AC", fuel: "Diesel", transmission: "Manual", exShowroomPrice: 849000, isTop: true },
    ],
    colours: [{ name: "Warm White", hex: "#F1F5F9" }],
  },
  {
    brandSlug: "tata-trucks",
    name: "407 Gold SFC",
    slug: "407-gold-sfc",
    bodyType: "Light Commercial (LCV)",
    segment: "LCV (3.5T - 5T)",
    popularity: 90,
    expertScore: 8.7,
    summary: "Legendary 4.65-tonne LCV workhorse trusted across India for heavy-duty regional cargo.",
    pros: ["Proven 4SPCR turbo-diesel durability", "High 2.25-tonne payload", "Easy parts availability nationwide"],
    cons: ["Semi-forward cabin feels dated", "No AMT option"],
    verdict: "The benchmark 4.6-tonne commercial truck for reliable regional goods movement.",
    specs: {
      gvwKg: 4650,
      payloadKg: 2250,
      engineCc: 2956,
      powerBhp: 100,
      torqueNm: 300,
      mileageArai: 10.5,
      wheelbaseMm: 2955,
      fuelTankLitres: 60,
      tyres: "4",
    },
    variants: [
      { name: "2955 CBC", fuel: "Diesel", transmission: "Manual", exShowroomPrice: 1108000, isBase: true },
      { name: "2955 High Deck", fuel: "Diesel", transmission: "Manual", exShowroomPrice: 1177000, isTop: true },
    ],
    colours: [{ name: "School Bus Yellow / White", hex: "#F59E0B" }],
  },
  {
    brandSlug: "tata-trucks",
    name: "709g LPT",
    slug: "709g-lpt",
    bodyType: "Intermediate Commercial (ICV)",
    segment: "ICV (7.5T)",
    popularity: 80,
    expertScore: 8.4,
    summary: "7.5-tonne CNG commercial truck offering low running costs for metro & state-permit logistics.",
    pros: ["Low CNG per-km cost", "Clean emissions for city entry", "Spacious LPT cabin"],
    cons: ["Longer refuelling stops on highways"],
    verdict: "A smart CNG ICV for fixed-route urban and industrial distribution.",
    specs: {
      gvwKg: 7490,
      payloadKg: 4100,
      engineCc: 3783,
      powerBhp: 85,
      torqueNm: 285,
      mileageArai: 8.5,
      wheelbaseMm: 3800,
      fuelTankLitres: 360,
      tyres: "6",
    },
    variants: [
      { name: "3800 CBC", fuel: "CNG", transmission: "Manual", exShowroomPrice: 1549000, isBase: true },
      { name: "3800 HSD", fuel: "CNG", transmission: "Manual", exShowroomPrice: 1642000, isTop: true },
    ],
    colours: [{ name: "Arctic White", hex: "#F8FAFC" }],
  },
  {
    brandSlug: "tata-trucks",
    name: "1512 LPT",
    slug: "1512-lpt",
    bodyType: "Medium Duty Truck",
    segment: "ICV (16T)",
    popularity: 84,
    expertScore: 8.5,
    summary: "16-tonne 6-wheeler haulage truck built for long-haul e-commerce, parcel, and industrial freight.",
    pros: ["10.5-tonne payload capacity", "Refined 3.3L NG diesel engine", "Strong chassis frame"],
    cons: ["Higher initial price than entry ICVs"],
    verdict: "Dependable 16T highway freight hauler with strong fleet economics.",
    specs: {
      gvwKg: 16020,
      payloadKg: 10500,
      engineCc: 3300,
      powerBhp: 125,
      torqueNm: 390,
      mileageArai: 6.5,
      wheelbaseMm: 4200,
      fuelTankLitres: 160,
      tyres: "6",
    },
    variants: [
      { name: "4200 CBC", fuel: "Diesel", transmission: "Manual", exShowroomPrice: 2364000, isBase: true },
      { name: "4830 HSD", fuel: "Diesel", transmission: "Manual", exShowroomPrice: 2618000, isTop: true },
    ],
    colours: [{ name: "Crimson White", hex: "#E2E8F0" }],
  },
  {
    brandSlug: "mahindra-trucks",
    name: "Jeeto",
    slug: "jeeto",
    bodyType: "Mini Truck",
    segment: "SCV (Under 2T)",
    popularity: 86,
    expertScore: 8.4,
    summary: "Compact, high-mileage mini truck tailored for intra-city deliveries with low operating costs.",
    pros: ["Excellent fuel efficiency", "Compact footprint for tight streets", "Low maintenance"],
    cons: ["Lower payload than Intra/Dost"],
    verdict: "Budget-friendly mini truck for high-mileage intra-city runs.",
    specs: {
      gvwKg: 1450,
      payloadKg: 700,
      engineCc: 670,
      powerBhp: 16,
      torqueNm: 38,
      mileageArai: 26.0,
      wheelbaseMm: 2250,
      fuelTankLitres: 20,
      tyres: "4",
    },
    variants: [
      { name: "Strong Diesel", fuel: "Diesel", transmission: "Manual", exShowroomPrice: 446000, isBase: true },
      { name: "Strong CNG", fuel: "CNG", transmission: "Manual", exShowroomPrice: 541000, isTop: true },
    ],
    colours: [{ name: "Diamond White", hex: "#F8FAFC" }],
  },
  {
    brandSlug: "mahindra-trucks",
    name: "Bolero Pik-Up",
    slug: "bolero-pik-up",
    bodyType: "Pickup Truck",
    segment: "SCV / Pickup (3T)",
    popularity: 96,
    expertScore: 9.0,
    summary: "India's #1 pickup truck with rugged 2.5L m2DiCR diesel engine, 1,300+ kg payload, and 4WD option.",
    pros: ["Bulletproof 2.5L diesel reliability", "Available in 2WD and 4WD", "Strong resale value"],
    cons: ["Utilitarian interior", "Heavy steering at parking speeds on base trim"],
    verdict: "The undisputed king of Indian pickups for rural and highway cargo.",
    specs: {
      gvwKg: 3120,
      payloadKg: 1300,
      engineCc: 2523,
      powerBhp: 75,
      torqueNm: 200,
      mileageArai: 14.3,
      wheelbaseMm: 3264,
      fuelTankLitres: 57,
      tyres: "4",
    },
    variants: [
      { name: "ExtraLong CBC", fuel: "Diesel", transmission: "Manual", exShowroomPrice: 956000, isBase: true },
      { name: "4WD ExtraStrong", fuel: "Diesel", transmission: "Manual", exShowroomPrice: 1048000, isTop: true },
    ],
    colours: [
      { name: "Diamond White", hex: "#F8FAFC" },
      { name: "Mist Silver", hex: "#CBD5E1" },
    ],
  },
  {
    brandSlug: "mahindra-trucks",
    name: "Veero",
    slug: "veero",
    bodyType: "Pickup Truck",
    segment: "SCV (3T)",
    popularity: 85,
    expertScore: 8.6,
    summary: "New-gen modular urban commercial pickup with 1,600 kg payload, 10.25-inch touchscreen option, and driver airbag.",
    pros: ["Modern cabin with safety features", "High 1,600 kg payload", "Diesel & Turbo-CNG options"],
    cons: ["Newer platform still scaling service parts"],
    verdict: "A modern, feature-rich pickup that raises cabin comfort in the 3T class.",
    specs: {
      gvwKg: 2999,
      payloadKg: 1600,
      engineCc: 1493,
      powerBhp: 80,
      torqueNm: 210,
      mileageArai: 18.4,
      wheelbaseMm: 2550,
      fuelTankLitres: 40,
      tyres: "4",
    },
    variants: [
      { name: "V2 Diesel", fuel: "Diesel", transmission: "Manual", exShowroomPrice: 782000, isBase: true },
      { name: "V6 Diesel AC", fuel: "Diesel", transmission: "Manual", exShowroomPrice: 945000, isTop: true },
    ],
    colours: [{ name: "Arctic White", hex: "#F8FAFC" }],
  },
  {
    brandSlug: "maruti-trucks",
    name: "Super Carry",
    slug: "super-carry",
    bodyType: "Mini Truck",
    segment: "SCV (Under 2T)",
    popularity: 89,
    expertScore: 8.7,
    summary: "Refined 1.2L 4-cylinder mini truck backed by Maruti Suzuki's vast service network.",
    pros: ["Smooth 4-cylinder 1.2L K-Series engine", "Huge Maruti Commercial service reach", "Strong S-CNG mileage"],
    cons: ["No diesel option", "1,620 kg GVW limits heavy loads"],
    verdict: "Best-in-class refinement and lowest hassle for Petrol & CNG last-mile operators.",
    specs: {
      gvwKg: 1620,
      payloadKg: 740,
      engineCc: 1197,
      powerBhp: 80,
      torqueNm: 104,
      mileageArai: 21.5,
      wheelbaseMm: 2110,
      fuelTankLitres: 30,
      tyres: "4",
    },
    variants: [
      { name: "Petrol Std", fuel: "Petrol", transmission: "Manual", exShowroomPrice: 506000, isBase: true },
      { name: "S-CNG", fuel: "CNG", transmission: "Manual", exShowroomPrice: 612000, isTop: true },
    ],
    colours: [{ name: "Superior White", hex: "#F8FAFC" }],
  },
  {
    brandSlug: "ashok-leyland",
    name: "Dost+",
    slug: "dost-plus",
    bodyType: "Pickup Truck",
    segment: "SCV / Pickup (2.8T)",
    popularity: 92,
    expertScore: 8.8,
    summary: "Popular 1.5-tonne payload LCV pickup with long loading bay, LSPV brakes, and strong torque.",
    pros: ["1,500 kg payload in compact footprint", "Car-like cabin ergonomics", "Reliable 1.5L i-GEN6 engine"],
    cons: ["No factory AC on base variant"],
    verdict: "Top competitor to Tata Intra and Mahindra pickups for urban & semi-urban cargo.",
    specs: {
      gvwKg: 2805,
      payloadKg: 1500,
      engineCc: 1478,
      powerBhp: 80,
      torqueNm: 190,
      mileageArai: 19.6,
      wheelbaseMm: 2510,
      fuelTankLitres: 40,
      tyres: "4",
    },
    variants: [
      { name: "LE", fuel: "Diesel", transmission: "Manual", exShowroomPrice: 825000, isBase: true },
      { name: "XL", fuel: "Diesel", transmission: "Manual", exShowroomPrice: 870000, isTop: true },
    ],
    colours: [
      { name: "White", hex: "#F8FAFC" },
      { name: "Irish Cream", hex: "#FEF3C7" },
    ],
  },
  {
    brandSlug: "ashok-leyland",
    name: "Ecomet 1615 HE",
    slug: "ecomet-1615-he",
    bodyType: "Medium Duty Truck",
    segment: "ICV (16T)",
    popularity: 82,
    expertScore: 8.5,
    summary: "16.1-tonne high-efficiency haulage truck engineered for highway parcel, market load, and tankers.",
    pros: ["Strong 150 hp H-series i-Gen6 engine", "High payload efficiency", "Comfortable day/sleeper cabin"],
    cons: ["Priced slightly above entry 16T rivals"],
    verdict: "Trusted highway 16-tonner delivering consistent fuel economy under full load.",
    specs: {
      gvwKg: 16100,
      payloadKg: 10800,
      engineCc: 3840,
      powerBhp: 150,
      torqueNm: 450,
      mileageArai: 6.2,
      wheelbaseMm: 4750,
      fuelTankLitres: 185,
      tyres: "6",
    },
    variants: [{ name: "4750 HSD", fuel: "Diesel", transmission: "Manual", exShowroomPrice: 2550000, isBase: true, isTop: true }],
    colours: [{ name: "Classic White", hex: "#F8FAFC" }],
  },
  {
    brandSlug: "eicher",
    name: "Pro 2049",
    slug: "pro-2049",
    bodyType: "Light Commercial (LCV)",
    segment: "LCV (5T)",
    popularity: 85,
    expertScore: 8.6,
    summary: "4.99-tonne city-friendly LCV with modern cabin, Smart Fuel Coaching, and high-deck options.",
    pros: ["Excellent fuel efficiency", "Modern ergonomic cabin", "Compact turning radius"],
    cons: ["100 hp engine tuned for economy over peak speed"],
    verdict: "One of the most fuel-efficient 5-tonne LCVs for e-commerce and city distribution.",
    specs: {
      gvwKg: 4995,
      payloadKg: 2500,
      engineCc: 2000,
      powerBhp: 100,
      torqueNm: 285,
      mileageArai: 11.0,
      wheelbaseMm: 2580,
      fuelTankLitres: 60,
      tyres: "4",
    },
    variants: [
      { name: "2580 CBC", fuel: "Diesel", transmission: "Manual", exShowroomPrice: 1121000, isBase: true },
      { name: "3370 HSD", fuel: "Diesel", transmission: "Manual", exShowroomPrice: 1320000, isTop: true },
    ],
    colours: [{ name: "Eicher White", hex: "#F8FAFC" }],
  },
  {
    brandSlug: "eicher",
    name: "Pro 3015",
    slug: "pro-3015",
    bodyType: "Medium Duty Truck",
    segment: "ICV (16T)",
    popularity: 87,
    expertScore: 8.7,
    summary: "Popular 16.37-tonne 6-wheeler featuring Eicher's Domex chassis and Smart Fuel Coaching.",
    pros: ["Best-in-class highway mileage", "High-strength Domex chassis", "7-speed overdrive gearbox"],
    cons: ["Service intervals must be followed strictly for EGR/SCR"],
    verdict: "A top choice for fleet operators prioritizing fuel savings on 16T routes.",
    specs: {
      gvwKg: 16371,
      payloadKg: 10500,
      engineCc: 3800,
      powerBhp: 160,
      torqueNm: 500,
      mileageArai: 6.8,
      wheelbaseMm: 4490,
      fuelTankLitres: 190,
      tyres: "6",
    },
    variants: [
      { name: "4490 CBC", fuel: "Diesel", transmission: "Manual", exShowroomPrice: 1978000, isBase: true },
      { name: "5490 HSD", fuel: "Diesel", transmission: "Manual", exShowroomPrice: 2747000, isTop: true },
    ],
    colours: [{ name: "Eicher Red / White", hex: "#DC2626" }],
  },
  {
    brandSlug: "bharatbenz",
    name: "1617R",
    slug: "1617r",
    bodyType: "Medium Duty Truck",
    segment: "ICV (16T)",
    popularity: 81,
    expertScore: 8.6,
    summary: "Daimler-engineered 16.2-tonne haulage truck built for high uptime and driver comfort.",
    pros: ["Heavy-duty Daimler reliability", "Comfortable ergonomic cabin", "Low total cost of ownership on long hauls"],
    cons: ["Smaller rural service network than Tata/Ashok Leyland"],
    verdict: "Ideal for organized fleet operators seeking maximum highway uptime.",
    specs: {
      gvwKg: 16200,
      payloadKg: 10500,
      engineCc: 3900,
      powerBhp: 170,
      torqueNm: 520,
      mileageArai: 6.4,
      wheelbaseMm: 5100,
      fuelTankLitres: 215,
      tyres: "6",
    },
    variants: [
      { name: "5100 CBC", fuel: "Diesel", transmission: "Manual", exShowroomPrice: 2048000, isBase: true },
      { name: "5100 HSD", fuel: "Diesel", transmission: "Manual", exShowroomPrice: 2250000, isTop: true },
    ],
    colours: [{ name: "Silver Grey", hex: "#94A3B8" }],
  },
  {
    brandSlug: "bharatbenz",
    name: "3528C",
    slug: "3528c",
    bodyType: "Heavy Duty Tipper",
    segment: "HCV Tipper (35T)",
    popularity: 79,
    expertScore: 8.8,
    summary: "35-tonne 12-wheeler heavy-duty tipper built for mining, quarry, and mega-infrastructure projects.",
    pros: ["Massive 1,100 Nm torque", "9-speed heavy-duty gearbox", "Superior cabin safety & AC"],
    cons: ["High capital cost"],
    verdict: "Benchmark 35T mining tipper engineered for punishing off-road duty cycles.",
    specs: {
      gvwKg: 35000,
      payloadKg: 22000,
      engineCc: 7200,
      powerBhp: 280,
      torqueNm: 1100,
      mileageArai: 3.5,
      wheelbaseMm: 5175,
      fuelTankLitres: 260,
      tyres: "12",
    },
    variants: [
      { name: "22 CuM Box Tipper", fuel: "Diesel", transmission: "Manual", exShowroomPrice: 5500000, isBase: true },
      { name: "24 CuM Rock Body", fuel: "Diesel", transmission: "Manual", exShowroomPrice: 5850000, isTop: true },
    ],
    colours: [{ name: "Construction Yellow", hex: "#EAB308" }],
  },
];

let seedPromise: Promise<void> | null = null;

/**
 * Ensures TRUCK enum values, truck brands (with PNG logos), popular TrucksDekho models,
 * media, FAQs, and commercial vehicle RTO/insurance rules exist in the DB.
 * Idempotent and safe to call automatically if a fresh/production DB has 0 trucks.
 */
export async function ensureTrucksSeeded(prisma: PrismaClient): Promise<void> {
  if (seedPromise) return seedPromise;
  seedPromise = (async () => {
    await prisma.$executeRawUnsafe(`ALTER TYPE "VehicleType" ADD VALUE IF NOT EXISTS 'TRUCK'`).catch(() => {});

    // Always sync truck brand rows + logos (even when models are already seeded).
    const brandIdBySlug = new Map<string, string>();
    for (const b of TRUCK_BRANDS) {
      const row = await prisma.brand.upsert({
        where: { slug: b.slug },
        create: {
          name: b.name,
          slug: b.slug,
          types: [b.type],
          country: b.country,
          about: b.about,
          logo: b.logo,
          isActive: true,
        },
        update: {
          name: b.name,
          country: b.country,
          about: b.about,
          logo: b.logo,
          isActive: true,
        },
        select: { id: true, slug: true },
      });
      brandIdBySlug.set(row.slug, row.id);
      await addBrandType(prisma, b.slug, b.type);
    }

    const existingCount = await prisma.model.count({ where: { type: "TRUCK" } }).catch(() => 0);
    const hasRegRule = (await prisma.pricingRule.count({ where: { vehicleType: "TRUCK", component: "REGISTRATION", status: "ACTIVE" } }).catch(() => 0)) > 0;
    const hasSvgMedia =
      (await prisma.media.count({
        where: { model: { type: "TRUCK" }, url: { startsWith: "data:image/svg+xml" } },
      }).catch(() => 0)) > 0;

    if (existingCount >= TRUCKS.length && hasRegRule && !hasSvgMedia) return;

  let modelsUpserted = 0;
  let variantsUpserted = 0;

  for (const t of TRUCKS) {
    const brandId = brandIdBySlug.get(t.brandSlug);
    if (!brandId) throw new Error(`Missing brand ${t.brandSlug}`);

    const model = await prisma.model.upsert({
      where: { slug: t.slug },
      create: {
        brandId,
        name: t.name,
        slug: t.slug,
        type: "TRUCK",
        bodyType: t.bodyType,
        segment: t.segment,
        status: "LAUNCHED",
        popularity: t.popularity,
        expertScore: t.expertScore,
        expertScores: { performance: 8.5, payload: 8.8, mileage: 8.4, comfort: 8.0, reliability: 8.9 },
        summary: t.summary,
        pros: t.pros,
        cons: t.cons,
        verdict: t.verdict,
        dataSource: "TrucksDekho (trucks.cardekho.com)",
        isSample: false,
      },
      update: {
        name: t.name,
        bodyType: t.bodyType,
        segment: t.segment,
        status: "LAUNCHED",
        popularity: t.popularity,
        expertScore: t.expertScore,
        summary: t.summary,
        pros: t.pros,
        cons: t.cons,
        verdict: t.verdict,
        dataSource: "TrucksDekho (trucks.cardekho.com)",
        isSample: false,
        deletedAt: null,
      },
      select: { id: true },
    });
    modelsUpserted++;

    // Ensure colours exist
    for (const c of t.colours) {
      const existingColour = await prisma.colour.findFirst({ where: { modelId: model.id, name: c.name } });
      if (!existingColour) {
        await prisma.colour.create({ data: { modelId: model.id, name: c.name, hex: c.hex } });
      }
    }

    // Ensure primary media exists with real truck photograph
    const photoUrl = `/trucks/${t.slug}.jpg`;
    const existingMedia = await prisma.media.findFirst({ where: { modelId: model.id } });
    if (!existingMedia) {
      await prisma.media.create({
        data: {
          modelId: model.id,
          kind: "EXTERIOR",
          url: photoUrl,
          alt: `${t.name} ${t.bodyType} (${t.specs.gvwKg} kg GVW)`,
          order: 1,
        },
      });
    } else if (existingMedia.url !== photoUrl) {
      await prisma.media.update({
        where: { id: existingMedia.id },
        data: {
          url: photoUrl,
          alt: `${t.name} ${t.bodyType} (${t.specs.gvwKg} kg GVW)`,
        },
      });
    }

    // Ensure 3 helpful FAQs exist per truck
    const faqCount = await prisma.fAQ.count({ where: { modelId: model.id } });
    if (faqCount === 0) {
      await prisma.fAQ.createMany({
        data: [
          {
            modelId: model.id,
            question: `What is the GVW and payload capacity of ${t.name}?`,
            answer: `${t.name} has a Gross Vehicle Weight (GVW) of ${t.specs.gvwKg} kg and a rated payload capacity of ${t.specs.payloadKg} kg.`,
            order: 1,
          },
          {
            modelId: model.id,
            question: `What is the mileage and engine specification of ${t.name}?`,
            answer: `${t.name} is powered by a ${t.specs.engineCc} cc engine producing ${t.specs.powerBhp} hp and ${t.specs.torqueNm} Nm torque, with a claimed mileage of ${t.specs.mileageArai} kmpl.`,
            order: 2,
          },
          {
            modelId: model.id,
            question: `What is the ex-showroom price range of ${t.name}?`,
            answer: `${t.name} is priced from ₹${(t.variants[0].exShowroomPrice / 100000).toFixed(2)} Lakh ex-showroom across ${t.variants.length} variant(s).`,
            order: 3,
          },
        ],
      });
    }

    // Ensure variants + ExShowroomPrice exist
    for (let i = 0; i < t.variants.length; i++) {
      const v = t.variants[i];
      const existingVar = await prisma.variant.findFirst({ where: { modelId: model.id, name: v.name } });
      const variant = existingVar
        ? await prisma.variant.update({
            where: { id: existingVar.id },
            data: {
              fuel: v.fuel,
              transmission: v.transmission,
              exShowroomPrice: v.exShowroomPrice,
              isBase: Boolean(v.isBase),
              isTop: Boolean(v.isTop),
              status: "PUBLISHED",
              specs: t.specs,
              features: { abs: true },
            },
            select: { id: true },
          })
        : await prisma.variant.create({
            data: {
              modelId: model.id,
              name: v.name,
              trimRank: i + 1,
              fuel: v.fuel,
              transmission: v.transmission,
              exShowroomPrice: v.exShowroomPrice,
              isBase: Boolean(v.isBase),
              isTop: Boolean(v.isTop),
              status: "PUBLISHED",
              specs: t.specs,
              features: { abs: true },
            },
            select: { id: true },
          });
      variantsUpserted++;

      const existingPrice = await prisma.exShowroomPrice.findFirst({
        where: { variantId: variant.id, stateCode: null, cityId: null },
      });
      if (!existingPrice) {
        await prisma.exShowroomPrice.create({
          data: {
            variantId: variant.id,
            stateCode: null,
            cityId: null,
            pricePaise: BigInt(v.exShowroomPrice) * BigInt(100),
            effectiveFrom: new Date("2026-01-01T00:00:00Z"),
            source: "TrucksDekho Ex-Showroom Reference",
            sourceUrl: "https://trucks.cardekho.com/en/popular-truck.html",
          },
        });
      }
    }
  }

  // Seed Commercial Vehicle (TRUCK) RTO & Insurance rules (idempotent)
  const effectiveFrom = new Date("2026-01-01T00:00:00Z");
  await prisma.insuranceTpRate.deleteMany({ where: { vehicleType: "TRUCK" } });
  await prisma.insuranceTpRate.createMany({
    data: [
      {
        vehicleType: "TRUCK",
        unit: "CC",
        rangeFrom: 0,
        rangeTo: 1500,
        termYears: 1,
        premiumPaise: BigInt(1604900),
        effectiveFrom,
        source: "IRDAI Commercial Goods Carrying Vehicle TP Schedule",
      },
      {
        vehicleType: "TRUCK",
        unit: "CC",
        rangeFrom: 1501,
        rangeTo: 3500,
        termYears: 1,
        premiumPaise: BigInt(2687000),
        effectiveFrom,
        source: "IRDAI Commercial Goods Carrying Vehicle TP Schedule",
      },
      {
        vehicleType: "TRUCK",
        unit: "CC",
        rangeFrom: 3501,
        rangeTo: null,
        termYears: 1,
        premiumPaise: BigInt(4424200),
        effectiveFrom,
        source: "IRDAI Commercial Goods Carrying Vehicle TP Schedule",
      },
    ],
  });

  await prisma.insuranceOdEstimateRule.deleteMany({ where: { vehicleType: "TRUCK" } });
  await prisma.insuranceOdEstimateRule.createMany({
    data: [
      {
        vehicleType: "TRUCK",
        stateCode: null,
        zone: "A",
        ccFrom: 0,
        ccTo: null,
        ageBand: "NEW",
        fuels: [],
        ratePct: 1.75,
        depreciationPct: 5,
        includesTp: false,
        gstPct: 18,
        effectiveFrom,
        source: "IMT Commercial Vehicle OD Estimate (Zone A)",
        isSample: false,
      },
      {
        vehicleType: "TRUCK",
        stateCode: null,
        zone: "B",
        ccFrom: 0,
        ccTo: null,
        ageBand: "NEW",
        fuels: [],
        ratePct: 1.68,
        depreciationPct: 5,
        includesTp: false,
        gstPct: 18,
        effectiveFrom,
        source: "IMT Commercial Vehicle OD Estimate (Zone B)",
        isSample: false,
      },
    ],
  });

  await prisma.pricingRule.deleteMany({ where: { createdBy: "system:trucks-loader" } });
  const truckStates = [
    { code: "MH", pct: 7.0, label: "Maharashtra Commercial MV Tax (7%)" },
    { code: "KA", pct: 8.5, label: "Karnataka Goods Vehicle Tax (8.5%)" },
    { code: "DL", pct: 6.0, label: "Delhi Commercial Vehicle Tax (6%)" },
    { code: "TN", pct: 7.5, label: "Tamil Nadu Goods Vehicle Tax (7.5%)" },
    { code: "TG", pct: 7.5, label: "Telangana Goods Vehicle Tax (7.5%)" },
    { code: "GJ", pct: 6.0, label: "Gujarat Commercial MV Tax (6%)" },
    { code: "UP", pct: 7.0, label: "Uttar Pradesh Commercial MV Tax (7%)" },
    { code: "RJ", pct: 7.0, label: "Rajasthan Commercial MV Tax (7%)" },
    { code: "WB", pct: 6.5, label: "West Bengal Commercial MV Tax (6.5%)" },
    { code: "KL", pct: 8.0, label: "Kerala Goods Vehicle Tax (8%)" },
    { code: "AP", pct: 7.5, label: "Andhra Pradesh Commercial MV Tax (7.5%)" },
    { code: "HR", pct: 6.5, label: "Haryana Commercial MV Tax (6.5%)" },
    { code: "PB", pct: 7.0, label: "Punjab Commercial MV Tax (7%)" },
    { code: "MP", pct: 7.0, label: "Madhya Pradesh Commercial MV Tax (7%)" },
  ];
  const now = new Date();
  await prisma.pricingRule.createMany({
    data: [
      ...truckStates.map((st) => ({
        component: "ROAD_TAX" as const,
        stateCode: st.code,
        vehicleType: "TRUCK" as const,
        fuels: [] as string[],
        usage: "PRIVATE" as const,
        conditions: {},
        calc: { type: "percent", base: "EX_SHOWROOM", rate: st.pct / 100 },
        label: st.label,
        effectiveFrom,
        priority: 10,
        sourceTitle: `${st.code} State Transport Commercial Tax Schedule`,
        isSample: false,
        status: "ACTIVE" as const,
        createdBy: "system:trucks-loader",
        verifiedBy: "system:trucks-loader",
        verifiedAt: now,
      })),
      {
        component: "REGISTRATION" as const,
        stateCode: null,
        vehicleType: "TRUCK" as const,
        fuels: [] as string[],
        usage: "PRIVATE" as const,
        conditions: {},
        calc: { type: "fixed", amount: 1500 },
        label: "RTO Goods Vehicle Registration Fee",
        effectiveFrom,
        priority: 0,
        sourceTitle: "Central Motor Vehicles Rules (CMVR) 1989 — Rule 81 (Goods Carriage Registration)",
        isSample: false,
        status: "ACTIVE" as const,
        createdBy: "system:trucks-loader",
        verifiedBy: "system:trucks-loader",
        verifiedAt: now,
      },
      {
        component: "RC_CARD" as const,
        stateCode: null,
        vehicleType: "TRUCK" as const,
        fuels: [] as string[],
        usage: "PRIVATE" as const,
        conditions: {},
        calc: { type: "fixed", amount: 200 },
        label: "Smart Card RC Fee",
        effectiveFrom,
        priority: 0,
        sourceTitle: "CMVR Smart Card Registration Certificate Fee",
        isSample: false,
        status: "ACTIVE" as const,
        createdBy: "system:trucks-loader",
        verifiedBy: "system:trucks-loader",
        verifiedAt: now,
      },
      {
        component: "HSRP" as const,
        stateCode: null,
        vehicleType: "TRUCK" as const,
        fuels: [] as string[],
        usage: "PRIVATE" as const,
        conditions: {},
        calc: { type: "fixed", amount: 450 },
        label: "HSRP Number Plates",
        effectiveFrom,
        priority: 0,
        sourceTitle: "MoRTH High Security Registration Plate Standard Fee",
        isSample: false,
        status: "ACTIVE" as const,
        createdBy: "system:trucks-loader",
        verifiedBy: "system:trucks-loader",
        verifiedAt: now,
      },
      {
        component: "FASTAG" as const,
        stateCode: null,
        vehicleType: "TRUCK" as const,
        fuels: [] as string[],
        usage: "PRIVATE" as const,
        conditions: {},
        calc: { type: "fixed", amount: 500 },
        label: "Commercial FASTag",
        effectiveFrom,
        priority: 0,
        sourceTitle: "NHAI / IHMCL Commercial Vehicle FASTag Issuance Fee",
        isSample: false,
        status: "ACTIVE" as const,
        createdBy: "system:trucks-loader",
        verifiedBy: "system:trucks-loader",
        verifiedAt: now,
      },
    ],
  });

    console.log(`Loaded ${TRUCK_BRANDS.length} truck brands, ${modelsUpserted} truck models, ${variantsUpserted} variants, plus TRUCK RTO & insurance rules.`);
  })();
  return seedPromise;
}
