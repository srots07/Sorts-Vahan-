/**
 * Sample data for LOCAL / DEV databases only. It deletes the rows it manages (catalogue, articles, ads, leads, users
 * and everything linked to users), then creates sample data and four users with well-known passwords (Admin@123 ...).
 * Refuses NODE_ENV=production and any remote database not named in SEED_ALLOW_REMOTE (scripts/db/targets.mjs).
 *
 *   npm run db:seed
 */
import { PrismaClient, VehicleType, BrandType, ModelStatus, MediaKind, ArticleKind, PublishStatus, AdPlacement, AdStatus, ReviewStatus, UserRole, AccountStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import { CUSTOMER_ROLE, MASTER_PERMISSIONS, ROLE_PERMISSION_DEFAULTS } from "../src/lib/rbac-catalog";
import { assertSeedTarget } from "../scripts/db/targets.mjs";

let target: ReturnType<typeof assertSeedTarget>;
try {
  target = assertSeedTarget("prisma/seed.ts");
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
}

const prisma = new PrismaClient();

const CAR_IMAGES = [
  "https://images.unsplash.com/photo-1549317661-bd82d83b72df?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1583121274602-3e2820c69888?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1605559424843-9e4c228bf1c2?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1200&q=80",
];

const BIKE_IMAGES = [
  "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1449426468159-d96dbf08f19f?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1591637333184-19aa84b3e01f?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1609630875171-b1321377aa65?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=1200&q=80",
];

const INTERIOR_IMAGES = [
  "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1000&q=80",
  "https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=1000&q=80",
];

const CAR_BRANDS = [
  { name: "Tata", slug: "tata", country: "India", about: "Indian automotive giant leading in 5-star safety and EVs." },
  { name: "Maruti Suzuki", slug: "maruti-suzuki", country: "India / Japan", about: "India's largest passenger carmaker known for fuel efficiency and service reach." },
  { name: "Mahindra", slug: "mahindra", country: "India", about: "Iconic Indian SUV maker blending rugged capability with modern tech." },
  { name: "Hyundai", slug: "hyundai", country: "South Korea", about: "Feature-rich hatchbacks, sedans, and SUVs tailored for India." },
  { name: "Kia", slug: "kia", country: "South Korea", about: "Bold design and connected-car technology across SUVs and MPVs." },
  { name: "Toyota", slug: "toyota", country: "Japan", about: "Renowned for hybrid powertrains and unmatched reliability." },
  { name: "Honda", slug: "honda", country: "Japan", about: "Refined i-VTEC and e:HEV hybrid sedans and SUVs." },
  { name: "MG", slug: "mg", country: "UK / China", about: "Tech-forward SUVs and accessible electric vehicles." },
  { name: "Skoda", slug: "skoda", country: "Czechia", about: "European driving dynamics and turbo-petrol engineering." },
  { name: "Volkswagen", slug: "volkswagen", country: "Germany", about: "Precision German engineering with 5-star Global NCAP safety." },
  { name: "BYD", slug: "byd", country: "China", about: "Global EV leader with Blade Battery technology." },
  { name: "BMW", slug: "bmw", country: "Germany", about: "Luxury performance sedans, SAVs, and i-series EVs." },
  { name: "Mercedes-Benz", slug: "mercedes-benz", country: "Germany", about: "Benchmark luxury, comfort, and EQ electric mobility." },
  { name: "Citroen", slug: "citroen", country: "France", about: "Distinctive styling and plush suspension comfort." },
  { name: "Nissan", slug: "nissan", country: "Japan", about: "Compact SUVs with high value and turbo performance." },
];

const BIKE_BRANDS = [
  { name: "Royal Enfield", slug: "royal-enfield", country: "India", about: "Heritage modern-classic thumpers, cruisers, and adventure tourers." },
  { name: "Yamaha", slug: "yamaha", country: "Japan", about: "Track-bred R-series supersports and agile streetfighters." },
  { name: "KTM", slug: "ktm", country: "Austria", about: "Ready-to-Race naked streetfighters and adventure machines." },
  { name: "Bajaj", slug: "bajaj", country: "India", about: "Pulsar performance icons, Dominar tourers, and Chetak EV." },
  { name: "TVS", slug: "tvs", country: "India", about: "Apache racing DNA, Jupiter scooters, and iQube electric." },
  { name: "Hero", slug: "hero", country: "India", about: "World's largest two-wheeler maker from commuters to Xpulse." },
  { name: "Honda Two-Wheelers", slug: "honda-bikes", country: "Japan", about: "Activa reliability, CB350 classics, and Hornet street bikes." },
  { name: "Suzuki Two-Wheelers", slug: "suzuki-bikes", country: "Japan", about: "Gixxer performance and Access 125 refinement." },
  { name: "Ather", slug: "ather", country: "India", about: "Intelligent performance electric scooters built in Bengaluru." },
  { name: "Ola Electric", slug: "ola-electric", country: "India", about: "High-range connected electric scooters and motorcycles." },
  { name: "Triumph", slug: "triumph", country: "UK", about: "British roadsters, scramblers, and Speed 400 series." },
  { name: "Kawasaki", slug: "kawasaki", country: "Japan", about: "Ninja sportbikes and Z-series inline-four streetfighters." },
  { name: "Jawa", slug: "jawa", country: "India / Czechia", about: "Neo-retro roadsters and bobbers with classic silhouette." },
  { name: "Yezdi", slug: "yezdi", country: "India", about: "Scramblers, roadsters, and adventure motorcycles." },
  { name: "Aprilia", slug: "aprilia", country: "Italy", about: "Italian supersport RS 457 and sporty SR scooters." },
  { name: "Ultraviolette", slug: "ultraviolette", country: "India", about: "Aviation-inspired high-performance electric motorcycles." },
  { name: "Harley-Davidson", slug: "harley-davidson", country: "USA", about: "Iconic American cruisers and X440 co-developed for India." },
  { name: "Ducati", slug: "ducati", country: "Italy", about: "Exotic Italian superbikes, Monsters, and Multistradas." },
  { name: "BMW Motorrad", slug: "bmw-motorrad", country: "Germany", about: "G 310 series and flagship GS adventure tourers." },
  { name: "Vespa", slug: "vespa", country: "Italy", about: "Timeless monocoque steel-body lifestyle scooters." },
];

const CAR_MODELS_SEED = [
  { brand: "tata", name: "Nexon", bodyType: "SUV", segment: "Compact SUV", status: "LAUNCHED", base: 800000, top: 1550000, fuel: "Petrol", hero: true, score: 8.8 },
  { brand: "tata", name: "Nexon EV", bodyType: "SUV", segment: "Electric SUV", status: "LAUNCHED", base: 1249000, top: 1719000, fuel: "Electric", hero: false, score: 8.9 },
  { brand: "tata", name: "Punch", bodyType: "SUV", segment: "Micro SUV", status: "LAUNCHED", base: 613000, top: 1020000, fuel: "Petrol", hero: false, score: 8.5 },
  { brand: "tata", name: "Harrier", bodyType: "SUV", segment: "Mid-Size SUV", status: "LAUNCHED", base: 1499000, top: 2589000, fuel: "Diesel", hero: false, score: 8.6 },
  { brand: "tata", name: "Sierra EV", bodyType: "SUV", segment: "Electric SUV", status: "UPCOMING", base: 2200000, top: 2800000, fuel: "Electric", hero: false, score: 8.7 },
  { brand: "maruti-suzuki", name: "Swift", bodyType: "Hatchback", segment: "Compact Hatchback", status: "LAUNCHED", base: 649000, top: 964000, fuel: "Petrol", hero: false, score: 8.3 },
  { brand: "maruti-suzuki", name: "Brezza", bodyType: "SUV", segment: "Compact SUV", status: "LAUNCHED", base: 834000, top: 1414000, fuel: "Petrol", hero: false, score: 8.4 },
  { brand: "maruti-suzuki", name: "Grand Vitara", bodyType: "SUV", segment: "Mid-Size SUV", status: "LAUNCHED", base: 1099000, top: 2009000, fuel: "Hybrid", hero: false, score: 8.5 },
  { brand: "maruti-suzuki", name: "eVX", bodyType: "SUV", segment: "Electric SUV", status: "UPCOMING", base: 1800000, top: 2400000, fuel: "Electric", hero: false, score: 8.6 },
  { brand: "mahindra", name: "XUV700", bodyType: "SUV", segment: "Mid-Size SUV", status: "LAUNCHED", base: 1399000, top: 2514000, fuel: "Petrol", hero: false, score: 9.0 },
  { brand: "mahindra", name: "Thar Roxx", bodyType: "SUV", segment: "Off-Road SUV", status: "LAUNCHED", base: 1299000, top: 2249000, fuel: "Diesel", hero: false, score: 8.9 },
  { brand: "mahindra", name: "BE 6", bodyType: "SUV", segment: "Electric SUV", status: "LAUNCHED", base: 1890000, top: 2690000, fuel: "Electric", hero: false, score: 9.1 },
  { brand: "hyundai", name: "Creta", bodyType: "SUV", segment: "Mid-Size SUV", status: "LAUNCHED", base: 1100000, top: 2030000, fuel: "Petrol", hero: false, score: 8.9 },
  { brand: "hyundai", name: "i20", bodyType: "Hatchback", segment: "Premium Hatchback", status: "LAUNCHED", base: 704000, top: 1121000, fuel: "Petrol", hero: false, score: 8.2 },
  { brand: "hyundai", name: "Creta Electric", bodyType: "SUV", segment: "Electric SUV", status: "UPCOMING", base: 1799000, top: 2350000, fuel: "Electric", hero: false, score: 8.7 },
  { brand: "kia", name: "Seltos", bodyType: "SUV", segment: "Mid-Size SUV", status: "LAUNCHED", base: 1090000, top: 2045000, fuel: "Petrol", hero: false, score: 8.7 },
  { brand: "kia", name: "Sonet", bodyType: "SUV", segment: "Compact SUV", status: "LAUNCHED", base: 799000, top: 1577000, fuel: "Petrol", hero: false, score: 8.5 },
  { brand: "kia", name: "Syros", bodyType: "SUV", segment: "Compact SUV", status: "UPCOMING", base: 950000, top: 1650000, fuel: "Petrol", hero: false, score: 8.4 },
  { brand: "toyota", name: "Innova Hycross", bodyType: "MPV", segment: "Premium MPV", status: "LAUNCHED", base: 1977000, top: 3098000, fuel: "Hybrid", hero: false, score: 9.0 },
  { brand: "toyota", name: "Fortuner", bodyType: "SUV", segment: "Full-Size SUV", status: "LAUNCHED", base: 3343000, top: 5144000, fuel: "Diesel", hero: false, score: 8.6 },
  { brand: "honda", name: "City", bodyType: "Sedan", segment: "Mid-Size Sedan", status: "LAUNCHED", base: 1182000, top: 1635000, fuel: "Petrol", hero: false, score: 8.5 },
  { brand: "honda", name: "Elevate", bodyType: "SUV", segment: "Mid-Size SUV", status: "LAUNCHED", base: 1169000, top: 1671000, fuel: "Petrol", hero: false, score: 8.3 },
  { brand: "mg", name: "Windsor EV", bodyType: "MPV", segment: "Electric Crossover", status: "LAUNCHED", base: 1350000, top: 1550000, fuel: "Electric", hero: false, score: 8.6 },
  { brand: "mg", name: "Cyberster", bodyType: "Coupe", segment: "Electric Roadster", status: "UPCOMING", base: 5500000, top: 6500000, fuel: "Electric", hero: false, score: 8.9 },
  { brand: "skoda", name: "Kylaq", bodyType: "SUV", segment: "Compact SUV", status: "LAUNCHED", base: 789000, top: 1440000, fuel: "Petrol", hero: false, score: 8.7 },
  { brand: "volkswagen", name: "Virtus", bodyType: "Sedan", segment: "Mid-Size Sedan", status: "LAUNCHED", base: 1156000, top: 1940000, fuel: "Petrol", hero: false, score: 8.8 },
  { brand: "byd", name: "Seal", bodyType: "Sedan", segment: "Electric Sedan", status: "LAUNCHED", base: 4100000, top: 5300000, fuel: "Electric", hero: false, score: 9.0 },
  { brand: "bmw", name: "i4", bodyType: "Sedan", segment: "Luxury Electric", status: "LAUNCHED", base: 7250000, top: 7750000, fuel: "Electric", hero: false, score: 9.1 },
  { brand: "citroen", name: "Basalt", bodyType: "Coupe", segment: "SUV Coupe", status: "LAUNCHED", base: 799000, top: 1383000, fuel: "Petrol", hero: false, score: 8.1 },
  { brand: "nissan", name: "Magnite", bodyType: "SUV", segment: "Compact SUV", status: "LAUNCHED", base: 599000, top: 1150000, fuel: "Petrol", hero: false, score: 8.2 },
];

const BIKE_MODELS_SEED = [
  { brand: "royal-enfield", name: "Classic 350", bodyType: "Cruiser", segment: "350cc Classic", status: "LAUNCHED", base: 193000, top: 230000, fuel: "Petrol", cc: 349, hero: true, score: 8.9 },
  { brand: "royal-enfield", name: "Himalayan 450", bodyType: "Adventure", segment: "Adventure Tourer", status: "LAUNCHED", base: 285000, top: 298000, fuel: "Petrol", cc: 452, hero: false, score: 9.1 },
  { brand: "royal-enfield", name: "Continental GT 650", bodyType: "Cafe Racer", segment: "650cc Twin", status: "LAUNCHED", base: 319000, top: 345000, fuel: "Petrol", cc: 648, hero: false, score: 8.8 },
  { brand: "royal-enfield", name: "Flying Flea C6", bodyType: "Electric", segment: "Electric Cruiser", status: "UPCOMING", base: 260000, top: 290000, fuel: "Electric", cc: 0, hero: false, score: 8.7 },
  { brand: "yamaha", name: "R15 V4", bodyType: "Sports", segment: "155cc Supersport", status: "LAUNCHED", base: 182000, top: 198000, fuel: "Petrol", cc: 155, hero: false, score: 8.9 },
  { brand: "yamaha", name: "MT-15 V2", bodyType: "Street", segment: "155cc Streetfighter", status: "LAUNCHED", base: 168000, top: 174000, fuel: "Petrol", cc: 155, hero: false, score: 8.7 },
  { brand: "ktm", name: "Duke 390", bodyType: "Street", segment: "400cc Streetfighter", status: "LAUNCHED", base: 313000, top: 318000, fuel: "Petrol", cc: 399, hero: false, score: 9.2 },
  { brand: "ktm", name: "390 Adventure", bodyType: "Adventure", segment: "Adventure Tourer", status: "UPCOMING", base: 360000, top: 390000, fuel: "Petrol", cc: 399, hero: false, score: 9.0 },
  { brand: "bajaj", name: "Pulsar NS400Z", bodyType: "Street", segment: "400cc Street", status: "LAUNCHED", base: 185000, top: 192000, fuel: "Petrol", cc: 373, hero: false, score: 8.6 },
  { brand: "bajaj", name: "Chetak 3501", bodyType: "Scooter", segment: "Electric Scooter", status: "LAUNCHED", base: 120000, top: 135000, fuel: "Electric", cc: 0, hero: false, score: 8.4 },
  { brand: "tvs", name: "Apache RTR 310", bodyType: "Street", segment: "310cc Street", status: "LAUNCHED", base: 243000, top: 272000, fuel: "Petrol", cc: 312, hero: false, score: 8.8 },
  { brand: "tvs", name: "Jupiter 110", bodyType: "Scooter", segment: "Family Scooter", status: "LAUNCHED", base: 73700, top: 87250, fuel: "Petrol", cc: 113, hero: false, score: 8.6 },
  { brand: "tvs", name: "iQube ST", bodyType: "Scooter", segment: "Electric Scooter", status: "LAUNCHED", base: 135000, top: 185000, fuel: "Electric", cc: 0, hero: false, score: 8.5 },
  { brand: "hero", name: "Splendor Plus", bodyType: "Commuter", segment: "100cc Commuter", status: "LAUNCHED", base: 75441, top: 78286, fuel: "Petrol", cc: 97, hero: false, score: 8.4 },
  { brand: "hero", name: "Xpulse 210", bodyType: "Adventure", segment: "Dual-Sport", status: "UPCOMING", base: 175000, top: 195000, fuel: "Petrol", cc: 210, hero: false, score: 8.7 },
  { brand: "honda-bikes", name: "Activa 6G", bodyType: "Scooter", segment: "110cc Scooter", status: "LAUNCHED", base: 76684, top: 82684, fuel: "Petrol", cc: 109, hero: false, score: 8.5 },
  { brand: "honda-bikes", name: "CB350 RS", bodyType: "Scrambler", segment: "350cc Neo-Retro", status: "LAUNCHED", base: 215000, top: 218000, fuel: "Petrol", cc: 348, hero: false, score: 8.7 },
  { brand: "suzuki-bikes", name: "Access 125", bodyType: "Scooter", segment: "125cc Scooter", status: "LAUNCHED", base: 80700, top: 91300, fuel: "Petrol", cc: 124, hero: false, score: 8.6 },
  { brand: "suzuki-bikes", name: "Burgman Street EX", bodyType: "Maxi-Scooter", segment: "125cc Maxi-Scooter", status: "LAUNCHED", base: 114000, top: 116000, fuel: "Petrol", cc: 124, hero: false, score: 8.4 },
  { brand: "ather", name: "450X", bodyType: "Scooter", segment: "Performance EV Scooter", status: "LAUNCHED", base: 140599, top: 154999, fuel: "Electric", cc: 0, hero: false, score: 9.0 },
  { brand: "ather", name: "Rizta", bodyType: "Scooter", segment: "Family EV Scooter", status: "LAUNCHED", base: 109999, top: 144999, fuel: "Electric", cc: 0, hero: false, score: 8.8 },
  { brand: "ola-electric", name: "S1 Pro", bodyType: "Scooter", segment: "Electric Scooter", status: "LAUNCHED", base: 129999, top: 134999, fuel: "Electric", cc: 0, hero: false, score: 8.3 },
  { brand: "ola-electric", name: "Roadster Pro", bodyType: "Electric", segment: "Electric Street", status: "UPCOMING", base: 199999, top: 249999, fuel: "Electric", cc: 0, hero: false, score: 8.5 },
  { brand: "triumph", name: "Speed 400", bodyType: "Street", segment: "400cc Roadster", status: "LAUNCHED", base: 234000, top: 240000, fuel: "Petrol", cc: 398, hero: false, score: 9.1 },
  { brand: "triumph", name: "Scrambler 400 X", bodyType: "Scrambler", segment: "400cc Scrambler", status: "LAUNCHED", base: 264000, top: 267000, fuel: "Petrol", cc: 398, hero: false, score: 9.0 },
  { brand: "kawasaki", name: "Ninja ZX-6R", bodyType: "Super Bike", segment: "600cc Supersport", status: "LAUNCHED", base: 1120000, top: 1150000, fuel: "Petrol", cc: 636, hero: false, score: 9.3 },
  { brand: "aprilia", name: "RS 457", bodyType: "Sports", segment: "450cc Twin Sport", status: "LAUNCHED", base: 410000, top: 420000, fuel: "Petrol", cc: 457, hero: false, score: 9.2 },
  { brand: "ultraviolette", name: "F77 Mach 2", bodyType: "Electric", segment: "Electric Sport", status: "LAUNCHED", base: 299000, top: 399000, fuel: "Electric", cc: 0, hero: false, score: 8.9 },
  { brand: "harley-davidson", name: "X440", bodyType: "Cruiser", segment: "440cc Roadster", status: "LAUNCHED", base: 239500, top: 279500, fuel: "Petrol", cc: 440, hero: false, score: 8.5 },
  { brand: "vespa", name: "VXL 125", bodyType: "Scooter", segment: "Lifestyle Scooter", status: "LAUNCHED", base: 132000, top: 138000, fuel: "Petrol", cc: 124, hero: false, score: 8.1 },
];

/**
 * RBAC reference data, same rules as ensureRbacSeeded(): add what is missing, never strip permissions an admin changed,
 * SUPER_ADMIN always holds every permission. Also creates the customer role (no permissions).
 */
async function seedRbac() {
  for (const p of MASTER_PERMISSIONS) {
    await prisma.permission.upsert({ where: { key: p.key }, update: {}, create: p });
  }
  const permIdByKey = new Map((await prisma.permission.findMany({ select: { id: true, key: true } })).map((p) => [p.key, p.id]));

  const roles: Array<[string, { name: string; description: string; perms: string[] }]> = [
    ...Object.entries(ROLE_PERMISSION_DEFAULTS),
    [CUSTOMER_ROLE.key, { name: CUSTOMER_ROLE.name, description: CUSTOMER_ROLE.description, perms: [] }],
  ];
  for (const [key, def] of roles) {
    const role = await prisma.roleRecord.upsert({
      where: { key },
      update: {},
      create: { key, name: def.name, description: def.description, isSystem: true },
    });
    const isSuperAdmin = key === "SUPER_ADMIN";
    if (!isSuperAdmin && (await prisma.rolePermission.count({ where: { roleId: role.id } })) > 0) continue;
    const data = (isSuperAdmin ? [...permIdByKey.keys()] : def.perms).flatMap((k) => {
      const permissionId = permIdByKey.get(k);
      return permissionId ? [{ roleId: role.id, permissionId }] : [];
    });
    if (data.length > 0) await prisma.rolePermission.createMany({ data, skipDuplicates: true });
  }
}

async function main() {
  console.log(`Seeding ${target.local ? "local" : "remote"} database ${target.endpoint}/${target.database} ...`);

  // Clear existing data in dependency order
  await prisma.auditLog.deleteMany();
  await prisma.adEvent.deleteMany();
  await prisma.ad.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.launchAlert.deleteMany();
  await prisma.specReport.deleteMany();
  await prisma.review.deleteMany();
  await prisma.article.deleteMany();
  await prisma.dealer.deleteMany();
  await prisma.fAQ.deleteMany();
  await prisma.media.deleteMany();
  await prisma.colour.deleteMany();
  await prisma.priceHistory.deleteMany();
  await prisma.variant.deleteMany();
  await prisma.model.deleteMany();
  await prisma.brand.deleteMany();
  await prisma.onRoadRule.deleteMany();
  await prisma.city.deleteMany();
  // Everything linked to a user goes before the users (most of these cascade; deleting them explicitly keeps the order safe).
  await prisma.adminSession.deleteMany();
  await prisma.loginHistory.deleteMany();
  await prisma.userRoleAssignment.deleteMany();
  await prisma.accessRequest.deleteMany();
  await prisma.consentLog.deleteMany();
  await prisma.privacyRequest.deleteMany();
  await prisma.contactMessage.deleteMany();
  await prisma.user.deleteMany();

  // 1. RBAC reference data, then users. Staff start without 2FA and are sent to /admin/setup-2fa on first login.
  await seedRbac();

  const adminHash = await bcrypt.hash("Admin@123", 10);
  const editorHash = await bcrypt.hash("Editor@123", 10);
  const userHash = await bcrypt.hash("User@123", 10);
  const account = { status: AccountStatus.ACTIVE, twoFaEnabled: false, emailVerifiedAt: new Date() };

  const adminUser = await prisma.user.create({
    data: { name: "Arjun Mehta", email: "admin@gaadihub.in", phone: "9876543210", passwordHash: adminHash, role: UserRole.SUPER_ADMIN, ...account },
  });
  const editorUser = await prisma.user.create({
    data: { name: "Priya Nair", email: "editor@gaadihub.in", phone: "9876543211", passwordHash: editorHash, role: UserRole.EDITOR, ...account },
  });
  const adsUser = await prisma.user.create({
    data: { name: "Vikram Rao", email: "ads@gaadihub.in", phone: "9876543212", passwordHash: editorHash, role: UserRole.AD_MANAGER, ...account },
  });
  const normalUser = await prisma.user.create({
    data: { name: "Rahul Sharma", email: "rahul@example.com", phone: "9811122233", passwordHash: userHash, role: UserRole.USER, ...account },
  });

  // Permissions come only from user_roles: give each seeded user the role matching User.role.
  const roleIdByKey = new Map((await prisma.roleRecord.findMany({ select: { id: true, key: true } })).map((r) => [r.key, r.id]));
  await prisma.userRoleAssignment.createMany({
    data: [adminUser, editorUser, adsUser, normalUser].map((u) => {
      const roleId = roleIdByKey.get(u.role);
      if (!roleId) throw new Error(`Role ${u.role} is missing after seeding RBAC`);
      return { userId: u.id, roleId, assignedBy: "seed" };
    }),
  });

  // 2. Cities & OnRoad Rules
  const citiesData = [
    { name: "Mumbai", slug: "mumbai", state: "Maharashtra", isPopular: true },
    { name: "Delhi", slug: "delhi", state: "Delhi", isPopular: true },
    { name: "Bangalore", slug: "bangalore", state: "Karnataka", isPopular: true },
    { name: "Hyderabad", slug: "hyderabad", state: "Telangana", isPopular: true },
    { name: "Chennai", slug: "chennai", state: "Tamil Nadu", isPopular: true },
    { name: "Pune", slug: "pune", state: "Maharashtra", isPopular: true },
    { name: "Kolkata", slug: "kolkata", state: "West Bengal", isPopular: false },
    { name: "Ahmedabad", slug: "ahmedabad", state: "Gujarat", isPopular: false },
    { name: "Jaipur", slug: "jaipur", state: "Rajasthan", isPopular: false },
    { name: "Kochi", slug: "kochi", state: "Kerala", isPopular: false },
  ];
  const cities = await Promise.all(citiesData.map((c) => prisma.city.create({ data: c })));
  const cityMap = Object.fromEntries(cities.map((c) => [c.slug, c]));

  const states = [
    { state: "Maharashtra", carRto: 11, bikeRto: 10 },
    { state: "Delhi", carRto: 8, bikeRto: 8 },
    { state: "Karnataka", carRto: 14, bikeRto: 12 },
    { state: "Telangana", carRto: 12, bikeRto: 9 },
    { state: "Tamil Nadu", carRto: 10, bikeRto: 8 },
    { state: "West Bengal", carRto: 10, bikeRto: 10 },
    { state: "Gujarat", carRto: 6, bikeRto: 6 },
    { state: "Rajasthan", carRto: 8, bikeRto: 8 },
    { state: "Kerala", carRto: 12, bikeRto: 10 },
  ];
  for (const s of states) {
    await prisma.onRoadRule.createMany({
      data: [
        { state: s.state, type: VehicleType.CAR, fuel: "ALL", priceFrom: 0, priceTo: 100000000, rtoPct: s.carRto, insurancePct: 4.2, fixedFees: 2500 },
        { state: s.state, type: VehicleType.CAR, fuel: "ELECTRIC", priceFrom: 0, priceTo: 100000000, rtoPct: s.state === "Maharashtra" || s.state === "Delhi" ? 0 : 4, insurancePct: 4.0, fixedFees: 2000 },
        { state: s.state, type: VehicleType.BIKE, fuel: "ALL", priceFrom: 0, priceTo: 10000000, rtoPct: s.bikeRto, insurancePct: 5.5, fixedFees: 1200 },
        { state: s.state, type: VehicleType.BIKE, fuel: "ELECTRIC", priceFrom: 0, priceTo: 10000000, rtoPct: 0, insurancePct: 4.5, fixedFees: 1000 },
      ],
    });
  }

  // 3. Brands
  const brandMap: Record<string, { id: string; name: string; slug: string }> = {};
  for (const b of CAR_BRANDS) {
    const created = await prisma.brand.create({
      data: {
        name: b.name,
        slug: b.slug,
        type: BrandType.CAR,
        logo: `https://ui-avatars.com/api/?name=${encodeURIComponent(b.name)}&background=1F3FD1&color=fff&bold=true&size=128`,
        country: b.country,
        about: b.about,
      },
    });
    brandMap[b.slug] = created;
  }
  for (const b of BIKE_BRANDS) {
    const created = await prisma.brand.create({
      data: {
        name: b.name,
        slug: b.slug,
        type: BrandType.BIKE,
        logo: `https://ui-avatars.com/api/?name=${encodeURIComponent(b.name)}&background=FF5A36&color=fff&bold=true&size=128`,
        country: b.country,
        about: b.about,
      },
    });
    brandMap[b.slug] = created;
  }

  // 4. Models (30 Cars + 30 Bikes)
  const createdModels: Array<{ id: string; slug: string; name: string; type: VehicleType; brandId: string }> = [];

  for (let i = 0; i < CAR_MODELS_SEED.length; i++) {
    const m = CAR_MODELS_SEED[i];
    const brand = brandMap[m.brand];
    const slug = `${m.brand}-${m.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
    const isUpcoming = m.status === "UPCOMING";
    const imgMain = CAR_IMAGES[i % CAR_IMAGES.length];
    const imgAlt = CAR_IMAGES[(i + 2) % CAR_IMAGES.length];

    const model = await prisma.model.create({
      data: {
        brandId: brand.id,
        type: VehicleType.CAR,
        name: m.name,
        slug: m.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        bodyType: m.bodyType,
        segment: m.segment,
        status: isUpcoming ? ModelStatus.UPCOMING : ModelStatus.LAUNCHED,
        launchDate: isUpcoming ? new Date(Date.now() + (30 + i * 7) * 86400000) : new Date(Date.now() - (i * 15 + 10) * 86400000),
        expectedPriceMin: isUpcoming ? m.base : null,
        expectedPriceMax: isUpcoming ? m.top : null,
        heroFeatured: m.hero,
        popularity: 95 - i,
        expertScore: m.score,
        expertScores: { design: 8.8, performance: 8.6, comfort: 8.9, mileage: 8.4, value: 8.7, safety: 9.0 },
        summary: `${brand.name} ${m.name} is a standout ${m.segment} offering strong road presence, refined ${m.fuel.toLowerCase()} performance, and modern connected safety.`,
        pros: [
          "Strong build quality and high safety credentials",
          "Feature-loaded cabin with crisp infotainment",
          "Composed ride quality over broken Indian roads",
        ],
        cons: [
          "Waiting periods on popular automatic variants",
          "Rear middle seat best suited for shorter trips",
        ],
        verdict: `The ${brand.name} ${m.name} hits the sweet spot for Indian families seeking style, safety, and everyday practicality.`,
        isSample: true,
        variants: {
          create: [
            {
              name: "Smart",
              fuel: m.fuel,
              transmission: m.fuel === "Electric" ? "Automatic" : "Manual",
              exShowroomPrice: m.base,
              isBase: true,
              isTop: false,
              specs: {
                engineCc: m.fuel === "Electric" ? 0 : 1199,
                powerBhp: m.fuel === "Electric" ? 143 : 118,
                torqueNm: m.fuel === "Electric" ? 215 : 170,
                mileageArai: m.fuel === "Electric" ? 0 : 17.4,
                rangeKm: m.fuel === "Electric" ? 465 : 0,
                batteryKwh: m.fuel === "Electric" ? 45 : 0,
                seating: 5,
                bootL: 382,
                groundClearanceMm: 208,
                lengthMm: 3995,
                widthMm: 1804,
                heightMm: 1620,
                wheelbaseMm: 2498,
                airbags: 6,
                ncapRating: "5 Star Global NCAP",
                adas: "Level 1",
              },
              features: { sunroof: false, cruiseControl: true, wirelessCharger: false, camera360: false, ventilatedSeats: false },
            },
            {
              name: "Creative+",
              fuel: m.fuel,
              transmission: "Automatic",
              exShowroomPrice: Math.round((m.base + m.top) / 2),
              isBase: false,
              isTop: false,
              specs: {
                engineCc: m.fuel === "Electric" ? 0 : 1199,
                powerBhp: m.fuel === "Electric" ? 143 : 118,
                torqueNm: m.fuel === "Electric" ? 215 : 170,
                mileageArai: m.fuel === "Electric" ? 0 : 17.1,
                rangeKm: m.fuel === "Electric" ? 465 : 0,
                batteryKwh: m.fuel === "Electric" ? 45 : 0,
                seating: 5,
                bootL: 382,
                groundClearanceMm: 208,
                lengthMm: 3995,
                widthMm: 1804,
                heightMm: 1620,
                wheelbaseMm: 2498,
                airbags: 6,
                ncapRating: "5 Star Global NCAP",
                adas: "Level 2",
              },
              features: { sunroof: true, cruiseControl: true, wirelessCharger: true, camera360: true, ventilatedSeats: false },
            },
            {
              name: "Fearless+ S",
              fuel: m.fuel,
              transmission: "Automatic",
              exShowroomPrice: m.top,
              isBase: false,
              isTop: true,
              specs: {
                engineCc: m.fuel === "Electric" ? 0 : 1497,
                powerBhp: m.fuel === "Electric" ? 168 : 148,
                torqueNm: m.fuel === "Electric" ? 250 : 260,
                mileageArai: m.fuel === "Electric" ? 0 : 19.2,
                rangeKm: m.fuel === "Electric" ? 510 : 0,
                batteryKwh: m.fuel === "Electric" ? 55 : 0,
                seating: 5,
                bootL: 382,
                groundClearanceMm: 208,
                lengthMm: 3995,
                widthMm: 1804,
                heightMm: 1620,
                wheelbaseMm: 2498,
                airbags: 6,
                ncapRating: "5 Star Global NCAP",
                adas: "Level 2",
              },
              features: { sunroof: true, cruiseControl: true, wirelessCharger: true, camera360: true, ventilatedSeats: true },
            },
          ],
        },
        colours: {
          create: [
            { name: "Cobalt Blue", hex: "#1F3FD1", imageUrl: imgMain, priceDelta: 0 },
            { name: "Coral Flame", hex: "#FF5A36", hex2: "#10131F", imageUrl: imgAlt, priceDelta: 15000 },
            { name: "Pristine White", hex: "#F4F6FA", imageUrl: imgMain, priceDelta: 0 },
            { name: "Daytona Grey", hex: "#4B5263", imageUrl: imgAlt, priceDelta: 0 },
          ],
        },
        media: {
          create: [
            { kind: MediaKind.EXTERIOR, url: imgMain, alt: `${brand.name} ${m.name} front three-quarter`, order: 1 },
            { kind: MediaKind.EXTERIOR, url: imgAlt, alt: `${brand.name} ${m.name} side profile`, order: 2 },
            { kind: MediaKind.INTERIOR, url: INTERIOR_IMAGES[0], alt: `${brand.name} ${m.name} dashboard`, order: 3 },
            { kind: MediaKind.DASHBOARD, url: INTERIOR_IMAGES[1], alt: `${brand.name} ${m.name} digital cluster`, order: 4 },
            { kind: MediaKind.SEATS, url: INTERIOR_IMAGES[0], alt: `${brand.name} ${m.name} seating`, order: 5 },
            { kind: MediaKind.BOOT, url: imgAlt, alt: `${brand.name} ${m.name} boot space`, order: 6 },
          ],
        },
        faqs: {
          create: [
            { question: `What is the on-road price of ${brand.name} ${m.name}?`, answer: `The ${brand.name} ${m.name} ex-showroom price starts at ₹${(m.base / 100000).toFixed(2)} Lakh. On-road prices vary by city RTO and insurance.`, order: 1 },
            { question: `What is the mileage / range of ${brand.name} ${m.name}?`, answer: m.fuel === "Electric" ? `It delivers an ARAI-certified range of up to 510 km on a single charge.` : `It offers an ARAI-certified mileage of 17.4 to 19.2 kmpl depending on the variant.`, order: 2 },
            { question: `Does ${brand.name} ${m.name} get 6 airbags and ADAS?`, answer: `Yes, 6 airbags are standard across variants and top trims add Level 2 ADAS features.`, order: 3 },
          ],
        },
      },
    });
    createdModels.push({ id: model.id, slug: `${slug}`, name: m.name, type: VehicleType.CAR, brandId: brand.id });
  }

  for (let i = 0; i < BIKE_MODELS_SEED.length; i++) {
    const m = BIKE_MODELS_SEED[i];
    const brand = brandMap[m.brand];
    const isUpcoming = m.status === "UPCOMING";
    const imgMain = BIKE_IMAGES[i % BIKE_IMAGES.length];
    const imgAlt = BIKE_IMAGES[(i + 2) % BIKE_IMAGES.length];
    const modelSlug = m.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

    const model = await prisma.model.create({
      data: {
        brandId: brand.id,
        type: VehicleType.BIKE,
        name: m.name,
        slug: modelSlug,
        bodyType: m.bodyType,
        segment: m.segment,
        status: isUpcoming ? ModelStatus.UPCOMING : ModelStatus.LAUNCHED,
        launchDate: isUpcoming ? new Date(Date.now() + (25 + i * 6) * 86400000) : new Date(Date.now() - (i * 12 + 8) * 86400000),
        expectedPriceMin: isUpcoming ? m.base : null,
        expectedPriceMax: isUpcoming ? m.top : null,
        heroFeatured: m.hero,
        popularity: 92 - i,
        expertScore: m.score,
        expertScores: { design: 9.0, performance: 8.7, comfort: 8.5, mileage: 8.3, value: 8.8, handling: 8.9 },
        summary: `${brand.name} ${m.name} combines characterful ${m.segment} ergonomics with crisp ${m.fuel === "Electric" ? "instant electric torque" : `${m.cc}cc refinement`}.`,
        pros: [
          "Engaging chassis balance and confident braking",
          "Distinctive styling with crisp LED lighting",
          "Strong city + highway versatility",
        ],
        cons: [
          "Firm rear suspension over sharp potholes",
          "Pillion comfort is modest on sporty trims",
        ],
        verdict: `A benchmark ${m.bodyType.toLowerCase()} in its class that rewards both daily commuters and weekend riders.`,
        isSample: true,
        variants: {
          create: [
            {
              name: "Standard",
              fuel: m.fuel,
              transmission: m.fuel === "Electric" || m.bodyType.includes("Scooter") ? "Automatic" : "Manual",
              exShowroomPrice: m.base,
              isBase: true,
              isTop: false,
              specs: {
                engineCc: m.cc,
                powerBhp: m.fuel === "Electric" ? 14 : Math.max(8, Math.round(m.cc * 0.075)),
                torqueNm: m.fuel === "Electric" ? 26 : Math.max(9, Math.round(m.cc * 0.08)),
                mileage: m.fuel === "Electric" ? 0 : m.cc <= 125 ? 55 : m.cc <= 250 ? 42 : 32,
                rangeKm: m.fuel === "Electric" ? 150 : 0,
                topSpeed: m.cc > 300 ? 145 : 105,
                kerbWeightKg: m.bodyType.includes("Scooter") ? 108 : 178,
                seatHeightMm: 795,
                fuelTankL: m.fuel === "Electric" ? 0 : 13,
                abs: m.cc >= 200 ? "DUAL" : "SINGLE",
                brakesF: "300mm Disc",
                brakesR: "240mm Disc",
                tyres: "Tubeless",
                suspensionF: "USD / Telescopic Forks",
                suspensionR: "Monoshock / Twin Shock",
              },
              features: { tftDisplay: false, bluetooth: true, ridingModes: false, tractionControl: false },
            },
            {
              name: "Pro / Top",
              fuel: m.fuel,
              transmission: m.fuel === "Electric" || m.bodyType.includes("Scooter") ? "Automatic" : "Manual",
              exShowroomPrice: m.top,
              isBase: false,
              isTop: true,
              specs: {
                engineCc: m.cc,
                powerBhp: m.fuel === "Electric" ? 16 : Math.max(9, Math.round(m.cc * 0.08)),
                torqueNm: m.fuel === "Electric" ? 28 : Math.max(10, Math.round(m.cc * 0.085)),
                mileage: m.fuel === "Electric" ? 0 : m.cc <= 125 ? 53 : m.cc <= 250 ? 40 : 30,
                rangeKm: m.fuel === "Electric" ? 170 : 0,
                topSpeed: m.cc > 300 ? 155 : 112,
                kerbWeightKg: m.bodyType.includes("Scooter") ? 110 : 181,
                seatHeightMm: 795,
                fuelTankL: m.fuel === "Electric" ? 0 : 13,
                abs: "DUAL",
                brakesF: "320mm Disc",
                brakesR: "240mm Disc",
                tyres: "Tubeless Radial",
                suspensionF: "43mm USD Forks",
                suspensionR: "Adjustable Monoshock",
              },
              features: { tftDisplay: true, bluetooth: true, ridingModes: true, tractionControl: true },
            },
          ],
        },
        colours: {
          create: [
            { name: "Stealth Black", hex: "#141724", imageUrl: imgMain, priceDelta: 0 },
            { name: "Racing Coral", hex: "#FF5A36", imageUrl: imgAlt, priceDelta: 4000 },
            { name: "Signals Cobalt", hex: "#1F3FD1", imageUrl: imgMain, priceDelta: 2500 },
          ],
        },
        media: {
          create: [
            { kind: MediaKind.EXTERIOR, url: imgMain, alt: `${brand.name} ${m.name} side view`, order: 1 },
            { kind: MediaKind.EXTERIOR, url: imgAlt, alt: `${brand.name} ${m.name} action shot`, order: 2 },
            { kind: MediaKind.DASHBOARD, url: imgMain, alt: `${brand.name} ${m.name} instrument cluster`, order: 3 },
          ],
        },
        faqs: {
          create: [
            { question: `What is the on-road price of ${brand.name} ${m.name}?`, answer: `Ex-showroom starts at ₹${(m.base / 100000).toFixed(2)} Lakh. Select your city at the top for exact RTO and insurance.`, order: 1 },
            { question: `What is the real-world mileage of ${brand.name} ${m.name}?`, answer: m.fuel === "Electric" ? `Real-world range is 125–155 km per charge in Eco/City modes.` : `Owners report 28–52 kmpl depending on riding style and traffic.`, order: 2 },
            { question: `Does ${brand.name} ${m.name} have ABS?`, answer: `Yes, it comes equipped with ABS braking for confident wet-weather stops.`, order: 3 },
          ],
        },
      },
    });
    createdModels.push({ id: model.id, slug: modelSlug, name: m.name, type: VehicleType.BIKE, brandId: brand.id });
  }

  // 5. Dealers (20 dealers)
  const brandIds = Object.values(brandMap).map((b) => b.id);
  for (let i = 0; i < 20; i++) {
    const city = cities[i % cities.length];
    const bId = brandIds[i % brandIds.length];
    await prisma.dealer.create({
      data: {
        brandId: bId,
        cityId: city.id,
        name: `GaadiHub Partner Motors ${city.name} #${i + 1}`,
        address: `Plot ${12 + i}, Auto Hub Expressway, ${city.name}, ${city.state}`,
        lat: 19.076 + (i % 5) * 0.05,
        lng: 72.877 + (i % 5) * 0.05,
        phone: `+91 98200 ${10000 + i}`,
        hours: "9:30 AM - 8:00 PM (All Days)",
        email: `dealer${i + 1}@gaadihub-sample.in`,
      },
    });
  }

  // 6. Articles: 20 News, 6 Expert Reviews, 6 Videos
  const firstCar = createdModels.find((m) => m.type === VehicleType.CAR)!;
  const firstBike = createdModels.find((m) => m.type === VehicleType.BIKE)!;

  for (let i = 1; i <= 20; i++) {
    await prisma.article.create({
      data: {
        kind: ArticleKind.NEWS,
        title: i === 1
          ? "2026 Tata Nexon & BE 6 Lead India's Safety and EV Surge"
          : `Auto Industry Update #${i}: New Launches, Price Revisions & EV Infrastructure`,
        slug: `auto-news-update-${i}`,
        summary: "Latest developments across Indian passenger cars, 350cc motorcycles, and charging networks.",
        bodyMDX: "Indian automotive buyers are increasingly prioritizing 5-star crash safety, connected cockpits, and zero-emission city mobility. Dealers across Mumbai, Delhi, and Bangalore report strong festive bookings.",
        coverUrl: CAR_IMAGES[i % CAR_IMAGES.length],
        authorId: adminUser.id,
        status: PublishStatus.PUBLISHED,
        publishAt: new Date(Date.now() - i * 86400000),
        tags: ["India", i % 2 === 0 ? "Bikes" : "Cars", "EV"],
        modelIds: [firstCar.id, firstBike.id],
        brandIds: [firstCar.brandId, firstBike.brandId],
        readingMinutes: 4,
      },
    });
  }

  for (let i = 1; i <= 6; i++) {
    await prisma.article.create({
      data: {
        kind: ArticleKind.EXPERT_REVIEW,
        title: `Expert Road Test #${i}: Real-World Highway & City Verdict`,
        slug: `expert-road-test-${i}`,
        summary: "Instrumented 0-100 km/h runs, braking tests, and real-world fuel efficiency figures.",
        bodyMDX: "We spent 600 km across expressways and monsoon-soaked city streets to evaluate suspension compliance, NVH levels, and real-world economy.",
        coverUrl: i % 2 === 0 ? BIKE_IMAGES[i % BIKE_IMAGES.length] : CAR_IMAGES[i % CAR_IMAGES.length],
        authorId: adminUser.id,
        status: PublishStatus.PUBLISHED,
        publishAt: new Date(Date.now() - i * 2 * 86400000),
        tags: ["Road Test", "Review"],
        modelIds: [firstCar.id, firstBike.id],
        brandIds: [firstCar.brandId],
        readingMinutes: 7,
      },
    });
  }

  for (let i = 1; i <= 6; i++) {
    await prisma.article.create({
      data: {
        kind: ArticleKind.VIDEO,
        title: `Walkaround & Tech Review #${i}: Everything You Need to Know`,
        slug: `video-walkaround-${i}`,
        summary: "Detailed exterior, interior, and exhaust note / NVH comparison on camera.",
        bodyMDX: "Watch our comprehensive video breakdown covering variant-wise features, boot practicality, and rear-seat space.",
        coverUrl: BIKE_IMAGES[i % BIKE_IMAGES.length],
        videoUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
        authorId: adminUser.id,
        status: PublishStatus.PUBLISHED,
        publishAt: new Date(Date.now() - i * 3 * 86400000),
        tags: ["Video", "Walkaround"],
        modelIds: [firstBike.id],
        brandIds: [firstBike.brandId],
        readingMinutes: 5,
      },
    });
  }

  // 7. Ads (6 placements, including bike + Bangalore targeted ad)
  const now = new Date();
  const nextMonth = new Date(Date.now() + 30 * 86400000);
  await prisma.ad.createMany({
    data: [
      {
        advertiser: "GaadiFinance Sample",
        title: "Instant Car Loan @ 8.45% p.a.",
        text: "Zero foreclosure charges for 12 months. Pre-approved in 5 minutes.",
        cta: "Check Eligibility",
        link: "https://gaadihub.in/offers",
        imageDesktop: CAR_IMAGES[0],
        imageMobile: CAR_IMAGES[0],
        placement: AdPlacement.HOME_HERO,
        targeting: {},
        startAt: now,
        endAt: nextMonth,
        priority: 10,
        status: AdStatus.ACTIVE,
      },
      {
        advertiser: "Ather Energy Sample",
        title: "Ride the Ather 450X in Bangalore",
        text: "Book a test ride in Indiranagar or Koramangala & get ₹5,000 exchange bonus.",
        cta: "Book Ride",
        link: "https://gaadihub.in/offers",
        imageDesktop: BIKE_IMAGES[0],
        imageMobile: BIKE_IMAGES[0],
        placement: AdPlacement.LISTING_INLINE,
        targeting: { type: "BIKE", citySlugs: ["bangalore"] },
        startAt: now,
        endAt: nextMonth,
        priority: 20,
        status: AdStatus.ACTIVE,
      },
      {
        advertiser: "ShieldDrive Insurance",
        title: "Save up to 70% on Zero-Dep Car Insurance",
        text: "Cashless garages across 4,500+ Indian workshops.",
        cta: "Get Quote",
        link: "https://gaadihub.in/offers",
        imageDesktop: CAR_IMAGES[2],
        imageMobile: CAR_IMAGES[2],
        placement: AdPlacement.MODEL_SIDEBAR,
        targeting: {},
        startAt: now,
        endAt: nextMonth,
        priority: 5,
        status: AdStatus.ACTIVE,
      },
      {
        advertiser: "VoltGrid Chargers",
        title: "Home 7.4kW AC Wallbox Installation",
        text: "Compatible with Tata, MG, BYD & Mahindra EVs.",
        cta: "Explore",
        link: "https://gaadihub.in/electric",
        imageDesktop: CAR_IMAGES[4],
        imageMobile: CAR_IMAGES[4],
        placement: AdPlacement.HOME_RAIL,
        targeting: {},
        startAt: now,
        endAt: nextMonth,
        priority: 5,
        status: AdStatus.ACTIVE,
      },
      {
        advertiser: "MotoGear India",
        title: "ECE 22.06 Certified Carbon Helmets",
        text: "Flat 15% off for GaadiHub readers.",
        cta: "Shop Now",
        link: "https://gaadihub.in/new-bikes",
        imageDesktop: BIKE_IMAGES[1],
        imageMobile: BIKE_IMAGES[1],
        placement: AdPlacement.NEWS_INLINE,
        targeting: {},
        startAt: now,
        endAt: nextMonth,
        priority: 5,
        status: AdStatus.ACTIVE,
      },
      {
        advertiser: "AutoCare Pro",
        title: "Ceramic Coating & PPF Studio",
        text: "5-year warranty in Mumbai, Delhi & Pune.",
        cta: "Book Slot",
        link: "https://gaadihub.in/offers",
        imageDesktop: CAR_IMAGES[3],
        imageMobile: CAR_IMAGES[3],
        placement: AdPlacement.SEARCH_TOP,
        targeting: {},
        startAt: now,
        endAt: nextMonth,
        priority: 5,
        status: AdStatus.ACTIVE,
      },
    ],
  });

  // 8. Sample Reviews
  await prisma.review.createMany({
    data: [
      {
        modelId: firstCar.id,
        userId: normalUser.id,
        ratings: { design: 5, performance: 4, comfort: 5, mileage: 4, value: 5, service: 4 },
        title: "Rock solid highway stability and 5-star peace of mind",
        body: "Driven 8,500 km across Pune expressway and Mumbai traffic. Suspension absorbs potholes effortlessly and the 360 camera is super helpful in tight parking.",
        ownershipMonths: 9,
        kmDriven: 8500,
        reportedMileage: 15.8,
        helpful: 24,
        status: ReviewStatus.APPROVED,
      },
      {
        modelId: firstBike.id,
        userId: normalUser.id,
        ratings: { design: 5, performance: 4, comfort: 5, mileage: 4, value: 5, service: 4 },
        title: "Timeless thump with zero vibrations now",
        body: "The J-series engine is miles ahead in refinement. Comfortable at 85 km/h all day and returns 34 kmpl in mixed riding.",
        ownershipMonths: 14,
        kmDriven: 11200,
        reportedMileage: 34.5,
        helpful: 19,
        status: ReviewStatus.APPROVED,
      },
    ],
  });

  // 9. Sample Lead
  await prisma.lead.create({
    data: {
      kind: "OFFER",
      modelId: firstCar.id,
      cityId: cityMap["mumbai"].id,
      name: "Ananya Verma",
      phone: "9820198201",
      email: "ananya@example.com",
      consent: true,
      status: "NEW",
      source: "model-page",
    },
  });

  console.log(`Seeded ${createdModels.length} models, ${cities.length} cities, 20 dealers, 32 articles, 6 ads.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

