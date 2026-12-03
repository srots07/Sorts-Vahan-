import type { PrismaClient, ArticleKind } from "@prisma/client";

type SeedArticle = {
  kind: ArticleKind;
  title: string;
  slug: string;
  summary: string;
  coverUrl: string;
  tags: string[];
  readingMinutes: number;
  viewCount: number;
  hoursAgo: number;
  bodyMDX: string;
};

const SEED_ARTICLES: SeedArticle[] = [
  {
    kind: "NEWS",
    title: "Tata Motors inaugurates first automated vehicle scrapping facility in Eastern India",
    slug: "tata-motors-inaugurates-vehicle-scrapping-facility",
    summary:
      "The new Re.Wi.Re facility can dismantle up to 15,000 end-of-life passenger and commercial vehicles annually with zero-pollution recovery.",
    coverUrl: "/trucks/1617r.jpg",
    tags: ["Tata Motors", "Commercial", "Industry"],
    readingMinutes: 3,
    viewCount: 18420,
    hoursAgo: 4,
    bodyMDX: `## Key Highlights
- Automated dismantling capacity of up to 15,000 end-of-life vehicles per year
- Supports passenger cars, commercial trucks, pickups, and three-wheelers
- Digitally tracked Certificate of Deposit (CD) for new vehicle tax rebates

Tata Motors has expanded its Registered Vehicle Scrapping Facility (Re.Wi.Re) network to accelerate safe recycling of ageing commercial and passenger fleets across India.

## How Fleet Owners Benefit
Under India's National Vehicle Scrappage Policy, commercial fleet operators scrapping older BS3 and BS4 trucks receive a formal Certificate of Deposit, unlocking registration fee waivers and road-tax concessions when upgrading to BS6 OBD-II or electric commercial vehicles.

## Zero-Waste Dismantling Process
Each vehicle goes through automated fluid drainage, battery recovery, tyre separation, and high-grade steel baling so over 90% of vehicle weight re-enters the manufacturing supply chain.`,
  },
  {
    kind: "NEWS",
    title: "Electric 3-Wheeler sales surge 34% in FY26 led by Mahindra Treo and Bajaj RE E-Tec",
    slug: "electric-3-wheeler-sales-surge-india",
    summary:
      "Last-mile passenger and cargo fleet operators are rapidly shifting from CNG to LFP-powered electric auto rickshaws for lower per-km running costs.",
    coverUrl: "/brand/vehicle-types/ev-auto-rickshaw.png",
    tags: ["EV Auto", "3-Wheeler", "Mahindra", "Bajaj"],
    readingMinutes: 4,
    viewCount: 42150,
    hoursAgo: 11,
    bodyMDX: `## Key Highlights
- EV 3-wheeler adoption crosses 55% share in major tier-1 and tier-2 passenger corridors
- LFP battery packs now deliver 130–180 km real-world range per charge
- Running costs drop below ₹0.90/km compared to ₹3.20/km on CNG

Electric three-wheelers have become the fastest-electrifying vehicle segment in India, driven by strong unit economics for daily drivers and e-commerce logistics fleets.

## Passenger vs Cargo Growth
Models like the Mahindra Treo and Bajaj RE E-Tec 9.0 dominate urban passenger routes, while high-payload cargo 3-wheelers such as the Euler HiLoad EV are replacing small diesel carriers in intra-city delivery.

## State Subsidies & Financing
Zero road-tax exemptions in multiple states combined with 3-to-5-year battery warranties have shortened payback periods for owner-drivers to under 14 months.`,
  },
  {
    kind: "NEWS",
    title: "Tata Ace EV & Mini Truck segment sees record fleet orders across tier-2 logistics hubs",
    slug: "tata-ace-mini-truck-fleet-orders-surge",
    summary:
      "FMCG, dairy, and cold-chain distributors are expanding sub-2T mini truck and pickup fleets ahead of peak regional demand.",
    coverUrl: "/trucks/ace-gold.jpg",
    tags: ["Mini Truck", "Pickup", "Logistics"],
    readingMinutes: 3,
    viewCount: 27910,
    hoursAgo: 20,
    bodyMDX: `## Key Highlights
- Sub-2-tonne mini trucks remain the backbone of urban last-mile distribution
- Bi-fuel CNG + Petrol variants gain traction for inter-city feeder routes
- 1,000 kg payload EV mini trucks scheduled for expanded rollout

Small commercial vehicles (SCVs) continue to outperform overall freight growth as quick-commerce and regional warehousing expand beyond metro cities.

## Why Operators Prefer Compact Deck Lengths
Mini trucks and 3-wheeler goods carriers navigate narrow market lanes while delivering payloads between 500 kg and 1,200 kg with low maintenance intervals.`,
  },
  {
    kind: "NEWS",
    title: "Mahindra Bolero Pik-Up & Veero expand modular deck options for rural & urban freight",
    slug: "mahindra-pickup-veero-modular-deck-update",
    summary:
      "Updated payload ratings, CNG/Diesel powertrains, and ergonomic cabins aim to cut driver fatigue on long regional runs.",
    coverUrl: "/trucks/bolero-pik-up.jpg",
    tags: ["Pickup", "Mahindra", "Commercial"],
    readingMinutes: 4,
    viewCount: 31640,
    hoursAgo: 28,
    bodyMDX: `## Key Highlights
- Multiple deck lengths from 8.2 ft to 10 ft for agricultural and industrial cargo
- Available in Diesel and high-range CNG trims
- Reinforced leaf-spring suspension tuned for uneven regional highways

Pickup trucks bridge the gap between mini trucks and LCVs, offering rugged ladder-frame durability alongside higher highway cruising speeds.`,
  },
  {
    kind: "NEWS",
    title: "India's Highway Tractor-Trailer & Tipper demand rises on port and expressway projects",
    slug: "highway-tractor-trailer-tipper-demand-india",
    summary:
      "55-tonne GCW 4x2 tractor-trailers and 28-tonne 6x4 mining tippers record stronger fleet utilization on new freight corridors.",
    coverUrl: "/brand/vehicle-types/trailer.png",
    tags: ["Trucks", "Tipper", "Trailer"],
    readingMinutes: 5,
    viewCount: 19450,
    hoursAgo: 40,
    bodyMDX: `## Key Highlights
- 55T GCW tractor-trailers lead containerised port-to-ICD movement
- Automated Manual Transmission (AMT) options gain acceptance in heavy haulage
- Telematics and ADAS driver-monitoring roll out across flagship cabins

Infrastructure spending on dedicated freight corridors and expressways is driving fleet upgrades toward higher-horsepower 250–300 HP tractors and 16–20 CuM mining tippers.`,
  },
  {
    kind: "EXPERT_REVIEW",
    title: "2026 Electric SUV & Urban Crossover Road Test: Range, Charging & Real-World Comfort",
    slug: "electric-suv-urban-crossover-road-test",
    summary:
      "We test real-world highway efficiency, DC fast-charging curves, suspension tuning, and cabin tech across India's latest EV crossovers.",
    coverUrl: "/brand/vehicle-types/cars.png",
    tags: ["EV", "SUV", "Road Test"],
    readingMinutes: 6,
    viewCount: 71777,
    hoursAgo: 52,
    bodyMDX: `## Key Highlights
- Real-world mixed driving range consistently delivers 78–85% of MIDC claims
- 10–80% DC fast charging takes 35–42 minutes on 60 kW+ chargers
- Level 2 ADAS calibration shows smoother lane-keeping on marked expressways

Modern electric SUVs in the ₹15–22 Lakh bracket now offer genuine inter-city usability without range anxiety.

## Exterior Design & Cabin Space
Flush door handles, aero-optimised alloy wheels, and flat rear floors improve both aerodynamic drag and rear-seat legroom for family touring.

## Ride, Handling & ADAS
With battery packs mounted low in the floor, body roll stays well controlled while higher ground clearance handles broken tarmac effortlessly.`,
  },
  {
    kind: "EXPERT_REVIEW",
    title: "Performance Commuter & Supersport Motorcycles: Daily Usability vs Weekend Thrills",
    slug: "performance-motorcycles-daily-usability-review",
    summary:
      "Detailed comparison of riding posture, low-end tractability, heat management, and highway stability on India's latest sportbikes.",
    coverUrl: "/brand/vehicle-types/bikes.png",
    tags: ["Bikes", "Review", "Performance"],
    readingMinutes: 5,
    viewCount: 38900,
    hoursAgo: 68,
    bodyMDX: `## Key Highlights
- Slip-and-assist clutches make stop-and-go city traffic effortless
- Dual-channel ABS and traction control are now standard on leading models
- USD front forks improve mid-corner stability on fast sweepers

Today's entry-to-midweight sportbikes balance aggressive fairing styling with surprisingly forgiving ergonomics for daily commuting.`,
  },
];

let newsSeedPromise: Promise<void> | null = null;

export async function ensureNewsSeeded(prisma: PrismaClient): Promise<void> {
  if (newsSeedPromise) return newsSeedPromise;
  newsSeedPromise = runNewsSeed(prisma).catch((err) => {
    newsSeedPromise = null;
    throw err;
  });
  return newsSeedPromise;
}

async function runNewsSeed(prisma: PrismaClient): Promise<void> {
  const existingCount = await prisma.article.count({ where: { status: "PUBLISHED" } });
  if (existingCount >= 5) return;

  let author = await prisma.user.findFirst({
    where: { role: { in: ["SUPER_ADMIN", "ADMIN", "EDITOR"] } },
    select: { id: true },
  });
  if (!author) {
    author = await prisma.user.findFirst({ select: { id: true } });
  }
  if (!author) return;

  const now = Date.now();
  for (const a of SEED_ARTICLES) {
    await prisma.article.upsert({
      where: { slug: a.slug },
      update: {},
      create: {
        kind: a.kind,
        title: a.title,
        slug: a.slug,
        summary: a.summary,
        bodyMDX: a.bodyMDX,
        coverUrl: a.coverUrl,
        authorId: author.id,
        status: "PUBLISHED",
        publishAt: new Date(now - a.hoursAgo * 3600 * 1000),
        tags: a.tags,
        modelIds: [],
        brandIds: [],
        readingMinutes: a.readingMinutes,
        viewCount: a.viewCount,
      },
    });
  }
}
