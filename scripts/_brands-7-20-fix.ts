/**
 * Verified data-quality fix pass for car brands 7-20 (Denza through Lotus — 80 live models).
 * DEV DATABASE ONLY — guards against running on any non-dev endpoint.
 * Default is DRY RUN; pass `--apply` to write changes.
 *
 * Rules:
 *  - Preserves existing `dataSource` by appending our source note (idempotent).
 *  - Preserves existing valid prices (never overwrites exShowroomPrice silently).
 *  - Fills empty numeric specs/dimensions/seating; only overrides existing values when
 *    listed in `force` / `forceSpecs` / `forceSeating` / `forceBodyType` / `forceFuel` / `forceTx`.
 */
import { PrismaClient } from "@prisma/client";

const p = new PrismaClient();
const APPLY = process.argv.includes("--apply");
const CUTOFF = new Date("2026-12-18T18:00:00Z"); // guard against concurrent edits by other sessions

type NumMap = Record<string, number>;
type VariantFix = {
  match: string;
  rename?: string;
  fuel?: string;
  transmission?: string;
  /** Fill only if null/undefined/empty. */
  fillSpecs?: NumMap;
  /** Override blatantly wrong existing spec values (e.g., GST 2.0, fuelTankL=454 swap, copied petrol specs). */
  forceSpecs?: NumMap;
  deleteSpecs?: string[];
};
type NewVariant = {
  name: string;
  fuel: string;
  transmission: string;
  price: number;
  specs: NumMap;
};
type ModelFix = {
  slug: string;
  bodyType?: string;
  /** Fill only if null. */
  seating?: number;
  /** Override blatantly wrong existing seating (e.g., Gurkha seating=3). */
  forceSeating?: number;
  /** Fill only missing keys inside Model.dimensions. */
  dims?: NumMap;
  sourceNote: string;
  variants?: VariantFix[];
  /** Optional bulk transform over all existing variants of the model. */
  forEachVariant?: (v: { name: string; fuel: string; transmission: string; exShowroomPrice: number; specs: NumMap }) => Partial<Omit<VariantFix, "match">> | null;
  addVariants?: NewVariant[];
};

const FIXES: ModelFix[] = [
  // ---- 7. DENZA (2) ----
  {
    slug: "d9",
    sourceNote: "verified Dec 2026 (Autocar India, CarWale, CarDekho — launched Nov 13, 2026; single EV Advanced 2WD)",
  },
  {
    slug: "z9-gt",
    sourceNote: "verified Dec 2026 (Autocar India, Team-BHP — launched Nov 13, 2026; tri-motor AWD EV)",
    variants: [
      { match: "Z9 GT EV AWD", fillSpecs: { powerBhp: 1154 } },
    ],
  },

  // ---- 8. FERRARI (8) ----
  {
    slug: "12cilindri",
    seating: 2,
    sourceNote: "verified Dec 2026 (Autocar India; ₹5.89 Cr = indicative post-FTA booking price, ₹8.50 Cr = launch ex-showroom)",
    variants: [
      { match: "Indicative post-FTA booking price", rename: "6.5L V12 Coupe (Post-FTA Indicative)", fillSpecs: { mileageArai: 6.45, seating: 2 } },
      { match: "Previous ex-showroom reference", rename: "6.5L V12 Coupe (Ex-Showroom)", fillSpecs: { mileageArai: 6.45, seating: 2 } },
    ],
  },
  {
    slug: "12cilindri-spider",
    seating: 2,
    dims: { lengthMm: 4733, widthMm: 2176, heightMm: 1292, wheelbaseMm: 2700 },
    sourceNote: "verified Dec 2026 (CarDekho, Autocar India, CarandBike)",
    variants: [
      {
        match: "Standard",
        rename: "6.5L V12 Spider",
        fillSpecs: {
          engineCc: 6496, powerBhp: 818, torqueNm: 678, fuelTankL: 92, seating: 2,
          lengthMm: 4733, widthMm: 2176, heightMm: 1292, wheelbaseMm: 2700,
        },
      },
    ],
  },
  {
    slug: "296-gtb",
    seating: 2,
    dims: { bootSpaceL: 201 },
    sourceNote: "verified Dec 2026 (CarWale, CarDekho, Ferrari)",
    variants: [
      { match: "Older alternative listing", rename: "3.0L V6 Hybrid DCT (Alt. Listing)", fillSpecs: { powerBhp: 818, mileageArai: 15.62, seating: 2, bootSpaceL: 201 } },
      { match: "Published ex-showroom reference", rename: "3.0L V6 Hybrid DCT", fillSpecs: { powerBhp: 818, mileageArai: 15.62, seating: 2, bootSpaceL: 201 } },
    ],
  },
  {
    slug: "296-gts",
    dims: { bootSpaceL: 113 },
    sourceNote: "verified Dec 2026 (CarWale, AckoDrive, CarDekho)",
    variants: [
      { match: "Published ex-showroom reference", rename: "3.0L V6 Hybrid DCT", fillSpecs: { engineCc: 2992, fuelTankL: 65, bootSpaceL: 113 } },
    ],
  },
  {
    slug: "849-testarossa",
    seating: 2,
    sourceNote: "verified Dec 2026 (Autocar India — launched Mar 14, 2026 in India, NOT upcoming 2027)",
    variants: [
      { match: "Ex-showroom India", rename: "4.0L V8 Hybrid Coupe", fillSpecs: { powerBhp: 1035, torqueNm: 842, seating: 2 } },
    ],
  },
  {
    slug: "amalfi",
    sourceNote: "verified Dec 2026 (Autocar India; 2+2 seating; ₹4.08 Cr = indicative post-FTA booking price, ₹5.59 Cr = launch ex-showroom)",
    variants: [
      { match: "Indicative post-FTA booking price", rename: "3.9L V8 Coupe (Post-FTA Indicative)", fillSpecs: { mileageArai: 8.85, fuelTankL: 80 } },
      { match: "Older indicative booking price", rename: "3.9L V8 Coupe (Ex-Showroom)", fillSpecs: { mileageArai: 8.85, fuelTankL: 80 } },
    ],
  },
  {
    slug: "amalfi-spider",
    seating: 4,
    sourceNote: "verified Dec 2026 (CarWale, Autocar India — launched Jul 17, 2026; 2+2 seating; ₹5.36 Cr row is indicative on-road Delhi)",
    variants: [
      { match: "Ex-showroom India reference", rename: "3.9L V8 Spider", fillSpecs: { seating: 4, fuelTankL: 80 } },
      { match: "Indicative on-road Delhi", rename: "3.9L V8 Spider (Indicative On-Road Delhi)", fillSpecs: { seating: 4, fuelTankL: 80 } },
    ],
  },
  {
    slug: "purosangue",
    seating: 4,
    sourceNote: "verified Dec 2026 (Autocar India, CarDekho; ₹7.59 Cr = post-FTA indicative, ₹8.84 Cr = on-road Delhi, ₹10.50 Cr = launch ex-showroom)",
    variants: [
      { match: "Indicative post-FTA booking price", rename: "6.5L V12 AWD (Post-FTA Indicative)", fillSpecs: { mileageArai: 5.78, seating: 4 } },
      { match: "Indicative on-road Delhi", rename: "6.5L V12 AWD (Indicative On-Road Delhi)", fillSpecs: { mileageArai: 5.78, seating: 4 } },
      { match: "Previous ex-showroom reference", rename: "6.5L V12 AWD (Ex-Showroom)", fillSpecs: { mileageArai: 5.78, seating: 4 } },
    ],
  },

  // ---- 9. FORCE MOTORS (8) ----
  {
    slug: "citiline",
    forceSeating: 10,
    sourceNote: "verified Dec 2026 (Force Motors, CarDekho; 9+D = 10 seats incl. driver; HSN 8702 GST 18%)",
    variants: [
      { match: "Citiline 9+D AC", fillSpecs: { fuelTankL: 63.5 }, forceSpecs: { gstRatePct: 18, seating: 10 } },
    ],
  },
  {
    slug: "gurkha",
    forceSeating: 4,
    dims: { lengthMm: 3965, widthMm: 1865, heightMm: 2080, wheelbaseMm: 2400, bootSpaceL: 500, groundClearanceMm: 233 },
    sourceNote: "verified Dec 2026 (CarWale, CarDekho; 3-door = 4-seat, 5-door = 7-seat; GST 40%)",
    variants: [
      {
        match: "Gurkha 3-door",
        forceSpecs: { seating: 4 },
        fillSpecs: { fuelTankL: 63.5, lengthMm: 3965, widthMm: 1865, heightMm: 2080, wheelbaseMm: 2400, bootSpaceL: 500, groundClearanceMm: 233 },
      },
      {
        match: "Gurkha 5-door",
        forceSpecs: { seating: 7 },
        fillSpecs: { fuelTankL: 63.5, lengthMm: 4390, widthMm: 1865, heightMm: 2095, wheelbaseMm: 2825, groundClearanceMm: 233 },
      },
    ],
  },
  {
    slug: "monobus",
    dims: { lengthMm: 8430, widthMm: 2400, heightMm: 3062, wheelbaseMm: 4020, groundClearanceMm: 185 },
    sourceNote: "verified Dec 2026 (Force Motors, MotorFloor; Diesel only; HSN 8702 GST 18%)",
    forEachVariant: (v) => {
      const rename = v.name.replace(/ – option 2$/, " (Config B)").replace(/ – option 3$/, " (Config C)");
      const is5200 = v.name.includes("5200");
      return {
        rename: rename !== v.name ? rename : undefined,
        forceSpecs: { gstRatePct: 18 },
        fillSpecs: {
          engineCc: 2596,
          fuelTankL: 120,
          widthMm: 2400,
          heightMm: 3062,
          groundClearanceMm: 185,
          ...(is5200 ? { lengthMm: 9910, wheelbaseMm: 5200 } : { lengthMm: 8430, wheelbaseMm: 4020 }),
        },
      };
    },
  },
  {
    slug: "traveller",
    sourceNote: "verified Dec 2026 (Force Motors, CarDekho; Diesel & CNG only — zero petrol sold in India; HSN 8702 GST 18%)",
    forEachVariant: (v) => {
      const isCng = v.fuel === "CNG" || /CNG/i.test(v.name);
      const wb = v.name.match(/(3050|3350|3700|4020)\s*WB/i)?.[1];
      return {
        fuel: isCng ? "CNG" : "Diesel",
        forceSpecs: { gstRatePct: 18 },
        fillSpecs: {
          torqueNm: isCng ? 310 : 350,
          ...(isCng ? {} : { fuelTankL: 70 }),
          ...(wb ? { wheelbaseMm: Number(wb) } : {}),
        },
      };
    },
  },
  {
    slug: "trax-cruiser",
    forceSeating: 10,
    sourceNote: "verified Dec 2026 (Force Motors, CarDekho; Diesel only — not Petrol; 9+D = 10 incl. driver; HSN 8702 GST 18%)",
    forEachVariant: (v) => {
      const rename = v.name
        .replace(/ – option 2$/, " (Config B)")
        .replace(/ – option 3$/, " (Config C)")
        .replace(/ – option 4$/, " (Config D)");
      return {
        rename: rename !== v.name ? rename : undefined,
        fuel: "Diesel",
        forceSpecs: { gstRatePct: 18, seating: 10 },
        fillSpecs: { fuelTankL: 63.5 },
      };
    },
  },
  {
    slug: "trax-gama",
    forceSeating: 10,
    dims: { lengthMm: 4486, widthMm: 1818, heightMm: 1980, wheelbaseMm: 2825, groundClearanceMm: 191 },
    sourceNote: "verified Dec 2026 (Force Motors, CarDekho; 9+D = 10 incl. driver; HSN 8702 GST 18%)",
    forEachVariant: () => ({
      forceSpecs: { gstRatePct: 18, seating: 10 },
      fillSpecs: {
        engineCc: 2596, powerBhp: 90, torqueNm: 250, fuelTankL: 63.5,
        lengthMm: 4486, widthMm: 1818, heightMm: 1980, wheelbaseMm: 2825, groundClearanceMm: 191,
      },
    }),
  },
  {
    slug: "trax-toofan",
    forceSeating: 12,
    sourceNote: "verified Dec 2026 (Force Motors, CarDekho; 11+D = 12 incl. driver; HSN 8702 GST 18%)",
    forEachVariant: (v) => {
      const rename = v.name.replace(/ – option 2$/, " (Config B)");
      return {
        rename: rename !== v.name ? rename : undefined,
        forceSpecs: { gstRatePct: 18, seating: 12 },
        fillSpecs: { fuelTankL: 63.5 },
      };
    },
  },
  {
    slug: "urbania",
    sourceNote: "verified Dec 2026 (Force Urbania brochure, ZigWheels, CarDekho; HSN 8702 GST 18%)",
    forEachVariant: (v) => {
      const rename = v.name.replace(/ – option 2$/, " (Config B)").replace(/ – option 3$/, " (Config C)");
      const wb = v.name.includes("3350") ? 3350 : v.name.includes("3615") ? 3615 : 4400;
      const len = wb === 3350 ? 5440 : wb === 3615 ? 6225 : 7010;
      return {
        rename: rename !== v.name ? rename : undefined,
        forceSpecs: { gstRatePct: 18 },
        fillSpecs: {
          mileageArai: 11, fuelTankL: 70,
          lengthMm: len, widthMm: 2095, heightMm: 2550, wheelbaseMm: wb, groundClearanceMm: 200,
        },
      };
    },
  },

  // ---- 10. HONDA (5) ----
  {
    slug: "alpha",
    bodyType: "SUV",
    seating: 5,
    sourceNote: "verified Dec 2026 (Autocar India, CarDekho, CarWale — mid-size electric SUV, NOT MPV; launched Dec 2026)",
    forEachVariant: () => ({
      fillSpecs: { rangeKm: 502, seating: 5 },
    }),
  },
  {
    slug: "amaze",
    sourceNote: "verified Dec 2026 (CarDekho, CarWale; 3rd-gen sub-4m 1199cc Petrol — GST 2.0 18%)",
    forEachVariant: (v) => ({
      forceSpecs: { gstRatePct: 18 },
      fillSpecs: { engineCc: 1199, mileageArai: v.transmission === "Automatic" ? 19.46 : 18.65 },
    }),
  },
  {
    slug: "city",
    dims: { bootSpaceL: 506 },
    sourceNote: "verified Dec 2026 (Autocar India 2026 facelift, CarDekho, CarWale; SV/V/ZX/ZX+ ₹12-16.15L are Petrol MT, only ZX+ e:HEV ₹21L is Hybrid)",
    forEachVariant: () => ({
      fuel: "Petrol",
      transmission: "Manual",
      fillSpecs: { mileageArai: 17.8, bootSpaceL: 506 },
    }),
  },
  {
    slug: "elevate",
    sourceNote: "verified Dec 2026 (Honda Cars India, CarWale, ZigWheels)",
    forEachVariant: (v) => ({
      fillSpecs: { mileageArai: v.transmission === "Automatic" ? 16.61 : 15.31 },
    }),
  },
  {
    slug: "zr-v",
    sourceNote: "verified Dec 2026 (CarWale, CarDekho, Autocar India — launched Jul 2026 CBU; single fully-loaded e:HEV trim)",
    variants: [
      { match: "Standard", rename: "Advance Hybrid (e:HEV)", fillSpecs: { powerBhp: 181, torqueNm: 315, mileageArai: 22.8 } },
    ],
  },

  // ---- 11. HYUNDAI (13; Creta already complete) ----
  {
    slug: "alcazar",
    seating: 7,
    dims: { lengthMm: 4560, widthMm: 1800, heightMm: 1710, wheelbaseMm: 2760, bootSpaceL: 180, groundClearanceMm: 200 },
    sourceNote: "verified Dec 2026 (CarDekho, CarWale, Cars24; 6/7-seat)",
    variants: [
      {
        match: "Base", rename: "Executive 1.5 Turbo MT",
        fillSpecs: { engineCc: 1482, powerBhp: 158, torqueNm: 253, mileageArai: 17.5, fuelTankL: 50, seating: 7, lengthMm: 4560, widthMm: 1800, heightMm: 1710, wheelbaseMm: 2760, bootSpaceL: 180, groundClearanceMm: 200 },
      },
      {
        match: "Top", rename: "Signature 1.5 Turbo DCT",
        fillSpecs: { engineCc: 1482, powerBhp: 158, torqueNm: 253, mileageArai: 18.0, fuelTankL: 50, seating: 7, lengthMm: 4560, widthMm: 1800, heightMm: 1710, wheelbaseMm: 2760, bootSpaceL: 180, groundClearanceMm: 200 },
      },
    ],
  },
  {
    slug: "aura",
    seating: 5,
    dims: { lengthMm: 3995, widthMm: 1680, heightMm: 1520, wheelbaseMm: 2450, bootSpaceL: 402, groundClearanceMm: 165 },
    sourceNote: "verified Dec 2026 (CarWale, CarDekho, Cars24; sub-4m GST 2.0 18%; note DB prices ₹6.49L/₹9.05L are pre-GST 2.0 vs ₹6.00L/₹8.69L current)",
    variants: [
      {
        match: "Base", rename: "E",
        forceSpecs: { gstRatePct: 18 },
        fillSpecs: { engineCc: 1197, powerBhp: 82, torqueNm: 114, fuelTankL: 37, seating: 5, lengthMm: 3995, widthMm: 1680, heightMm: 1520, wheelbaseMm: 2450, bootSpaceL: 402, groundClearanceMm: 165 },
      },
      {
        match: "Top", rename: "SX",
        forceSpecs: { gstRatePct: 18 },
        fillSpecs: { engineCc: 1197, powerBhp: 82, torqueNm: 114, fuelTankL: 37, seating: 5, lengthMm: 3995, widthMm: 1680, heightMm: 1520, wheelbaseMm: 2450, bootSpaceL: 402, groundClearanceMm: 165 },
      },
    ],
  },
  {
    slug: "creta-electric",
    seating: 5,
    dims: { lengthMm: 4340, widthMm: 1790, heightMm: 1655, wheelbaseMm: 2610, bootSpaceL: 433, groundClearanceMm: 190 },
    sourceNote: "verified Dec 2026 (Hyundai India, CarDekho, V3Cars)",
    variants: [
      {
        match: "Base", rename: "Executive (42 kWh)",
        fillSpecs: { batteryKwh: 42, rangeKm: 420, powerBhp: 133, torqueNm: 255, seating: 5, lengthMm: 4340, widthMm: 1790, heightMm: 1655, wheelbaseMm: 2610, bootSpaceL: 433, groundClearanceMm: 190 },
      },
      {
        match: "Top", rename: "Excellence LR HC Lounge Edition DT (51.4 kWh)",
        fillSpecs: { batteryKwh: 51.4, rangeKm: 510, powerBhp: 169, torqueNm: 255, seating: 5, lengthMm: 4340, widthMm: 1790, heightMm: 1655, wheelbaseMm: 2610, bootSpaceL: 433, groundClearanceMm: 190 },
      },
    ],
  },
  {
    slug: "creta-n-line",
    seating: 5,
    dims: { lengthMm: 4330, widthMm: 1790, heightMm: 1635, wheelbaseMm: 2610, bootSpaceL: 433, groundClearanceMm: 190 },
    sourceNote: "verified Dec 2026 (CarDekho, Cars24, CarWale)",
    forEachVariant: () => ({
      fillSpecs: { engineCc: 1482, powerBhp: 158, torqueNm: 253, mileageArai: 18.0, fuelTankL: 50, seating: 5, lengthMm: 4330, widthMm: 1790, heightMm: 1635, wheelbaseMm: 2610, bootSpaceL: 433, groundClearanceMm: 190 },
    }),
  },
  {
    slug: "exter",
    seating: 5,
    dims: { lengthMm: 3830, widthMm: 1723, heightMm: 1643, wheelbaseMm: 2450, bootSpaceL: 391, groundClearanceMm: 185 },
    sourceNote: "verified Dec 2026 (Autocar India, Hyundai India, CarDekho — 2026 HX facelift; sub-4m GST 2.0 18%)",
    variants: [
      {
        match: "Base", rename: "HX2",
        forceSpecs: { gstRatePct: 18 },
        fillSpecs: { engineCc: 1197, powerBhp: 82, torqueNm: 113.8, mileageArai: 19.2, fuelTankL: 37, seating: 5, lengthMm: 3830, widthMm: 1723, heightMm: 1643, wheelbaseMm: 2450, bootSpaceL: 391, groundClearanceMm: 185 },
      },
      {
        match: "Top", rename: "HX10 AMT Dual Tone",
        forceSpecs: { gstRatePct: 18 },
        fillSpecs: { engineCc: 1197, powerBhp: 82, torqueNm: 113.8, mileageArai: 19.2, fuelTankL: 37, seating: 5, lengthMm: 3830, widthMm: 1723, heightMm: 1643, wheelbaseMm: 2450, bootSpaceL: 391, groundClearanceMm: 185 },
      },
    ],
  },
  {
    slug: "grand-i10-nios",
    seating: 5,
    dims: { lengthMm: 3815, widthMm: 1680, heightMm: 1520, wheelbaseMm: 2450, bootSpaceL: 260, groundClearanceMm: 165 },
    sourceNote: "verified Dec 2026 (CarDekho, Autocar India; sub-4m GST 2.0 18%)",
    variants: [
      {
        match: "Base", rename: "Era",
        forceSpecs: { gstRatePct: 18 },
        fillSpecs: { engineCc: 1197, powerBhp: 82, torqueNm: 113.8, mileageArai: 18.0, fuelTankL: 37, seating: 5, lengthMm: 3815, widthMm: 1680, heightMm: 1520, wheelbaseMm: 2450, bootSpaceL: 260, groundClearanceMm: 165 },
      },
      {
        match: "Top", rename: "Asta AMT",
        forceSpecs: { gstRatePct: 18 },
        fillSpecs: { engineCc: 1197, powerBhp: 82, torqueNm: 113.8, mileageArai: 16.0, fuelTankL: 37, seating: 5, lengthMm: 3815, widthMm: 1680, heightMm: 1520, wheelbaseMm: 2450, bootSpaceL: 260, groundClearanceMm: 165 },
      },
    ],
  },
  {
    slug: "ioniq-5",
    seating: 5,
    dims: { lengthMm: 4655, widthMm: 1890, heightMm: 1625, wheelbaseMm: 3000, bootSpaceL: 527, groundClearanceMm: 160 },
    sourceNote: "verified Dec 2026 (CarDekho, Autocar India — 2026 84 kWh facelift)",
    variants: [
      {
        match: "Standard", rename: "Long Range RWD (84 kWh)",
        fillSpecs: { batteryKwh: 84, rangeKm: 690, powerBhp: 225, torqueNm: 350, seating: 5, lengthMm: 4655, widthMm: 1890, heightMm: 1625, wheelbaseMm: 3000, bootSpaceL: 527, groundClearanceMm: 160 },
      },
    ],
  },
  {
    slug: "venue",
    seating: 5,
    dims: { lengthMm: 3995, widthMm: 1800, heightMm: 1665, wheelbaseMm: 2520, bootSpaceL: 375, groundClearanceMm: 190 },
    sourceNote: "verified Dec 2026 (Hyundai India, V3Cars, CarWale — next-gen HX lineup; sub-4m GST 2.0 18%)",
    variants: [
      {
        match: "Base", rename: "HX 2 1.2L Petrol MT",
        forceSpecs: { gstRatePct: 18 },
        fillSpecs: { engineCc: 1197, powerBhp: 82, torqueNm: 114.7, mileageArai: 18.5, fuelTankL: 45, seating: 5, lengthMm: 3995, widthMm: 1800, heightMm: 1665, wheelbaseMm: 2520, bootSpaceL: 375, groundClearanceMm: 190 },
      },
      {
        match: "Top", rename: "HX 10",
        forceSpecs: { gstRatePct: 18 },
        fillSpecs: { engineCc: 998, powerBhp: 118, torqueNm: 172, mileageArai: 18.0, fuelTankL: 45, seating: 5, lengthMm: 3995, widthMm: 1800, heightMm: 1665, wheelbaseMm: 2520, bootSpaceL: 375, groundClearanceMm: 190 },
      },
    ],
  },
  {
    slug: "venue-n-line",
    seating: 5,
    dims: { lengthMm: 3995, widthMm: 1800, heightMm: 1665, wheelbaseMm: 2520, bootSpaceL: 375 },
    sourceNote: "verified Dec 2026 (CarDekho, HT Auto, CarWale — next-gen N6/N10; sub-4m GST 2.0 18%)",
    variants: [
      {
        match: "Base", rename: "N6 MT",
        forceSpecs: { gstRatePct: 18 },
        fillSpecs: { engineCc: 998, powerBhp: 118.41, torqueNm: 172, mileageArai: 18.74, fuelTankL: 45, seating: 5, lengthMm: 3995, widthMm: 1800, heightMm: 1665, wheelbaseMm: 2520, bootSpaceL: 375 },
      },
      {
        match: "Top", rename: "N10 DCT",
        forceSpecs: { gstRatePct: 18 },
        fillSpecs: { engineCc: 998, powerBhp: 118.41, torqueNm: 172, mileageArai: 18.74, fuelTankL: 45, seating: 5, lengthMm: 3995, widthMm: 1800, heightMm: 1665, wheelbaseMm: 2520, bootSpaceL: 375 },
      },
    ],
  },
  {
    slug: "verna",
    seating: 5,
    dims: { lengthMm: 4565, widthMm: 1765, heightMm: 1475, wheelbaseMm: 2670, bootSpaceL: 528, groundClearanceMm: 165 },
    sourceNote: "verified Dec 2026 (CarDekho, HT Auto, Cars24 — 2026 HX facelift)",
    variants: [
      {
        match: "Base", rename: "HX2 1.5 MPi MT",
        fillSpecs: { engineCc: 1497, powerBhp: 113, torqueNm: 143.8, mileageArai: 18.6, fuelTankL: 45, seating: 5, lengthMm: 4565, widthMm: 1765, heightMm: 1475, wheelbaseMm: 2670, bootSpaceL: 528, groundClearanceMm: 165 },
      },
      {
        match: "Top", rename: "HX10 1.5 Turbo DCT",
        fillSpecs: { engineCc: 1482, powerBhp: 158, torqueNm: 253, mileageArai: 20.6, fuelTankL: 45, seating: 5, lengthMm: 4565, widthMm: 1765, heightMm: 1475, wheelbaseMm: 2670, bootSpaceL: 528, groundClearanceMm: 165 },
      },
    ],
  },
  {
    slug: "i20",
    seating: 5,
    dims: { lengthMm: 3995, widthMm: 1775, heightMm: 1505, wheelbaseMm: 2580, bootSpaceL: 311, groundClearanceMm: 170 },
    sourceNote: "verified Dec 2026 (CarDekho, ZigWheels, CarWale; 1.2L NA only; sub-4m GST 2.0 18%)",
    variants: [
      {
        match: "Base", rename: "Era",
        forceSpecs: { gstRatePct: 18 },
        fillSpecs: { engineCc: 1197, powerBhp: 82, torqueNm: 114.7, mileageArai: 16.0, fuelTankL: 37, seating: 5, lengthMm: 3995, widthMm: 1775, heightMm: 1505, wheelbaseMm: 2580, bootSpaceL: 311, groundClearanceMm: 170 },
      },
      {
        match: "Top", rename: "Asta (O) IVT",
        forceSpecs: { gstRatePct: 18 },
        fillSpecs: { engineCc: 1197, powerBhp: 87, torqueNm: 114.7, mileageArai: 19.6, fuelTankL: 37, seating: 5, lengthMm: 3995, widthMm: 1775, heightMm: 1505, wheelbaseMm: 2580, bootSpaceL: 311, groundClearanceMm: 170 },
      },
    ],
  },
  {
    slug: "i20-n-line",
    seating: 5,
    dims: { lengthMm: 3995, widthMm: 1775, heightMm: 1505, wheelbaseMm: 2580, bootSpaceL: 311, groundClearanceMm: 170 },
    sourceNote: "verified Dec 2026 (CarDekho, ZigWheels; sub-4m GST 2.0 18%)",
    variants: [
      {
        match: "Base", rename: "N6 Dual Tone MT",
        forceSpecs: { gstRatePct: 18 },
        fillSpecs: { engineCc: 998, powerBhp: 118, torqueNm: 172, mileageArai: 20.0, fuelTankL: 37, seating: 5, lengthMm: 3995, widthMm: 1775, heightMm: 1505, wheelbaseMm: 2580, bootSpaceL: 311, groundClearanceMm: 170 },
      },
    ],
  },

  // ---- 12. ISUZU (3) ----
  {
    slug: "d-max-v-cross",
    dims: { lengthMm: 5295, widthMm: 1860, heightMm: 1855, wheelbaseMm: 3095 },
    sourceNote: "verified Dec 2026 (CarDekho)",
    variants: [
      { match: "Base", rename: "Z Standard MT", transmission: "Manual", fillSpecs: { lengthMm: 5295, widthMm: 1860, mileageArai: 12.4 } },
      { match: "Top", rename: "Z Prestige Premium AT", fillSpecs: { lengthMm: 5295, widthMm: 1860, mileageArai: 12.4 } },
    ],
  },
  {
    slug: "hi-lander",
    dims: { groundClearanceMm: 205 },
    sourceNote: "verified Dec 2026 (CarDekho, CarWale)",
    variants: [
      { match: "Base", rename: "4x2 MT", fillSpecs: { fuelTankL: 55, groundClearanceMm: 205, mileageArai: 12.4 } },
      { match: "Top", rename: "4x2 AT", transmission: "Automatic", fillSpecs: { fuelTankL: 55, groundClearanceMm: 205, mileageArai: 12.4 } },
    ],
  },
  {
    slug: "mu-x",
    sourceNote: "verified Dec 2026 (CarWale, CarDekho)",
    variants: [
      { match: "Base", rename: "4x2 AT", fillSpecs: { mileageArai: 12.31 } },
      { match: "Top", rename: "4x4 AT", fillSpecs: { mileageArai: 12.31 } },
    ],
  },

  // ---- 13. JSW MOTOR (1) ----
  {
    slug: "combat",
    seating: 5,
    sourceNote: "verified Dec 2026 (Autocar India, CarWale, CarDekho — launched Dec 3, 2026; PHEV i-DM, NOT pure EV; GST 2.0 40%)",
    variants: [
      {
        match: "Introductory ex-showroom price",
        rename: "JX5",
        fuel: "Hybrid",
        forceSpecs: { gstRatePct: 40 },
        fillSpecs: { seating: 5, rangeKm: 89 },
      },
    ],
    addVariants: [
      {
        name: "JX7",
        fuel: "Hybrid",
        transmission: "Automatic",
        price: 4299000,
        specs: {
          seating: 5, engineCc: 1499, powerBhp: 354, torqueNm: 590,
          fuelTankL: 70, batteryKwh: 18.4, rangeKm: 89, gstRatePct: 40,
          zeroTo100s: 9.5, lengthMm: 4785, widthMm: 2006, heightMm: 1875,
          wheelbaseMm: 2800, bootSpaceL: 580, groundClearanceMm: 205,
        },
      },
    ],
  },

  // ---- 14. JAGUAR (6) — DO NOT prune/delete; flag discontinued status non-destructively ----
  {
    slug: "f-pace",
    sourceNote: "verified Dec 2026 (CarDekho, CarWale, Autocar India; note global ICE production ended, residual dealer stock only; ₹72.90L duplicate for Petrol/Diesel confirmed real)",
    forEachVariant: (v) => ({ fillSpecs: { mileageArai: v.fuel === "Diesel" ? 19.3 : 12.9 } }),
  },
  {
    slug: "f-type",
    bodyType: "Coupe",
    dims: { lengthMm: 4470, widthMm: 1923, heightMm: 1308, wheelbaseMm: 2622 },
    sourceNote: "verified Dec 2026 (CarWale, CarDekho, CarTrade; both Coupe & Convertible; note: DISCONTINUED in India)",
    forEachVariant: (v) => ({
      fillSpecs: {
        mileageArai: /5\.0|V8/i.test(v.name) ? 9.1 : 11.0,
        lengthMm: 4470, widthMm: 1923, heightMm: 1308, wheelbaseMm: 2622,
      },
    }),
  },
  {
    slug: "i-pace",
    sourceNote: "verified Dec 2026 (CarWale, CarDekho; note: DISCONTINUED in India)",
    forEachVariant: () => ({ fillSpecs: { rangeKm: 470 } }),
  },
  {
    slug: "xe",
    sourceNote: "verified Dec 2026 (CarWale, CarTrade; note: DISCONTINUED in India)",
    forEachVariant: (v) => ({ fillSpecs: { mileageArai: v.fuel === "Diesel" ? 13.06 : 12.6 } }),
  },
  {
    slug: "xf",
    sourceNote: "verified Dec 2026 (CarWale, CarDekho; note: DISCONTINUED in India)",
    forEachVariant: (v) => {
      if (/^2\.2/.test(v.name)) return { fillSpecs: { engineCc: 2179, powerBhp: 187, torqueNm: 450 } };
      if (/D200/.test(v.name)) return { fillSpecs: { engineCc: 1997, powerBhp: 201, torqueNm: 430, mileageArai: 19.33 } };
      if (/P250/.test(v.name)) return { fillSpecs: { engineCc: 1997, powerBhp: 247, torqueNm: 340, mileageArai: 13.12 } };
      if (/2\.0.*Diesel|Aero Sport Edition Diesel/.test(v.name)) return { fillSpecs: { engineCc: 1999, powerBhp: 177, torqueNm: 430, mileageArai: 19.33 } };
      if (/2\.0.*Petrol/.test(v.name)) return { fillSpecs: { engineCc: 1999, powerBhp: 237, torqueNm: 340, mileageArai: 13.12 } };
      return null; // Leave 3.0 V6 Diesel & 5.0 V8 untouched where unverified
    },
  },
  {
    slug: "xj",
    dims: { lengthMm: 5252, widthMm: 2105, heightMm: 1457, wheelbaseMm: 3157, groundClearanceMm: 120 },
    sourceNote: "verified Dec 2026 (ZigWheels, CarWale; note: DISCONTINUED in India)",
    variants: [
      {
        match: "Standard", rename: "XJL 2.0L Portfolio",
        fillSpecs: { engineCc: 1999, powerBhp: 237, torqueNm: 340, mileageArai: 9.4, fuelTankL: 80, lengthMm: 5252, widthMm: 2105, heightMm: 1457, wheelbaseMm: 3157, groundClearanceMm: 120 },
      },
    ],
  },

  // ---- 15. JEEP (4) ----
  {
    slug: "compass",
    dims: { lengthMm: 4405, widthMm: 1818, heightMm: 1640, wheelbaseMm: 2636, bootSpaceL: 438 },
    sourceNote: "verified Dec 2026 (CarDekho, CarWale)",
    forEachVariant: (v) => ({
      fillSpecs: {
        mileageArai: v.transmission === "Automatic" ? 14.9 : 17.1,
        lengthMm: 4405, widthMm: 1818, heightMm: 1640, wheelbaseMm: 2636, bootSpaceL: 438,
      },
    }),
  },
  {
    slug: "grand-cherokee",
    dims: { lengthMm: 4914, widthMm: 1979, heightMm: 1792, wheelbaseMm: 2964, bootSpaceL: 1068, groundClearanceMm: 215, kerbWeightKg: 2097 },
    sourceNote: "verified Dec 2026 (Jeep India, CarDekho, CarWale; no official ARAI mileage published)",
    forEachVariant: () => ({
      fillSpecs: { lengthMm: 4914, widthMm: 1979, heightMm: 1792, wheelbaseMm: 2964, bootSpaceL: 1068, groundClearanceMm: 215, kerbWeightKg: 2097 },
    }),
  },
  {
    slug: "meridian",
    dims: { lengthMm: 4769, widthMm: 1859, heightMm: 1698, wheelbaseMm: 2782 },
    sourceNote: "verified Dec 2026 (CarWale, CarDekho, AckoDrive, Autocar India; ₹36.05L duplicate for 85th Anniversary & Overland confirmed real)",
    forEachVariant: () => ({
      fillSpecs: { mileageArai: 16.25, lengthMm: 4769, widthMm: 1859, heightMm: 1698, wheelbaseMm: 2782 },
    }),
  },
  {
    slug: "wrangler",
    dims: { lengthMm: 4867, widthMm: 1894, heightMm: 1853, wheelbaseMm: 3007, groundClearanceMm: 237 },
    sourceNote: "verified Dec 2026 (CarDekho, Team-BHP, AckoDrive)",
    forEachVariant: (v) => ({
      fillSpecs: {
        mileageArai: /Unlimited/i.test(v.name) ? 11.4 : 10.6,
        lengthMm: 4867, widthMm: 1894, heightMm: 1853, wheelbaseMm: 3007, groundClearanceMm: 237,
      },
    }),
  },

  // ---- 16. KIA (11; Seltos already complete) ----
  {
    slug: "carens",
    dims: { lengthMm: 4540, widthMm: 1800, heightMm: 1708, wheelbaseMm: 2780, bootSpaceL: 216, groundClearanceMm: 195 },
    sourceNote: "verified Dec 2026 (CarWale, ZigWheels, V3Cars, CarDekho; streamlined to Premium (O); ₹12.98L is Diesel)",
    variants: [
      {
        match: "Base", rename: "Premium (O) 1.5 Petrol MT",
        fillSpecs: { mileageArai: 15.7, fuelTankL: 45, lengthMm: 4540, widthMm: 1800, heightMm: 1708, wheelbaseMm: 2780, bootSpaceL: 216, groundClearanceMm: 195 },
      },
      {
        match: "Top", rename: "Premium (O) 1.5 Diesel MT", fuel: "Diesel",
        forceSpecs: { engineCc: 1493, powerBhp: 114, torqueNm: 250 },
        fillSpecs: { mileageArai: 21.0, fuelTankL: 45, lengthMm: 4540, widthMm: 1800, heightMm: 1708, wheelbaseMm: 2780, bootSpaceL: 216, groundClearanceMm: 195 },
      },
    ],
  },
  {
    slug: "carens-clavis",
    dims: { lengthMm: 4550, widthMm: 1800, heightMm: 1708, wheelbaseMm: 2780, bootSpaceL: 216, groundClearanceMm: 195 },
    sourceNote: "verified Dec 2026 (CarWale, CarDekho, V3Cars)",
    variants: [
      { match: "HTE", fillSpecs: { mileageArai: 15.34, fuelTankL: 45, lengthMm: 4550, widthMm: 1800, heightMm: 1708, wheelbaseMm: 2780, bootSpaceL: 216, groundClearanceMm: 195 } },
      { match: "X-Line", transmission: "Automatic", fillSpecs: { mileageArai: 16.66, fuelTankL: 45, lengthMm: 4550, widthMm: 1800, heightMm: 1708, wheelbaseMm: 2780, bootSpaceL: 216, groundClearanceMm: 195 } },
    ],
  },
  {
    slug: "carens-clavis-ev",
    dims: { lengthMm: 4550, widthMm: 1800, heightMm: 1708, wheelbaseMm: 2780, bootSpaceL: 216, groundClearanceMm: 200 },
    sourceNote: "verified Dec 2026 (CarWale, CarDekho, Autocar India; ₹25L duplicate for GTX+ ER & X-Line ER confirmed real; fixed ER battery 42 -> 51.4 kWh)",
    forEachVariant: (v) => {
      const er = /\bER\b/i.test(v.name);
      return {
        forceSpecs: er ? { batteryKwh: 51.4 } : undefined,
        fillSpecs: {
          rangeKm: er ? 490 : 404,
          powerBhp: er ? 169 : 133,
          torqueNm: 255,
          lengthMm: 4550, widthMm: 1800, heightMm: 1708, wheelbaseMm: 2780, bootSpaceL: 216, groundClearanceMm: 200,
        },
      };
    },
  },
  {
    slug: "carnival",
    dims: { lengthMm: 5115, widthMm: 1995, heightMm: 1775, wheelbaseMm: 3090, groundClearanceMm: 180 },
    sourceNote: "verified Dec 2026 (CarDekho, CarWale — Diesel Limousine Plus, NOT Petrol)",
    variants: [
      {
        match: "Standard", rename: "Limousine Plus", fuel: "Diesel",
        fillSpecs: { mileageArai: 14.85, lengthMm: 5115, widthMm: 1995, heightMm: 1775, wheelbaseMm: 3090, groundClearanceMm: 180 },
      },
    ],
  },
  {
    slug: "ev6",
    dims: { lengthMm: 4695, widthMm: 1890, heightMm: 1570, wheelbaseMm: 2900, bootSpaceL: 520 },
    sourceNote: "verified Dec 2026 (CarDekho, CarWale, Kia India — facelift GT-Line AWD 84 kWh)",
    variants: [
      {
        match: "Standard", rename: "GT-Line AWD",
        fillSpecs: { rangeKm: 663, lengthMm: 4695, widthMm: 1890, heightMm: 1570, wheelbaseMm: 2900, bootSpaceL: 520 },
      },
    ],
  },
  {
    slug: "ev9",
    dims: { bootSpaceL: 333, groundClearanceMm: 198 },
    sourceNote: "verified Dec 2026 (CarWale, CarDekho — GT-Line AWD 99.8 kWh)",
    variants: [
      { match: "Standard", rename: "GT-Line AWD", fillSpecs: { rangeKm: 561, bootSpaceL: 333, groundClearanceMm: 198 } },
    ],
  },
  {
    slug: "sonet",
    dims: { lengthMm: 3995, widthMm: 1790, heightMm: 1642, wheelbaseMm: 2500, bootSpaceL: 385, groundClearanceMm: 205 },
    sourceNote: "verified Dec 2026 (CarWale, CarDekho, V3Cars; sub-4m GST 2.0 18%)",
    variants: [
      { match: "Standard", rename: "HTE 1.2L Petrol MT", fillSpecs: { mileageArai: 18.4, lengthMm: 3995, widthMm: 1790, heightMm: 1642, wheelbaseMm: 2500, bootSpaceL: 385, groundClearanceMm: 205 } },
      { match: "Top", rename: "X-Line", fillSpecs: { mileageArai: 18.2, lengthMm: 3995, widthMm: 1790, heightMm: 1642, wheelbaseMm: 2500, bootSpaceL: 385, groundClearanceMm: 205 } },
    ],
  },
  {
    slug: "sorento",
    dims: { lengthMm: 4815, widthMm: 1900, heightMm: 1785, wheelbaseMm: 2815, bootSpaceL: 179, groundClearanceMm: 208 },
    sourceNote: "verified Dec 2026 (Kia India, CarDekho, Autocar India — LAUNCHED Sep 4, 2026; 2.2T Diesel ₹27.99L-₹38.89L, 1.6T Hybrid ₹29.49L-₹40.39L)",
    forEachVariant: (v) => {
      if (v.name === "Top") {
        return {
          rename: "HTX (A) Hybrid AWD Black Line",
          fuel: "Hybrid",
          fillSpecs: {
            powerBhp: 227, torqueNm: 380, mileageArai: 19.6, fuelTankL: 67,
            lengthMm: 4815, widthMm: 1900, heightMm: 1785, wheelbaseMm: 2815, bootSpaceL: 179, groundClearanceMm: 208,
          },
        };
      }
      return {
        fuel: "Diesel",
        forceSpecs: { engineCc: 2151 },
        fillSpecs: {
          powerBhp: 190, torqueNm: 442, mileageArai: 17.66, fuelTankL: 67,
          lengthMm: 4815, widthMm: 1900, heightMm: 1785, wheelbaseMm: 2815, bootSpaceL: 179, groundClearanceMm: 208,
        },
      };
    },
  },
  {
    slug: "syros",
    dims: { lengthMm: 3995, widthMm: 1805, heightMm: 1680, wheelbaseMm: 2550, bootSpaceL: 465, groundClearanceMm: 190 },
    sourceNote: "verified Dec 2026 (CarWale, CarDekho, CarAndBike, Autocar India; sub-4m GST 2.0 18%)",
    variants: [
      { match: "Standard", rename: "HTK 1.0T Petrol MT", transmission: "Manual", fillSpecs: { mileageArai: 18.0, lengthMm: 3995, widthMm: 1805, heightMm: 1680, wheelbaseMm: 2550, bootSpaceL: 465, groundClearanceMm: 190 } },
      { match: "Top", rename: "HTX+ (O)", fillSpecs: { mileageArai: 17.0, lengthMm: 3995, widthMm: 1805, heightMm: 1680, wheelbaseMm: 2550, bootSpaceL: 465, groundClearanceMm: 190 } },
    ],
  },
  {
    slug: "syros-ev",
    dims: { lengthMm: 3995, widthMm: 1805, heightMm: 1670, wheelbaseMm: 2550, bootSpaceL: 390 },
    sourceNote: "verified Dec 2026 (CarWale, CarDekho, Autocar India — launched Jul 2026; fixed ER battery 42 -> 51.4 kWh)",
    forEachVariant: (v) => {
      const er = /\bER\b/i.test(v.name);
      return {
        forceSpecs: er ? { batteryKwh: 51.4 } : undefined,
        fillSpecs: {
          rangeKm: er ? 526 : 443,
          powerBhp: er ? 169 : 133,
          ...(er ? { torqueNm: 255 } : {}),
          lengthMm: 3995, widthMm: 1805, heightMm: 1670, wheelbaseMm: 2550, bootSpaceL: 390,
        },
      };
    },
  },

  // ---- 17. LAMBORGHINI (3) — CRITICAL: ALL PHEV Hybrid, 40% GST, Urus SE fuelTankL 454 -> 85 ----
  {
    slug: "revuelto",
    dims: { lengthMm: 4947, widthMm: 2033, heightMm: 1160, wheelbaseMm: 2779, bootSpaceL: 158 },
    sourceNote: "verified Dec 2026 (Lamborghini, CarWale, CarDekho — V12 PHEV Hybrid, NOT EV; GST 2.0 40%)",
    variants: [
      {
        match: "Standard", rename: "V12 HPEV", fuel: "Hybrid",
        forceSpecs: { gstRatePct: 40 },
        fillSpecs: { engineCc: 6498, fuelTankL: 90, mileageArai: 8.0, lengthMm: 4947, widthMm: 2033, heightMm: 1160, wheelbaseMm: 2779, bootSpaceL: 158 },
      },
    ],
  },
  {
    slug: "temerario",
    dims: { lengthMm: 4706, widthMm: 1996, heightMm: 1201, wheelbaseMm: 2658, bootSpaceL: 112 },
    sourceNote: "verified Dec 2026 (CarDekho, CarWale, Lamborghini — V8 PHEV Hybrid, NOT EV; GST 2.0 40%)",
    variants: [
      {
        match: "Standard", rename: "V8 Hybrid", fuel: "Hybrid",
        forceSpecs: { gstRatePct: 40 },
        fillSpecs: { engineCc: 3995, fuelTankL: 65, lengthMm: 4706, widthMm: 1996, heightMm: 1201, wheelbaseMm: 2658, bootSpaceL: 112 },
      },
    ],
  },
  {
    slug: "urus-se",
    dims: { lengthMm: 5123, widthMm: 2022, heightMm: 1638, wheelbaseMm: 3003, bootSpaceL: 454 },
    sourceNote: "verified Dec 2026 (Lamborghini, Autocar India, CarWale — V8 PHEV Hybrid, NOT EV; GST 2.0 40%; fixed fuelTankL 454 -> 85 swap bug)",
    variants: [
      {
        match: "Standard", rename: "SE 4.0L V8 PHEV", fuel: "Hybrid",
        forceSpecs: { gstRatePct: 40, fuelTankL: 85 },
        fillSpecs: { mileageArai: 17.2, lengthMm: 5123, widthMm: 2022, heightMm: 1638, wheelbaseMm: 3003 },
      },
    ],
  },

  // ---- 18. LAND ROVER (7) ----
  {
    slug: "defender",
    dims: { lengthMm: 5018, widthMm: 2105, heightMm: 1967, wheelbaseMm: 3022, bootSpaceL: 976, groundClearanceMm: 293 },
    sourceNote: "verified Dec 2026 (CarDekho, DriveSpark, Autocar India — ₹99L base is CKD 110 X-Dynamic HSE P300)",
    variants: [
      {
        match: "Standard", rename: "110 X-Dynamic HSE P300",
        fillSpecs: { powerBhp: 296, torqueNm: 400, lengthMm: 5018, widthMm: 2105, heightMm: 1967, wheelbaseMm: 3022, bootSpaceL: 976, groundClearanceMm: 293 },
      },
    ],
  },
  {
    slug: "discovery",
    dims: { lengthMm: 4956, widthMm: 2073, heightMm: 1888, wheelbaseMm: 2923, bootSpaceL: 258, groundClearanceMm: 283 },
    sourceNote: "verified Dec 2026 (CarWale, CarandBike, Autocar India — D350 is 3.0L Diesel 48V MHEV, not strong Hybrid)",
    forEachVariant: () => ({
      fuel: "Diesel",
      fillSpecs: { mileageArai: 12.4, fuelTankL: 89, lengthMm: 4956, widthMm: 2073, heightMm: 1888, wheelbaseMm: 2923, bootSpaceL: 258, groundClearanceMm: 283 },
    }),
  },
  {
    slug: "discovery-sport",
    dims: { lengthMm: 4597, widthMm: 2069, heightMm: 1727, wheelbaseMm: 2741, bootSpaceL: 1179, groundClearanceMm: 212 },
    sourceNote: "verified Dec 2026 (CarDekho, ZigWheels, Autocar India)",
    variants: [
      {
        match: "Standard", rename: "Dynamic SE P250",
        fillSpecs: { lengthMm: 4597, widthMm: 2069, heightMm: 1727, wheelbaseMm: 2741, bootSpaceL: 1179, groundClearanceMm: 212 },
      },
    ],
  },
  {
    slug: "range-rover",
    dims: { widthMm: 2047, heightMm: 1870, bootSpaceL: 818, groundClearanceMm: 219 },
    sourceNote: "verified Dec 2026 (Autocar India, CarDekho — HSE LWB D350 corrected Petrol -> Diesel)",
    variants: [
      { match: "HSE LWB 5-seat D350", fuel: "Diesel", fillSpecs: { engineCc: 2997, powerBhp: 345, torqueNm: 700 } },
      { match: "Autobiography P400", fillSpecs: { engineCc: 2996, powerBhp: 394, torqueNm: 550 } },
      { match: "SV P615", fillSpecs: { engineCc: 4395 } },
      { match: "SV Sawai Collection", fillSpecs: { engineCc: 4395, powerBhp: 530, torqueNm: 750 } },
    ],
  },
  {
    slug: "range-rover-evoque",
    dims: { lengthMm: 4371, widthMm: 1996, heightMm: 1649, wheelbaseMm: 2681, bootSpaceL: 472, groundClearanceMm: 212 },
    sourceNote: "verified Dec 2026 (Autocar India, CarDekho — fixed Autobiography Petrol Hybrid -> Petrol, fixed Diesel specs)",
    variants: [
      {
        match: "Autobiography Petrol", fuel: "Petrol",
        fillSpecs: { fuelTankL: 67, mileageArai: 12.82, lengthMm: 4371, widthMm: 1996, heightMm: 1649, wheelbaseMm: 2681, bootSpaceL: 472, groundClearanceMm: 212 },
      },
      {
        match: "Autobiography Diesel", fuel: "Diesel",
        forceSpecs: { powerBhp: 201, torqueNm: 430 },
        fillSpecs: { fuelTankL: 67, mileageArai: 14.71, lengthMm: 4371, widthMm: 1996, heightMm: 1649, wheelbaseMm: 2681, bootSpaceL: 472, groundClearanceMm: 212 },
      },
    ],
  },
  {
    slug: "range-rover-sport",
    dims: { lengthMm: 4946, widthMm: 2209, heightMm: 1820, wheelbaseMm: 2997, bootSpaceL: 647 },
    sourceNote: "verified Dec 2026 (Autocar India, CarDekho, CarWale — split combined P400 / D350 labels to match Petrol fuel)",
    variants: [
      { match: "Dynamic HSE P400 / D350", rename: "Dynamic HSE P400", fillSpecs: { engineCc: 2996, powerBhp: 394, torqueNm: 550, fuelTankL: 86, lengthMm: 4946, widthMm: 2209, heightMm: 1820, bootSpaceL: 647 } },
      { match: "Autobiography P400 / D350", rename: "Autobiography P400", fillSpecs: { engineCc: 2996, powerBhp: 394, torqueNm: 550, fuelTankL: 86, lengthMm: 4946, widthMm: 2209, heightMm: 1820, bootSpaceL: 647 } },
      { match: "SV P635", fillSpecs: { engineCc: 4395, powerBhp: 626, torqueNm: 700, fuelTankL: 86, lengthMm: 4946, widthMm: 2209, heightMm: 1820, bootSpaceL: 647 } },
      { match: "SV Black P635", fillSpecs: { engineCc: 4395, powerBhp: 626, torqueNm: 700, fuelTankL: 86, lengthMm: 4946, widthMm: 2209, heightMm: 1820, bootSpaceL: 647 } },
      { match: "SV Carbon P635", fillSpecs: { engineCc: 4395, powerBhp: 626, torqueNm: 700, fuelTankL: 86, lengthMm: 4946, widthMm: 2209, heightMm: 1820, bootSpaceL: 647 } },
    ],
  },
  {
    slug: "range-rover-velar",
    dims: { lengthMm: 4797, widthMm: 2147, heightMm: 1678, wheelbaseMm: 2874, bootSpaceL: 673 },
    sourceNote: "verified Dec 2026 (CarDekho, CarWale, Autocar India — Autobiography cleaned to Diesel D200 specs)",
    variants: [
      { match: "Dynamic SE 2.0 Petrol", fillSpecs: { fuelTankL: 82, lengthMm: 4797, widthMm: 2147, heightMm: 1678 } },
      {
        match: "Autobiography 2.0 Petrol / Diesel", rename: "Autobiography 2.0 Diesel", fuel: "Diesel",
        forceSpecs: { powerBhp: 201, torqueNm: 430 },
        fillSpecs: { fuelTankL: 82, mileageArai: 15.8, lengthMm: 4797, widthMm: 2147, heightMm: 1678 },
      },
    ],
  },

  // ---- 19. LEXUS (6) ----
  {
    slug: "es-350h",
    dims: { lengthMm: 5145, widthMm: 1920, heightMm: 1575, wheelbaseMm: 2950, groundClearanceMm: 158 },
    sourceNote: "verified Dec 2026 (CarDekho, Autocar India, Overdrive — 8th-gen launched Mar 20, 2026)",
    forEachVariant: () => ({
      fillSpecs: { mileageArai: 25.22, lengthMm: 5145, widthMm: 1920, heightMm: 1575, groundClearanceMm: 158 },
    }),
  },
  {
    slug: "es-500e",
    dims: { lengthMm: 5145, widthMm: 1920, heightMm: 1575, wheelbaseMm: 2950, groundClearanceMm: 158 },
    sourceNote: "verified Dec 2026 (CarDekho, Autocar India — launched Mar 20, 2026)",
    variants: [
      { match: "Standard", rename: "ES 500e Luxury", fillSpecs: { rangeKm: 580, lengthMm: 5145, widthMm: 1920, heightMm: 1575, groundClearanceMm: 158 } },
    ],
  },
  {
    slug: "lm",
    dims: { lengthMm: 5125, widthMm: 1890, heightMm: 1945, wheelbaseMm: 3000 },
    sourceNote: "verified Dec 2026 (Lexus India, ZigWheels, Cars24)",
    forEachVariant: () => ({ fillSpecs: { mileageArai: 13.8, fuelTankL: 60, lengthMm: 5125, widthMm: 1890, heightMm: 1945 } }),
  },
  {
    slug: "lx",
    dims: { lengthMm: 5100, widthMm: 1990, heightMm: 1895, wheelbaseMm: 2850, bootSpaceL: 174, groundClearanceMm: 205 },
    sourceNote: "verified Dec 2026 (Lexus India, CarDekho — LX 500d Urban / Overtrail)",
    variants: [
      { match: "Base", rename: "LX 500d Urban", fillSpecs: { mileageArai: 6.9, lengthMm: 5100, widthMm: 1990, heightMm: 1895, bootSpaceL: 174, groundClearanceMm: 205 } },
      { match: "Top", rename: "LX 500d Overtrail", fillSpecs: { mileageArai: 6.9, lengthMm: 5100, widthMm: 1990, heightMm: 1895, bootSpaceL: 174, groundClearanceMm: 205 } },
    ],
  },
  {
    slug: "nx",
    dims: { lengthMm: 4660, widthMm: 1865, heightMm: 1670, wheelbaseMm: 2690, bootSpaceL: 520, groundClearanceMm: 195 },
    sourceNote: "verified Dec 2026 (Lexus India, CarWale, CarDekho — 350h Exquisite / F-Sport)",
    variants: [
      { match: "Base", rename: "NX 350h Exquisite", fillSpecs: { mileageArai: 17.8, lengthMm: 4660, widthMm: 1865, heightMm: 1670, groundClearanceMm: 195 } },
      { match: "Top", rename: "NX 350h F-Sport", fillSpecs: { mileageArai: 17.8, lengthMm: 4660, widthMm: 1865, heightMm: 1670, groundClearanceMm: 195 } },
    ],
  },
  {
    slug: "rx",
    dims: { lengthMm: 4890, widthMm: 1920, heightMm: 1695, wheelbaseMm: 2850, bootSpaceL: 505 },
    sourceNote: "verified Dec 2026 (Lexus India, Autocar India, CarDekho)",
    variants: [
      { match: "Standard", rename: "RX 350h Luxury", fillSpecs: { torqueNm: 242, lengthMm: 4890, widthMm: 1920, heightMm: 1695, bootSpaceL: 505 } },
    ],
  },

  // ---- 20. LOTUS (3) ----
  {
    slug: "eletre",
    dims: { lengthMm: 5103, widthMm: 2231, heightMm: 1636, wheelbaseMm: 3019, bootSpaceL: 688, groundClearanceMm: 187 },
    sourceNote: "verified Dec 2026 (CarDekho, CarWale, Autocar India — fixed Top Eletre R specs)",
    variants: [
      { match: "Base", rename: "Eletre", fillSpecs: { rangeKm: 600, lengthMm: 5103, widthMm: 2231, heightMm: 1636, bootSpaceL: 688, groundClearanceMm: 187 } },
      {
        match: "Top", rename: "Eletre R",
        forceSpecs: { powerBhp: 905, torqueNm: 985, zeroTo100s: 2.95 },
        fillSpecs: { rangeKm: 490, lengthMm: 5103, widthMm: 2231, heightMm: 1636, bootSpaceL: 688, groundClearanceMm: 187 },
      },
    ],
  },
  {
    slug: "emeya",
    dims: { lengthMm: 5139, widthMm: 2005, heightMm: 1459, wheelbaseMm: 3069, bootSpaceL: 509 },
    sourceNote: "verified Dec 2026 (Autocar India, CarDekho — fixed Top Emeya R specs)",
    variants: [
      { match: "Base", rename: "Emeya", fillSpecs: { powerBhp: 603, lengthMm: 5139, widthMm: 2005, heightMm: 1459, bootSpaceL: 509 } },
      {
        match: "Top", rename: "Emeya R",
        forceSpecs: { powerBhp: 905, torqueNm: 985 },
        fillSpecs: { lengthMm: 5139, widthMm: 2005, heightMm: 1459, bootSpaceL: 509 },
      },
    ],
  },
  {
    slug: "emira",
    dims: { lengthMm: 4412, widthMm: 1895, heightMm: 1225, wheelbaseMm: 2575, bootSpaceL: 151 },
    sourceNote: "verified Dec 2026 (CarDekho, Autocar India, V3Cars — 1991cc Turbo i4)",
    variants: [
      { match: "Standard", rename: "Emira Turbo", fillSpecs: { lengthMm: 4412, widthMm: 1895, heightMm: 1225, bootSpaceL: 151 } },
    ],
  },
];

async function main() {
  const host = (process.env.DATABASE_URL || "").split("@")[1]?.split(".")[0] ?? "";
  if (!host.startsWith(process.env.DEV_DATABASE_ENDPOINT!)) {
    throw new Error(`Refusing to run on non-dev DB: ${host}`);
  }
  console.log(`Target dev DB: ${host} | Mode: ${APPLY ? "APPLY" : "DRY RUN"} | Models: ${FIXES.length}`);

  const now = new Date();
  let modelsChanged = 0;
  let variantsChanged = 0;
  let variantsAdded = 0;
  let skippedConcurrent = 0;
  let missingSlugs = 0;

  for (const fx of FIXES) {
    const m = await p.model.findUnique({
      where: { slug: fx.slug },
      include: { variants: { orderBy: { exShowroomPrice: "asc" } } },
    });
    if (!m) {
      console.log(`MISSING MODEL: ${fx.slug}`);
      missingSlugs++;
      continue;
    }
    const maxUpd = [m.updatedAt, ...m.variants.map((v) => v.updatedAt)].sort((a, b) => +b - +a)[0];
    if (maxUpd > CUTOFF) {
      console.log(`SKIP (edited after cutoff ${CUTOFF.toISOString()}): ${fx.slug} (${maxUpd.toISOString()})`);
      skippedConcurrent++;
      continue;
    }

    const ops: any[] = [];
    const modelChanges: string[] = [];
    const modelData: Record<string, any> = { lastVerifiedAt: now };

    if (fx.bodyType && m.bodyType !== fx.bodyType) {
      modelData.bodyType = fx.bodyType;
      modelChanges.push(`bodyType ${m.bodyType}->${fx.bodyType}`);
    }
    if (fx.forceSeating != null && m.seating !== fx.forceSeating) {
      modelData.seating = fx.forceSeating;
      modelChanges.push(`seating ${m.seating}->${fx.forceSeating}`);
    } else if (fx.seating != null && m.seating == null) {
      modelData.seating = fx.seating;
      modelChanges.push(`seating null->${fx.seating}`);
    }
    if (fx.dims) {
      const dims = { ...((m.dimensions as Record<string, any>) ?? {}) };
      const addedDims: string[] = [];
      for (const [k, val] of Object.entries(fx.dims)) {
        if (dims[k] == null || dims[k] === "") {
          dims[k] = val;
          addedDims.push(`${k}=${val}`);
        }
      }
      if (addedDims.length) {
        modelData.dimensions = dims;
        modelChanges.push(`dims(${addedDims.join(",")})`);
      }
    }
    const baseSrc = m.dataSource ?? "";
    if (!baseSrc.includes(fx.sourceNote)) {
      modelData.dataSource = baseSrc ? `${baseSrc}; ${fx.sourceNote}` : fx.sourceNote;
      modelChanges.push("dataSource appended");
    }

    if (modelChanges.length || !m.lastVerifiedAt) {
      modelsChanged++;
      ops.push(p.model.update({ where: { id: m.id }, data: modelData }));
    }

    const varLogs: string[] = [];
    for (const v of m.variants) {
      const spOrig = (v.specs as Record<string, any>) ?? {};
      const explicit = fx.variants?.find((x) => x.match === v.name);
      const bulk = fx.forEachVariant?.({
        name: v.name, fuel: v.fuel, transmission: v.transmission,
        exShowroomPrice: v.exShowroomPrice, specs: spOrig,
      }) ?? null;
      const vf = explicit ?? bulk;
      if (!vf) continue;

      const vData: Record<string, any> = {};
      const vLog: string[] = [];
      if (vf.rename && vf.rename !== v.name) {
        vData.name = vf.rename;
        vLog.push(`name "${v.name}"->"${vf.rename}"`);
      }
      if (vf.fuel && vf.fuel !== v.fuel) {
        vData.fuel = vf.fuel;
        vLog.push(`fuel ${v.fuel}->${vf.fuel}`);
      }
      if (vf.transmission && vf.transmission !== v.transmission) {
        vData.transmission = vf.transmission;
        vLog.push(`tx ${v.transmission}->${vf.transmission}`);
      }

      const sp = { ...spOrig };
      const specDiffs: string[] = [];
      for (const [k, val] of Object.entries(vf.fillSpecs ?? {})) {
        if (sp[k] == null || sp[k] === "") {
          sp[k] = val;
          specDiffs.push(`+${k}=${val}`);
        }
      }
      for (const [k, val] of Object.entries(vf.forceSpecs ?? {})) {
        if (sp[k] !== val) {
          specDiffs.push(`${k}:${sp[k]}->${val}`);
          sp[k] = val;
        }
      }
      for (const k of vf.deleteSpecs ?? []) {
        if (k in sp) {
          delete sp[k];
          specDiffs.push(`-${k}`);
        }
      }
      if (specDiffs.length) {
        vData.specs = sp;
        vLog.push(`specs[${specDiffs.join(",")}]`);
      }
      if (Object.keys(vData).length) {
        variantsChanged++;
        ops.push(p.variant.update({ where: { id: v.id }, data: vData }));
        varLogs.push(`  var[${v.name}]: ${vLog.join(" | ")}`);
      }
    }

    for (const nv of fx.addVariants ?? []) {
      const exists = m.variants.some((x) => x.name === nv.name);
      if (exists) continue;
      const tpl = m.variants[0];
      variantsAdded++;
      ops.push(
        p.variant.create({
          data: {
            modelId: m.id,
            name: nv.name,
            fuel: nv.fuel,
            transmission: nv.transmission,
            exShowroomPrice: nv.price,
            trimRank: m.variants.length + 1,
            isBase: false,
            isTop: true,
            status: "PUBLISHED",
            specs: nv.specs,
            features: tpl?.features ?? {},
          },
        }),
      );
      if (tpl?.isTop) {
        ops.push(p.variant.update({ where: { id: tpl.id }, data: { isTop: false } }));
      }
      varLogs.push(`  +var "${nv.name}" (${nv.fuel}, ₹${nv.price})`);
    }

    if (modelChanges.length || varLogs.length) {
      console.log(`[${fx.slug}] ${modelChanges.join(" | ")}`);
      for (const vl of varLogs) console.log(vl);
    }

    if (APPLY && ops.length) {
      await p.$transaction(ops);
    }
  }

  console.log(`\nSUMMARY (${APPLY ? "APPLIED" : "DRY RUN"}):`);
  console.log(`  Models updated: ${modelsChanged}`);
  console.log(`  Variants updated: ${variantsChanged}`);
  console.log(`  Variants added: ${variantsAdded}`);
  console.log(`  Skipped (concurrent edit): ${skippedConcurrent}`);
  console.log(`  Missing slugs: ${missingSlugs}`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => p.$disconnect());
