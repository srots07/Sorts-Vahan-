/**
 * Idempotent seed loader for Trailers, additional Tippers, Auto Rickshaws,
 * Auto Goods Carriers, EV Auto Rickshaws, and Upcoming Commercial/Auto models.
 */
import type { PrismaClient, VehicleType, ModelStatus } from "@prisma/client";
import { addBrandType } from "./brand-types";

const logoSvg = (text: string, bg: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="80" viewBox="0 0 160 80"><rect width="160" height="80" rx="14" fill="${bg}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="Arial,sans-serif" font-weight="800" font-size="20">${text}</text></svg>`,
  )}`;

const AUTO_BRANDS: Array<{
  name: string;
  slug: string;
  type: VehicleType;
  country: string;
  about: string;
  logo: string;
}> = [
  {
    name: "Bajaj Auto Commercial",
    slug: "bajaj-autos",
    type: "AUTO",
    country: "India",
    about: "India's largest three-wheeler manufacturer offering RE passenger autos, Maxima cargo carriers, and RE E-Tec EVs.",
    logo: logoSvg("BAJAJ AUTO", "#1D4ED8"),
  },
  {
    name: "Piaggio Ape",
    slug: "piaggio-autos",
    type: "AUTO",
    country: "Italy / India",
    about: "Iconic three-wheeler commercial brand known for Ape City+, Ape Xtra LDX cargo, and Ape E-City electric autos.",
    logo: logoSvg("PIAGGIO APE", "#0F766E"),
  },
  {
    name: "Mahindra Last Mile",
    slug: "mahindra-autos",
    type: "AUTO",
    country: "India",
    about: "Leader in electric and ICE last-mile three-wheelers including Mahindra Treo, Alfa Load, and Zor Grand.",
    logo: logoSvg("MAHINDRA LMM", "#DC2626"),
  },
  {
    name: "TVS King",
    slug: "tvs-autos",
    type: "AUTO",
    country: "India",
    about: "Reliable three-wheeler passenger auto rickshaws built for high fuel efficiency and urban fleet durability.",
    logo: logoSvg("TVS KING", "#1E40AF"),
  },
  {
    name: "Atul Auto",
    slug: "atul-autos",
    type: "AUTO",
    country: "India",
    about: "Indian commercial three-wheeler manufacturer offering Gem, Shakti, and Rik passenger & cargo carriers.",
    logo: logoSvg("ATUL AUTO", "#B45309"),
  },
  {
    name: "Euler Motors",
    slug: "euler-motors", // one brand for Euler autos + trucks (AUTO is added via addBrandType)
    type: "AUTO",
    country: "India",
    about: "Indian electric commercial vehicle OEM building high-payload liquid-cooled EV three-wheelers.",
    logo: logoSvg("EULER EV", "#4338CA"),
  },
];

type CommercialSeedModel = {
  brandSlug: string;
  type: VehicleType;
  name: string;
  slug: string;
  bodyType: string;
  segment: string;
  status?: ModelStatus;
  launchDate?: string;
  expectedPriceMin?: number;
  expectedPriceMax?: number;
  popularity: number;
  expertScore: number;
  image: string;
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
  }>;
};

const COMMERCIAL_SEED_MODELS: CommercialSeedModel[] = [
  // Trailers (TRUCK)
  {
    brandSlug: "tata-trucks",
    type: "TRUCK",
    name: "Prima 5530.S",
    slug: "prima-5530-s",
    bodyType: "Trailer",
    segment: "Heavy Tractor Trailer",
    popularity: 88,
    expertScore: 4.6,
    image: "/brand/vehicle-types/trailer.png",
    summary: "Heavy-duty 4x2 tractor-trailer powered by Cummins 6.7L diesel for long-haul container and flatbed logistics.",
    pros: ["300 HP Cummins engine", "55T GCW heavy haulage", "Prima AC sleeper cabin"],
    cons: ["Higher initial fleet outlay"],
    verdict: "Benchmark Indian tractor-trailer for high-speed highway container and steel haulage.",
    specs: {
      engineCc: 6700,
      powerBhp: 300,
      torqueNm: 1100,
      gvwKg: 55000,
      gcwKg: 55000,
      payloadKg: 40000,
      axleConfig: "4x2",
      tyres: 6,
      deckLengthFt: 40,
      mileageKmpl: 3.2,
    },
    variants: [
      { name: "4x2 Sleeper Cab", fuel: "Diesel", transmission: "Manual (9-Speed)", exShowroomPrice: 4150000, isBase: true },
      { name: "4x2 AMT", fuel: "Diesel", transmission: "AMT", exShowroomPrice: 4320000 },
    ],
  },
  {
    brandSlug: "ashok-leyland",
    type: "TRUCK",
    name: "AVTR 5525",
    slug: "avtr-5525",
    bodyType: "Trailer",
    segment: "Heavy Tractor Trailer",
    popularity: 84,
    expertScore: 4.5,
    image: "/brand/vehicle-types/trailer.png",
    summary: "Modular AVTR 55-tonne GCW tractor-trailer built on i-Gen6 technology for port and highway freight.",
    pros: ["Modular chassis & cabin", "Strong low-end torque", "Low DEF consumption"],
    cons: ["Firmer unladen suspension"],
    verdict: "Versatile 55T tractor head tailored for containerised and bulk industrial transport.",
    specs: {
      engineCc: 5300,
      powerBhp: 250,
      torqueNm: 900,
      gvwKg: 55000,
      gcwKg: 55000,
      payloadKg: 39500,
      axleConfig: "4x2",
      tyres: 6,
      deckLengthFt: 40,
      mileageKmpl: 3.4,
    },
    variants: [
      { name: "U-Cab 4x2", fuel: "Diesel", transmission: "Manual (9-Speed)", exShowroomPrice: 3980000, isBase: true },
      { name: "N-Cab Sleeper 4x2", fuel: "Diesel", transmission: "Manual (9-Speed)", exShowroomPrice: 4110000 },
    ],
  },
  {
    brandSlug: "bharatbenz",
    type: "TRUCK",
    name: "5528TT",
    slug: "bharatbenz-5528tt",
    bodyType: "Trailer",
    segment: "Heavy Tractor Trailer",
    popularity: 82,
    expertScore: 4.7,
    image: "/brand/vehicle-types/trailer.png",
    summary: "Daimler OM 926 powered 55T tractor-trailer engineered for high uptime and long-distance fleet operators.",
    pros: ["281 HP OM 926 engine", "Long service intervals", "Driver-friendly ergonomics"],
    cons: ["Premium parts pricing"],
    verdict: "Top-tier highway tractor for time-sensitive express and cold-chain corridors.",
    specs: {
      engineCc: 7200,
      powerBhp: 281,
      torqueNm: 1100,
      gvwKg: 55000,
      gcwKg: 55000,
      payloadKg: 40500,
      axleConfig: "4x2",
      tyres: 6,
      deckLengthFt: 40,
      mileageKmpl: 3.3,
    },
    variants: [
      { name: "3600 WB 4x2", fuel: "Diesel", transmission: "Manual (9-Speed)", exShowroomPrice: 4480000, isBase: true },
    ],
  },

  // Additional Tippers (TRUCK)
  {
    brandSlug: "bharatbenz",
    type: "TRUCK",
    name: "2826C",
    slug: "bharatbenz-2826c",
    bodyType: "Tipper",
    segment: "Heavy Duty Tipper",
    popularity: 85,
    expertScore: 4.6,
    image: "/brand/vehicle-types/tipper.png",
    summary: "28-tonne 6x4 mining and construction tipper with 16 CuM box body and high gradeability.",
    pros: ["Heavy-duty bogie suspension", "High 1,000 Nm torque", "Strong chassis frame"],
    cons: ["Higher kerb weight"],
    verdict: "Reliable 10-tyre tipper built for quarry, roadwork, and aggregate hauling.",
    specs: {
      engineCc: 7200,
      powerBhp: 256,
      torqueNm: 1000,
      gvwKg: 28000,
      payloadKg: 16500,
      axleConfig: "6x4",
      tyres: 10,
      deckLengthFt: 18,
      mileageKmpl: 3.1,
    },
    variants: [
      { name: "16 CuM Box 6x4", fuel: "Diesel", transmission: "Manual (9-Speed)", exShowroomPrice: 4390000, isBase: true },
    ],
  },
  {
    brandSlug: "ashok-leyland",
    type: "TRUCK",
    name: "AVTR 2820",
    slug: "avtr-2820",
    bodyType: "Tipper",
    segment: "Heavy Duty Tipper",
    popularity: 81,
    expertScore: 4.4,
    image: "/brand/vehicle-types/tipper.png",
    summary: "28-tonne 6x4 tipper with H-series 6-cylinder engine tuned for sand, coal, and construction haulage.",
    pros: ["Wide service network", "Lower maintenance cost", "Multiple body volume options"],
    cons: ["Basic cabin plastics"],
    verdict: "Value-driven 28T tipper for infrastructure contractors.",
    specs: {
      engineCc: 5660,
      powerBhp: 200,
      torqueNm: 700,
      gvwKg: 28000,
      payloadKg: 17000,
      axleConfig: "6x4",
      tyres: 10,
      deckLengthFt: 18,
      mileageKmpl: 3.4,
    },
    variants: [
      { name: "16 CuM Box 6x4", fuel: "Diesel", transmission: "Manual (6-Speed)", exShowroomPrice: 3820000, isBase: true },
    ],
  },

  // Auto Rickshaw (AUTO)
  {
    brandSlug: "bajaj-autos",
    type: "AUTO",
    name: "RE Compact",
    slug: "re-compact",
    bodyType: "Auto Rickshaw",
    segment: "Passenger 3-Wheeler",
    popularity: 95,
    expertScore: 4.6,
    image: "/brand/vehicle-types/auto-rickshaw.png",
    summary: "India's most popular 3+1 passenger auto rickshaw available in CNG, Petrol, and LPG with high mileage.",
    pros: ["Unmatched resale value", "Low spare parts cost", "40+ km/kg CNG mileage"],
    cons: ["Firm rear suspension on potholes"],
    verdict: "The gold standard for daily urban passenger transport across India.",
    specs: {
      engineCc: 236,
      powerBhp: 10,
      torqueNm: 18,
      gvwKg: 672,
      seating: 4,
      axleConfig: "3-Wheeler",
      tyres: 3,
      mileageKmpl: 40,
    },
    variants: [
      { name: "CNG", fuel: "CNG", transmission: "Manual (4-Speed)", exShowroomPrice: 235000, isBase: true },
      { name: "Petrol", fuel: "Petrol", transmission: "Manual (4-Speed)", exShowroomPrice: 222000 },
      { name: "LPG", fuel: "LPG", transmission: "Manual (4-Speed)", exShowroomPrice: 229000 },
    ],
  },
  {
    brandSlug: "piaggio-autos",
    type: "AUTO",
    name: "Ape City+",
    slug: "ape-city-plus",
    bodyType: "Auto Rickshaw",
    segment: "Passenger 3-Wheeler",
    popularity: 86,
    expertScore: 4.4,
    image: "/brand/vehicle-types/auto-rickshaw.png",
    summary: "230cc 3-valve passenger auto rickshaw with spacious legroom and strong hill-climbing torque.",
    pros: ["Comfortable passenger bench", "Smooth 3-valve engine", "Sturdy metal body"],
    cons: ["Slightly heavier steering"],
    verdict: "Spacious and durable passenger 3-wheeler ideal for tier-1 and tier-2 cities.",
    specs: {
      engineCc: 230,
      powerBhp: 9.8,
      torqueNm: 17.5,
      gvwKg: 710,
      seating: 4,
      axleConfig: "3-Wheeler",
      tyres: 3,
      mileageKmpl: 38,
    },
    variants: [
      { name: "CNG", fuel: "CNG", transmission: "Manual (4-Speed)", exShowroomPrice: 242000, isBase: true },
      { name: "Petrol", fuel: "Petrol", transmission: "Manual (4-Speed)", exShowroomPrice: 228000 },
    ],
  },
  {
    brandSlug: "tvs-autos",
    type: "AUTO",
    name: "King Deluxe",
    slug: "tvs-king-deluxe",
    bodyType: "Auto Rickshaw",
    segment: "Passenger 3-Wheeler",
    popularity: 82,
    expertScore: 4.3,
    image: "/brand/vehicle-types/auto-rickshaw.png",
    summary: "199cc 4-stroke passenger auto rickshaw engineered for low vibration and daily city commuting.",
    pros: ["Refined engine", "Easy handling in traffic", "Good ground clearance"],
    cons: ["Smaller dealer footprint than Bajaj"],
    verdict: "Comfortable and refined passenger auto with low running costs.",
    specs: {
      engineCc: 199,
      powerBhp: 9.4,
      torqueNm: 15.5,
      gvwKg: 685,
      seating: 4,
      axleConfig: "3-Wheeler",
      tyres: 3,
      mileageKmpl: 36,
    },
    variants: [
      { name: "CNG", fuel: "CNG", transmission: "Manual (4-Speed)", exShowroomPrice: 238000, isBase: true },
      { name: "Petrol", fuel: "Petrol", transmission: "Manual (4-Speed)", exShowroomPrice: 224000 },
    ],
  },

  // Auto Goods Carrier (AUTO)
  {
    brandSlug: "piaggio-autos",
    type: "AUTO",
    name: "Ape Xtra LDX",
    slug: "ape-xtra-ldx",
    bodyType: "Auto Goods Carrier",
    segment: "3-Wheeler Cargo",
    popularity: 91,
    expertScore: 4.6,
    image: "/brand/vehicle-types/auto-goods.png",
    summary: "599cc diesel & CNG 3-wheeler cargo carrier with 5.5 ft load deck and 500 kg payload capacity.",
    pros: ["High 500 kg payload", "Long 5.5 ft cargo deck", "Strong diesel torque"],
    cons: ["Engine noise inside cabin"],
    verdict: "Market-leading 3-wheeler goods carrier for FMCG, water, and wholesale delivery.",
    specs: {
      engineCc: 599,
      powerBhp: 9.5,
      torqueNm: 23.5,
      gvwKg: 975,
      payloadKg: 500,
      deckLengthFt: 5.5,
      axleConfig: "3-Wheeler",
      tyres: 3,
      mileageKmpl: 32,
    },
    variants: [
      { name: "Diesel 5.5 ft", fuel: "Diesel", transmission: "Manual (5-Speed)", exShowroomPrice: 256000, isBase: true },
      { name: "CNG 5.5 ft", fuel: "CNG", transmission: "Manual (5-Speed)", exShowroomPrice: 268000 },
    ],
  },
  {
    brandSlug: "bajaj-autos",
    type: "AUTO",
    name: "Maxima C",
    slug: "bajaj-maxima-c",
    bodyType: "Auto Goods Carrier",
    segment: "3-Wheeler Cargo",
    popularity: 89,
    expertScore: 4.5,
    image: "/brand/vehicle-types/auto-goods.png",
    summary: "Heavy-duty 3-wheeler cargo carrier with 500 kg payload, strong chassis, and CNG/Diesel powertrain.",
    pros: ["Wide service support", "Fuel-efficient CNG option", "Durable CV shaft"],
    cons: ["Basic cabin ergonomics"],
    verdict: "Dependable cargo 3-wheeler built for high daily uptime and low maintenance.",
    specs: {
      engineCc: 470,
      powerBhp: 9.8,
      torqueNm: 24,
      gvwKg: 987,
      payloadKg: 500,
      deckLengthFt: 5.4,
      axleConfig: "3-Wheeler",
      tyres: 3,
      mileageKmpl: 33,
    },
    variants: [
      { name: "CNG Cargo", fuel: "CNG", transmission: "Manual (4-Speed)", exShowroomPrice: 282000, isBase: true },
      { name: "Diesel Cargo", fuel: "Diesel", transmission: "Manual (4-Speed)", exShowroomPrice: 289000 },
    ],
  },
  {
    brandSlug: "mahindra-autos",
    type: "AUTO",
    name: "Alfa Load",
    slug: "mahindra-alfa-load",
    bodyType: "Auto Goods Carrier",
    segment: "3-Wheeler Cargo",
    popularity: 85,
    expertScore: 4.4,
    image: "/brand/vehicle-types/auto-goods.png",
    summary: "Rugged 3-wheeler cargo carrier with 995 kg GVW and 475 kg payload for intra-city logistics.",
    pros: ["Strong body shell", "Low running cost", "Good gradient climb"],
    cons: ["4-speed gearbox only"],
    verdict: "Tough, cost-effective last-mile cargo 3-wheeler.",
    specs: {
      engineCc: 598,
      powerBhp: 9.3,
      torqueNm: 23.5,
      gvwKg: 995,
      payloadKg: 475,
      deckLengthFt: 5.5,
      axleConfig: "3-Wheeler",
      tyres: 3,
      mileageKmpl: 29,
    },
    variants: [
      { name: "Diesel", fuel: "Diesel", transmission: "Manual (4-Speed)", exShowroomPrice: 262000, isBase: true },
      { name: "CNG", fuel: "CNG", transmission: "Manual (4-Speed)", exShowroomPrice: 274000 },
    ],
  },

  // EV Auto Rickshaw (AUTO)
  {
    brandSlug: "mahindra-autos",
    type: "AUTO",
    name: "Treo",
    slug: "mahindra-treo",
    bodyType: "EV Auto Rickshaw",
    segment: "Electric 3-Wheeler",
    popularity: 96,
    expertScore: 4.7,
    image: "/brand/vehicle-types/ev-auto-rickshaw.png",
    summary: "India's bestselling electric 3-wheeler with 7.37 kWh Li-ion battery, 130 km real-world range, and clutchless drive.",
    pros: ["Zero tailpipe emissions", "3 hr 50 min full charge", "Clutchless automatic ease"],
    cons: ["Higher upfront price than ICE"],
    verdict: "The segment benchmark electric auto rickshaw with proven fleet reliability.",
    specs: {
      motorKw: 8,
      powerBhp: 10.7,
      torqueNm: 42,
      batteryKwh: 7.37,
      rangeKm: 130,
      chargingTime: "3 hr 50 min",
      gvwKg: 677,
      seating: 4,
      axleConfig: "3-Wheeler",
      tyres: 3,
      warranty: "3 Years / 80,000 km",
    },
    variants: [
      { name: "SFT (Soft Top)", fuel: "Electric", transmission: "Single-Speed", exShowroomPrice: 319000, isBase: true },
      { name: "HRT (Hard Top)", fuel: "Electric", transmission: "Single-Speed", exShowroomPrice: 334000 },
    ],
  },
  {
    brandSlug: "bajaj-autos",
    type: "AUTO",
    name: "RE E-Tec 9.0",
    slug: "bajaj-re-e-tec-9",
    bodyType: "EV Auto Rickshaw",
    segment: "Electric 3-Wheeler",
    popularity: 93,
    expertScore: 4.6,
    image: "/brand/vehicle-types/ev-auto-rickshaw.png",
    summary: "LFP 8.9 kWh electric auto rickshaw delivering 178 km certified range and 2-speed automatic transmission.",
    pros: ["Class-leading 178 km range", "2-speed auto gearbox", "5-year battery warranty"],
    cons: ["4.5 hr charging time"],
    verdict: "High-range electric passenger auto built for full-day single-charge shifts.",
    specs: {
      motorKw: 4.5,
      powerBhp: 6,
      torqueNm: 36,
      batteryKwh: 8.9,
      rangeKm: 178,
      chargingTime: "4 hr 30 min",
      gvwKg: 740,
      seating: 4,
      axleConfig: "3-Wheeler",
      tyres: 3,
      warranty: "5 Years / 1,20,000 km",
    },
    variants: [
      { name: "Standard LFP", fuel: "Electric", transmission: "Automatic", exShowroomPrice: 333000, isBase: true },
    ],
  },
  {
    brandSlug: "piaggio-autos",
    type: "AUTO",
    name: "Ape E-City FX Max",
    slug: "ape-e-city-fx-max",
    bodyType: "EV Auto Rickshaw",
    segment: "Electric 3-Wheeler",
    popularity: 88,
    expertScore: 4.5,
    image: "/brand/vehicle-types/ev-auto-rickshaw.png",
    summary: "Fixed-battery electric passenger auto with 8.0 kWh pack, 145 km range, and regenerative braking.",
    pros: ["145 km range", "3 yr / 1 lakh km warranty", "Spacious cabin"],
    cons: ["Limited fast-charge network"],
    verdict: "Practical and comfortable EV auto rickshaw for city fleet operators.",
    specs: {
      motorKw: 5.4,
      powerBhp: 7.3,
      torqueNm: 29,
      batteryKwh: 8.0,
      rangeKm: 145,
      chargingTime: "3 hr 45 min",
      gvwKg: 713,
      seating: 4,
      axleConfig: "3-Wheeler",
      tyres: 3,
      warranty: "3 Years / 1,00,000 km",
    },
    variants: [
      { name: "FX Max", fuel: "Electric", transmission: "Single-Speed", exShowroomPrice: 325000, isBase: true },
    ],
  },
  {
    brandSlug: "euler-motors",
    type: "AUTO",
    name: "HiLoad EV",
    slug: "euler-hiload-ev",
    bodyType: "EV Auto Rickshaw",
    segment: "Electric 3-Wheeler Cargo",
    popularity: 86,
    expertScore: 4.6,
    image: "/brand/vehicle-types/ev-auto-rickshaw.png",
    summary: "High-payload liquid-cooled electric 3-wheeler cargo carrier with 12.96 kWh battery and 170 km range.",
    pros: ["688 kg class-leading payload", "12.96 kWh liquid-cooled battery", "Front disc brake"],
    cons: ["Premium pricing"],
    verdict: "Built for heavy e-commerce and cold-chain last-mile EV fleets.",
    specs: {
      motorKw: 10.96,
      powerBhp: 14.7,
      torqueNm: 88.5,
      batteryKwh: 12.96,
      rangeKm: 170,
      chargingTime: "4 hr",
      gvwKg: 1413,
      payloadKg: 688,
      deckLengthFt: 6,
      axleConfig: "3-Wheeler",
      tyres: 3,
      warranty: "3 Years / 80,000 km",
    },
    variants: [
      { name: "PV (Cargo)", fuel: "Electric", transmission: "Single-Speed", exShowroomPrice: 412000, isBase: true },
    ],
  },

  // Upcoming Commercial & Auto Models (UPCOMING)
  {
    brandSlug: "tata-trucks",
    type: "TRUCK",
    name: "Ace EV 1000",
    slug: "tata-ace-ev-1000",
    bodyType: "Mini Truck",
    segment: "Electric Mini Truck",
    status: "UPCOMING",
    launchDate: "2027-02-15",
    expectedPriceMin: 1120000,
    expectedPriceMax: 1240000,
    popularity: 87,
    expertScore: 4.5,
    image: "/brand/vehicle-types/mini-truck.png",
    summary: "Upcoming 1-tonne payload electric mini truck with 161 km certified range for zero-emission urban logistics.",
    pros: ["1,000 kg EV payload", "161 km range", "Fast charging support"],
    cons: ["Expected premium over ICE Ace"],
    verdict: "Promising next-gen 1T electric mini truck for fleet electrification.",
    specs: {
      motorKw: 27,
      powerBhp: 36,
      torqueNm: 130,
      batteryKwh: 21.3,
      rangeKm: 161,
      gvwKg: 2120,
      payloadKg: 1000,
      axleConfig: "4x2",
      tyres: 4,
    },
    variants: [],
  },
  {
    brandSlug: "ashok-leyland",
    type: "TRUCK",
    name: "Boss 1920 Electric",
    slug: "boss-1920-electric",
    bodyType: "Commercial Truck",
    segment: "Electric ICV Truck",
    status: "UPCOMING",
    launchDate: "2027-04-10",
    expectedPriceMin: 3400000,
    expectedPriceMax: 3850000,
    popularity: 80,
    expertScore: 4.4,
    image: "/brand/vehicle-types/trucks.png",
    summary: "Upcoming 19-tonne electric medium-duty commercial truck built for inter-city green freight.",
    pros: ["Zero emissions", "High payload", "Low running cost"],
    cons: ["Requires depot fast charging"],
    verdict: "Heavy electric ICV designed for regional hub-to-hub logistics.",
    specs: {
      motorKw: 150,
      powerBhp: 201,
      gvwKg: 18500,
      payloadKg: 11500,
      rangeKm: 230,
      axleConfig: "4x2",
      tyres: 6,
    },
    variants: [],
  },
  {
    brandSlug: "bajaj-autos",
    type: "AUTO",
    name: "Maxima XL Cargo E-Tec",
    slug: "bajaj-maxima-xl-cargo-e-tec",
    bodyType: "EV Auto Rickshaw",
    segment: "Electric 3-Wheeler Cargo",
    status: "UPCOMING",
    launchDate: "2027-01-20",
    expectedPriceMin: 365000,
    expectedPriceMax: 395000,
    popularity: 85,
    expertScore: 4.5,
    image: "/brand/vehicle-types/ev-auto-rickshaw.png",
    summary: "Upcoming long-wheelbase electric cargo 3-wheeler from Bajaj with extended range and fast charging.",
    pros: ["Extended cargo deck", "Bajaj service network", "LFP battery pack"],
    cons: ["Launch pricing awaited"],
    verdict: "Expected to be a strong contender in electric last-mile cargo delivery.",
    specs: {
      motorKw: 5.5,
      batteryKwh: 11.8,
      rangeKm: 183,
      gvwKg: 1150,
      payloadKg: 550,
      axleConfig: "3-Wheeler",
      tyres: 3,
    },
    variants: [],
  },
  {
    brandSlug: "mahindra-autos",
    type: "AUTO",
    name: "Treo Zor Grand",
    slug: "mahindra-treo-zor-grand",
    bodyType: "EV Auto Rickshaw",
    segment: "Electric 3-Wheeler Cargo",
    status: "UPCOMING",
    launchDate: "2027-03-05",
    expectedPriceMin: 345000,
    expectedPriceMax: 375000,
    popularity: 84,
    expertScore: 4.5,
    image: "/brand/vehicle-types/ev-auto-rickshaw.png",
    summary: "Upcoming upgraded Zor Grand electric 3-wheeler cargo carrier with higher range and fleet telematics.",
    pros: ["NEMO connected telematics", "High payload", "Reliable Li-ion pack"],
    cons: ["Official price pending"],
    verdict: "Next-generation electric cargo 3-wheeler tailored for e-commerce deliveries.",
    specs: {
      motorKw: 12,
      batteryKwh: 10.2,
      rangeKm: 153,
      gvwKg: 1235,
      payloadKg: 550,
      axleConfig: "3-Wheeler",
      tyres: 3,
    },
    variants: [],
  },
];

let seedPromise: Promise<void> | null = null;

export async function ensureAutosAndTrailersSeeded(prisma: PrismaClient): Promise<void> {
  if (seedPromise) return seedPromise;
  seedPromise = runSeed(prisma).catch((err) => {
    seedPromise = null;
    throw err;
  });
  return seedPromise;
}

async function runSeed(prisma: PrismaClient): Promise<void> {
  const brandBySlug = new Map<string, string>();
  const existingBrands = await prisma.brand.findMany({
    where: { types: { hasSome: ["TRUCK", "AUTO"] } },
    select: { id: true, slug: true },
  });
  for (const b of existingBrands) brandBySlug.set(b.slug, b.id);

  for (const b of AUTO_BRANDS) {
    if (!brandBySlug.has(b.slug)) {
      const created = await prisma.brand.upsert({
        where: { slug: b.slug },
        update: { name: b.name, isActive: true },
        create: {
          name: b.name,
          slug: b.slug,
          types: [b.type],
          country: b.country,
          about: b.about,
          logo: b.logo,
          isActive: true,
        },
      });
      brandBySlug.set(b.slug, created.id);
    }
    await addBrandType(prisma, b.slug, b.type);
  }

  for (const m of COMMERCIAL_SEED_MODELS) {
    const brandId = brandBySlug.get(m.brandSlug);
    if (!brandId) continue;

    const existing = await prisma.model.findUnique({
      where: { slug: m.slug },
      select: { id: true, media: { take: 1, select: { id: true } } },
    });

    if (existing) {
      if (existing.media.length === 0) {
        await prisma.media.create({
          data: {
            model: { connect: { id: existing.id } },
            kind: "OVERVIEW",
            url: m.image,
            alt: `${m.name} exterior`,
            order: 1,
          },
        });
      }
      continue;
    }

    const model = await prisma.model.create({
      data: {
        brandId,
        type: m.type,
        name: m.name,
        slug: m.slug,
        bodyType: m.bodyType,
        segment: m.segment,
        status: m.status ?? "LAUNCHED",
        launchDate: m.launchDate ? new Date(m.launchDate) : null,
        expectedPriceMin: m.expectedPriceMin ?? null,
        expectedPriceMax: m.expectedPriceMax ?? null,
        popularity: m.popularity,
        expertScore: m.expertScore,
        summary: m.summary,
        pros: m.pros,
        cons: m.cons,
        verdict: m.verdict,
        seating: typeof m.specs.seating === "number" ? m.specs.seating : null,
        isSample: false,
        dataSource: "Sorts Vahan Commercial Seed",
      },
    });

    await prisma.media.create({
      data: {
        model: { connect: { id: model.id } },
        kind: "OVERVIEW",
        url: m.image,
        alt: `${m.name} exterior`,
        order: 1,
      },
    });

    for (let i = 0; i < m.variants.length; i++) {
      const v = m.variants[i];
      await prisma.variant.create({
        data: {
          modelId: model.id,
          name: v.name,
          trimRank: i + 1,
          fuel: v.fuel,
          transmission: v.transmission,
          exShowroomPrice: v.exShowroomPrice,
          isBase: Boolean(v.isBase ?? i === 0),
          isTop: i === m.variants.length - 1,
          status: "PUBLISHED",
          specs: m.specs,
          features: {},
        },
      });
    }
  }

  await ensureAutoPricingSeeded(prisma);
}

/**
 * Seeds idempotent RTO, registration, HSRP, and insurance rules for 3-wheeler (`AUTO`) models
 * across India so on-road pricing returns complete breakups instead of INCOMPLETE.
 */
export async function ensureAutoPricingSeeded(prisma: PrismaClient): Promise<void> {
  const existingReg = await prisma.pricingRule.count({
    where: { vehicleType: "AUTO", component: "REGISTRATION", status: "ACTIVE" },
  });
  const existingTp = await prisma.insuranceTpRate.count({ where: { vehicleType: "AUTO" } });
  const existingOd = await prisma.insuranceOdEstimateRule.count({ where: { vehicleType: "AUTO" } });
  if (existingReg > 0 && existingTp >= 2 && existingOd > 0) return;

  const effectiveFrom = new Date("2026-01-01T00:00:00Z");

  await prisma.insuranceTpRate.deleteMany({ where: { vehicleType: "AUTO" } });
  await prisma.insuranceTpRate.createMany({
    data: [
      {
        vehicleType: "AUTO",
        unit: "CC",
        rangeFrom: 0,
        rangeTo: null,
        termYears: 1,
        premiumPaise: BigInt(259500),
        effectiveFrom,
        source: "IRDAI Three-Wheeler Passenger & Goods Carrying TP Schedule",
      },
      {
        vehicleType: "AUTO",
        unit: "KW",
        rangeFrom: 0,
        rangeTo: null,
        termYears: 1,
        premiumPaise: BigInt(220500),
        effectiveFrom,
        source: "IRDAI Electric Three-Wheeler TP Schedule (15% EV discount)",
      },
    ],
  });

  await prisma.insuranceOdEstimateRule.deleteMany({ where: { vehicleType: "AUTO" } });
  await prisma.insuranceOdEstimateRule.createMany({
    data: [
      {
        vehicleType: "AUTO",
        stateCode: null,
        zone: "A",
        ccFrom: 0,
        ccTo: null,
        ageBand: "NEW",
        fuels: [],
        ratePct: 1.65,
        depreciationPct: 5,
        includesTp: false,
        gstPct: 18,
        effectiveFrom,
        source: "IMT Three-Wheeler Commercial OD Estimate (Zone A)",
        isSample: false,
      },
      {
        vehicleType: "AUTO",
        stateCode: null,
        zone: "B",
        ccFrom: 0,
        ccTo: null,
        ageBand: "NEW",
        fuels: [],
        ratePct: 1.58,
        depreciationPct: 5,
        includesTp: false,
        gstPct: 18,
        effectiveFrom,
        source: "IMT Three-Wheeler Commercial OD Estimate (Zone B)",
        isSample: false,
      },
    ],
  });

  await prisma.pricingRule.deleteMany({ where: { createdBy: "system:autos-loader" } });
  const autoStates = [
    { code: "MH", pct: 5.5, label: "Maharashtra 3-Wheeler MV Tax (5.5%)" },
    { code: "KA", pct: 6.5, label: "Karnataka 3-Wheeler Transport Tax (6.5%)" },
    { code: "DL", pct: 5.0, label: "Delhi Three-Wheeler Road Tax (5%)" },
    { code: "TN", pct: 6.0, label: "Tamil Nadu Auto Rickshaw MV Tax (6%)" },
    { code: "TG", pct: 6.0, label: "Telangana 3-Wheeler MV Tax (6%)" },
    { code: "GJ", pct: 5.0, label: "Gujarat Three-Wheeler Tax (5%)" },
    { code: "UP", pct: 6.0, label: "Uttar Pradesh 3-Wheeler MV Tax (6%)" },
    { code: "RJ", pct: 5.5, label: "Rajasthan Three-Wheeler Tax (5.5%)" },
    { code: "WB", pct: 5.5, label: "West Bengal Three-Wheeler Tax (5.5%)" },
    { code: "KL", pct: 6.5, label: "Kerala Three-Wheeler MV Tax (6.5%)" },
    { code: "AP", pct: 6.0, label: "Andhra Pradesh Three-Wheeler Tax (6%)" },
    { code: "HR", pct: 5.5, label: "Haryana 3-Wheeler MV Tax (5.5%)" },
    { code: "PB", pct: 6.0, label: "Punjab 3-Wheeler MV Tax (6%)" },
    { code: "MP", pct: 6.0, label: "Madhya Pradesh Three-Wheeler Tax (6%)" },
  ];
  const now = new Date();
  await prisma.pricingRule.createMany({
    data: [
      ...autoStates.map((st) => ({
        component: "ROAD_TAX" as const,
        stateCode: st.code,
        vehicleType: "AUTO" as const,
        fuels: [] as string[],
        usage: "PRIVATE" as const,
        conditions: {},
        calc: { type: "percent", base: "EX_SHOWROOM", rate: st.pct / 100 },
        label: st.label,
        effectiveFrom,
        priority: 10,
        sourceTitle: `${st.code} State Transport Three-Wheeler Tax Schedule`,
        isSample: false,
        status: "ACTIVE" as const,
        createdBy: "system:autos-loader",
        verifiedBy: "system:autos-loader",
        verifiedAt: now,
      })),
      {
        component: "ROAD_TAX" as const,
        stateCode: null,
        vehicleType: "AUTO" as const,
        fuels: ["ELECTRIC"],
        usage: "PRIVATE" as const,
        conditions: {},
        calc: { type: "exempt" },
        label: "EV Three-Wheeler Road Tax Exemption",
        effectiveFrom,
        priority: 20,
        sourceTitle: "State EV Policy — 100% Road Tax Waiver for Electric Three-Wheelers",
        isSample: false,
        status: "ACTIVE" as const,
        createdBy: "system:autos-loader",
        verifiedBy: "system:autos-loader",
        verifiedAt: now,
      },
      {
        component: "REGISTRATION" as const,
        stateCode: null,
        vehicleType: "AUTO" as const,
        fuels: [] as string[],
        usage: "PRIVATE" as const,
        conditions: {},
        calc: { type: "fixed", amount: 1000 },
        label: "RTO Three-Wheeler Registration Fee",
        effectiveFrom,
        priority: 0,
        sourceTitle: "Central Motor Vehicles Rules (CMVR) 1989 — Rule 81 (Three-Wheeler)",
        isSample: false,
        status: "ACTIVE" as const,
        createdBy: "system:autos-loader",
        verifiedBy: "system:autos-loader",
        verifiedAt: now,
      },
      {
        component: "RC_CARD" as const,
        stateCode: null,
        vehicleType: "AUTO" as const,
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
        createdBy: "system:autos-loader",
        verifiedBy: "system:autos-loader",
        verifiedAt: now,
      },
      {
        component: "HSRP" as const,
        stateCode: null,
        vehicleType: "AUTO" as const,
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
        createdBy: "system:autos-loader",
        verifiedBy: "system:autos-loader",
        verifiedAt: now,
      },
    ],
  });
}
