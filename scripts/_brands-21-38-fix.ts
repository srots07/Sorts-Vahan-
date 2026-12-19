/**
 * Verified data-quality fix pass for car brands 21-38 (MG through Volvo — 155 live models).
 * DEV DATABASE ONLY — guards against running on any non-dev endpoint.
 * Default is DRY RUN; pass `--apply` to write changes.
 *
 * Rules:
 *  - Preserves existing `dataSource` by appending our source note (idempotent).
 *  - Preserves existing valid `exShowroomPrice` values.
 *  - Fills empty numeric specs/dimensions/seating; only overrides existing values when
 *    explicitly listed in `forceSpecs` / `forceSeating` / `fuel` / `transmission` / `rename`.
 *  - Skips any model edited after CUTOFF (protects concurrent sessions).
 */
import { PrismaClient } from "@prisma/client";

const p = new PrismaClient();
const APPLY = process.argv.includes("--apply");
const CUTOFF = new Date("2026-12-18T18:18:00Z"); // right after backup-21-38.ts

type NumMap = Record<string, number>;
type VariantFix = {
  match: string;
  rename?: string;
  fuel?: string;
  transmission?: string;
  fillSpecs?: NumMap;
  forceSpecs?: NumMap;
  deleteSpecs?: string[];
};
type ModelFix = {
  slug: string;
  bodyType?: string;
  seating?: number;
  forceSeating?: number;
  dims?: NumMap;
  sourceNote: string;
  variants?: VariantFix[];
  forEachVariant?: (v: { name: string; fuel: string; transmission: string; exShowroomPrice: number; specs: NumMap }) => Partial<Omit<VariantFix, "match">> | null;
};

const FIXES: ModelFix[] = [
  // ---- 21. MG (11) ----
  {
    slug: "astor",
    dims: { lengthMm: 4323, widthMm: 1809, heightMm: 1650, wheelbaseMm: 2585, bootSpaceL: 448, groundClearanceMm: 205 },
    sourceNote: "verified Dec 2026 (CarDekho, Spinny, ZigWheels)",
    forEachVariant: (v) => ({
      fillSpecs: {
        mileageArai: v.transmission === "Automatic" ? 14.82 : 15.43,
        lengthMm: 4323, widthMm: 1809, heightMm: 1650, wheelbaseMm: 2585, bootSpaceL: 448, groundClearanceMm: 205,
      },
    }),
  },
  {
    slug: "comet-ev",
    seating: 4,
    dims: { lengthMm: 2974, widthMm: 1505, heightMm: 1640, wheelbaseMm: 2010, groundClearanceMm: 165 },
    sourceNote: "verified Dec 2026 (CarDekho, Bajaj Finserv)",
    forEachVariant: () => ({ fillSpecs: { seating: 4, lengthMm: 2974, widthMm: 1505, heightMm: 1640, wheelbaseMm: 2010, groundClearanceMm: 165 } }),
  },
  {
    slug: "cyberster",
    dims: { lengthMm: 4535, widthMm: 1913, heightMm: 1329, wheelbaseMm: 2691, groundClearanceMm: 116 },
    sourceNote: "verified Dec 2026 (Autocar India, CarDekho, CarWale)",
    variants: [
      { match: "Standard", rename: "GT", fillSpecs: { rangeKm: 580, lengthMm: 4535, widthMm: 1913, heightMm: 1329, wheelbaseMm: 2691, groundClearanceMm: 116 } },
    ],
  },
  {
    slug: "hector",
    dims: { lengthMm: 4699, widthMm: 1835, heightMm: 1760, wheelbaseMm: 2750, bootSpaceL: 587, groundClearanceMm: 192 },
    sourceNote: "verified Dec 2026 (CarWale, CarDekho)",
    variants: [
      { match: "Standard", rename: "Style 1.5T MT", transmission: "Manual", fillSpecs: { mileageArai: 13.79, lengthMm: 4699, widthMm: 1835, heightMm: 1760, wheelbaseMm: 2750, bootSpaceL: 587, groundClearanceMm: 192 } },
    ],
  },
  {
    slug: "hector-plus",
    dims: { lengthMm: 4699, widthMm: 1835, heightMm: 1760, wheelbaseMm: 2750, bootSpaceL: 530, groundClearanceMm: 192 },
    sourceNote: "verified Dec 2026 (CarDekho, Team-BHP)",
    forEachVariant: () => ({ fillSpecs: { mileageArai: 12.34, lengthMm: 4699, widthMm: 1835, heightMm: 1760, wheelbaseMm: 2750, bootSpaceL: 530, groundClearanceMm: 192 } }),
  },
  {
    slug: "hector-tomahawk-ev",
    dims: { lengthMm: 4745, widthMm: 1850, heightMm: 1770, wheelbaseMm: 2810, bootSpaceL: 528, groundClearanceMm: 230 },
    sourceNote: "verified Dec 2026 (MG Motor India, CarWale, Autocar India — launched Aug 2026)",
    forEachVariant: (v) => ({
      rename: v.name === "Essence – option 2" ? "Essence (Config B)" : undefined,
      fillSpecs: { lengthMm: 4745, widthMm: 1850, heightMm: 1770, wheelbaseMm: 2810, bootSpaceL: 528 },
    }),
  },
  {
    slug: "hector-tomahawk-phev",
    dims: { lengthMm: 4745, widthMm: 1850, heightMm: 1770, wheelbaseMm: 2810, bootSpaceL: 528, groundClearanceMm: 230 },
    sourceNote: "verified Dec 2026 (MG Motor India, ZigWheels, CarDekho — launched Aug 2026; PHEV GST 40%)",
    forEachVariant: () => ({
      fillSpecs: { engineCc: 1498, lengthMm: 4745, widthMm: 1850, heightMm: 1770, wheelbaseMm: 2810, bootSpaceL: 528, groundClearanceMm: 230 },
    }),
  },
  {
    slug: "m9",
    dims: { lengthMm: 5200, widthMm: 2000, heightMm: 1840, wheelbaseMm: 3200, bootSpaceL: 945, groundClearanceMm: 150 },
    sourceNote: "verified Dec 2026 (MG Select, Autocar India, CarDekho)",
    variants: [
      { match: "Standard", rename: "Presidential Limo", fillSpecs: { lengthMm: 5200, widthMm: 2000, heightMm: 1840, wheelbaseMm: 3200, bootSpaceL: 945, groundClearanceMm: 150 } },
    ],
  },
  {
    slug: "majestor",
    dims: { lengthMm: 5046, widthMm: 2016, heightMm: 1870, wheelbaseMm: 2950, bootSpaceL: 343, groundClearanceMm: 219 },
    sourceNote: "verified Dec 2026 (Autocar India, CarDekho — launched May 2026)",
    variants: [
      { match: "Base", rename: "Savvy 4x2 6-Str", fillSpecs: { lengthMm: 5046, widthMm: 2016, heightMm: 1870, wheelbaseMm: 2950, bootSpaceL: 343 } },
      { match: "Top", rename: "Savvy 4x2 7-Str", fillSpecs: { lengthMm: 5046, widthMm: 2016, heightMm: 1870, wheelbaseMm: 2950, bootSpaceL: 343 } },
    ],
  },
  {
    slug: "windsor-ev",
    dims: { lengthMm: 4295, widthMm: 2126, heightMm: 1677, wheelbaseMm: 2700, bootSpaceL: 579, groundClearanceMm: 186 },
    sourceNote: "verified Dec 2026 (CarDekho)",
    forEachVariant: () => ({ fillSpecs: { lengthMm: 4295, widthMm: 2126, heightMm: 1677, wheelbaseMm: 2700, bootSpaceL: 579, groundClearanceMm: 186 } }),
  },
  {
    slug: "zs-ev",
    dims: { lengthMm: 4323, widthMm: 1809, heightMm: 1649, wheelbaseMm: 2585, bootSpaceL: 448, groundClearanceMm: 177 },
    sourceNote: "verified Dec 2026 (CarDekho, Autocar India)",
    forEachVariant: () => ({ fillSpecs: { lengthMm: 4323, widthMm: 1809, heightMm: 1649, wheelbaseMm: 2585, bootSpaceL: 448, groundClearanceMm: 177 } }),
  },

  // ---- 22. MAHINDRA (12; Scorpio-N & XUV 3XO already complete) ----
  {
    slug: "be-6",
    dims: { lengthMm: 4371, widthMm: 1907, heightMm: 1627, wheelbaseMm: 2775, bootSpaceL: 455, groundClearanceMm: 207 },
    sourceNote: "verified Dec 2026 (Autocar India)",
    variants: [
      { match: "Base", rename: "Pack One (59 kWh)", fillSpecs: { rangeKm: 556, lengthMm: 4371, widthMm: 1907, heightMm: 1627, wheelbaseMm: 2775, bootSpaceL: 455, groundClearanceMm: 207 } },
      { match: "Top", rename: "Pack Three (79 kWh)", fillSpecs: { rangeKm: 682, lengthMm: 4371, widthMm: 1907, heightMm: 1627, wheelbaseMm: 2775, bootSpaceL: 455, groundClearanceMm: 207 } },
    ],
  },
  {
    slug: "bolero",
    dims: { lengthMm: 3995, widthMm: 1745, heightMm: 1880, wheelbaseMm: 2680, bootSpaceL: 370, groundClearanceMm: 180 },
    sourceNote: "verified Dec 2026 (CarDekho, Autocar India; sub-4m 1493cc Diesel — GST 2.0 18%)",
    forEachVariant: () => ({
      forceSpecs: { gstRatePct: 18 },
      fillSpecs: { mileageArai: 16.0, lengthMm: 3995, widthMm: 1745, heightMm: 1880, wheelbaseMm: 2680, bootSpaceL: 370, groundClearanceMm: 180 },
    }),
  },
  {
    slug: "bolero-neo",
    dims: { lengthMm: 3995, widthMm: 1795, heightMm: 1817, wheelbaseMm: 2680, bootSpaceL: 384, groundClearanceMm: 180 },
    sourceNote: "verified Dec 2026 (CarDekho; sub-4m 1493cc Diesel — GST 2.0 18%)",
    forEachVariant: () => ({
      forceSpecs: { gstRatePct: 18 },
      fillSpecs: { mileageArai: 17.29, lengthMm: 3995, widthMm: 1795, heightMm: 1817, wheelbaseMm: 2680, bootSpaceL: 384, groundClearanceMm: 180 },
    }),
  },
  {
    slug: "bolero-neo-plus",
    dims: { lengthMm: 4400, widthMm: 1795, heightMm: 1812, wheelbaseMm: 2680, groundClearanceMm: 180 },
    sourceNote: "verified Dec 2026 (CarWale, CarDekho)",
    variants: [
      { match: "Base", rename: "P4", fillSpecs: { mileageArai: 14.0, lengthMm: 4400, widthMm: 1795, heightMm: 1812, wheelbaseMm: 2680, groundClearanceMm: 180 } },
      { match: "Top", rename: "P10", fillSpecs: { mileageArai: 14.0, lengthMm: 4400, widthMm: 1795, heightMm: 1812, wheelbaseMm: 2680, groundClearanceMm: 180 } },
    ],
  },
  {
    slug: "scorpio-classic",
    dims: { lengthMm: 4456, widthMm: 1820, heightMm: 1995, wheelbaseMm: 2680, bootSpaceL: 460, groundClearanceMm: 209 },
    sourceNote: "verified Dec 2026 (ZigWheels, AckoDrive)",
    variants: [
      { match: "Base", rename: "S (7-Str)", fillSpecs: { mileageArai: 14.44, lengthMm: 4456, widthMm: 1820, heightMm: 1995, wheelbaseMm: 2680, bootSpaceL: 460, groundClearanceMm: 209 } },
      { match: "Top", rename: "S11 (7-Str)", fillSpecs: { mileageArai: 14.44, lengthMm: 4456, widthMm: 1820, heightMm: 1995, wheelbaseMm: 2680, bootSpaceL: 460, groundClearanceMm: 209 } },
    ],
  },
  {
    slug: "thar",
    dims: { lengthMm: 3995, widthMm: 1870, heightMm: 1855, wheelbaseMm: 2450, groundClearanceMm: 232 },
    sourceNote: "verified Dec 2026 (Autocar India, CarDekho; base ₹10.32L is AXT 1.5D RWD GST 18%, top ₹18.99L is ZXT 2.2D 4WD AT GST 40%)",
    variants: [
      {
        match: "Base", rename: "AXT 1.5D RWD MT", fuel: "Diesel",
        forceSpecs: { gstRatePct: 18 },
        fillSpecs: { engineCc: 1497, powerBhp: 117, torqueNm: 300, lengthMm: 3995, widthMm: 1870, heightMm: 1855, wheelbaseMm: 2450, groundClearanceMm: 232 },
      },
      {
        match: "Top", rename: "ZXT 2.2D 4WD AT", fuel: "Diesel", transmission: "Automatic",
        fillSpecs: { engineCc: 2184, powerBhp: 150, torqueNm: 330, lengthMm: 3995, widthMm: 1870, heightMm: 1855, wheelbaseMm: 2450, groundClearanceMm: 232 },
      },
    ],
  },
  {
    slug: "thar-roxx",
    dims: { lengthMm: 4428, widthMm: 1870, heightMm: 1923, wheelbaseMm: 2850, bootSpaceL: 447, groundClearanceMm: 226 },
    sourceNote: "verified Dec 2026 (CarDekho, ZigWheels)",
    forEachVariant: () => ({
      fillSpecs: { engineCc: 1997, powerBhp: 160, torqueNm: 330, mileageArai: 12.4, lengthMm: 4428, widthMm: 1870, heightMm: 1923, wheelbaseMm: 2850, bootSpaceL: 447, groundClearanceMm: 226 },
    }),
  },
  {
    slug: "xev-9s",
    dims: { lengthMm: 4737, widthMm: 1900, heightMm: 1747, wheelbaseMm: 2762, bootSpaceL: 527, groundClearanceMm: 205 },
    sourceNote: "verified Dec 2026 (Autocar India, CarDekho)",
    variants: [
      { match: "Base", rename: "Pack One Above (70 kWh)", forceSpecs: { batteryKwh: 70 }, fillSpecs: { rangeKm: 600, powerBhp: 245, lengthMm: 4737, widthMm: 1900, heightMm: 1747, wheelbaseMm: 2762, bootSpaceL: 527, groundClearanceMm: 205 } },
      { match: "Top", rename: "Pack Three Above (79 kWh)", forceSpecs: { batteryKwh: 79 }, fillSpecs: { rangeKm: 679, powerBhp: 282, lengthMm: 4737, widthMm: 1900, heightMm: 1747, wheelbaseMm: 2762, bootSpaceL: 527, groundClearanceMm: 205 } },
    ],
  },
  {
    slug: "xev-9e",
    dims: { lengthMm: 4789, widthMm: 1907, heightMm: 1694, wheelbaseMm: 2775, bootSpaceL: 663, groundClearanceMm: 207 },
    sourceNote: "verified Dec 2026 (Autocar India, AckoDrive)",
    variants: [
      { match: "Standard", rename: "Pack One", fillSpecs: { lengthMm: 4789, widthMm: 1907, heightMm: 1694, wheelbaseMm: 2775, bootSpaceL: 663, groundClearanceMm: 207 } },
    ],
  },
  {
    slug: "xuv-3xo-ev",
    dims: { lengthMm: 3990, widthMm: 1821, heightMm: 1653, wheelbaseMm: 2600, bootSpaceL: 364, groundClearanceMm: 190 },
    sourceNote: "verified Dec 2026 (CarDekho, Autocar India)",
    variants: [
      { match: "Base", rename: "AX5", fillSpecs: { rangeKm: 456, lengthMm: 3990, widthMm: 1821, heightMm: 1653, wheelbaseMm: 2600, bootSpaceL: 364, groundClearanceMm: 190 } },
      { match: "Top", rename: "AX7L", fillSpecs: { rangeKm: 456, lengthMm: 3990, widthMm: 1821, heightMm: 1653, wheelbaseMm: 2600, bootSpaceL: 364, groundClearanceMm: 190 } },
    ],
  },
  {
    slug: "xuv-7xo",
    dims: { lengthMm: 4695, widthMm: 1890, heightMm: 1755, wheelbaseMm: 2750, bootSpaceL: 240, groundClearanceMm: 200 },
    sourceNote: "verified Dec 2026 (CarDekho, ZigWheels, CarWale)",
    forEachVariant: () => ({
      fillSpecs: { engineCc: 1997, powerBhp: 200, torqueNm: 380, mileageArai: 13.0, lengthMm: 4695, widthMm: 1890, heightMm: 1755, wheelbaseMm: 2750, bootSpaceL: 240, groundClearanceMm: 200 },
    }),
  },
  {
    slug: "xuv400-ev",
    dims: { lengthMm: 4200, widthMm: 1821, heightMm: 1634, wheelbaseMm: 2600, bootSpaceL: 378, groundClearanceMm: 200 },
    sourceNote: "verified Dec 2026 (CarDekho, CarWale)",
    variants: [
      { match: "Base", rename: "EC Pro (34.5 kWh)", fillSpecs: { lengthMm: 4200, widthMm: 1821, heightMm: 1634, wheelbaseMm: 2600, bootSpaceL: 378, groundClearanceMm: 200 } },
      { match: "Top", rename: "EL Pro DT (39.4 kWh)", fillSpecs: { lengthMm: 4200, widthMm: 1821, heightMm: 1634, wheelbaseMm: 2600, bootSpaceL: 378, groundClearanceMm: 200 } },
    ],
  },

  // ---- 23. MARUTI SUZUKI (15; Baleno/Brezza/Dzire/Fronx/Swift/Grand Vitara already complete) ----
  {
    slug: "alto-k10",
    seating: 5,
    dims: { lengthMm: 3530, widthMm: 1490, heightMm: 1520, wheelbaseMm: 2380, bootSpaceL: 214, groundClearanceMm: 167 },
    sourceNote: "verified Dec 2026 (CarDekho, AckoDrive; sub-4m 998cc — GST 2.0 18%)",
    forEachVariant: (v) => ({
      transmission: v.name === "STD" ? "Manual" : undefined,
      forceSpecs: { gstRatePct: 18 },
      fillSpecs: { engineCc: 998, powerBhp: 68, torqueNm: 91.1, mileageArai: 24.39, seating: 5, lengthMm: 3530, widthMm: 1490, heightMm: 1520, wheelbaseMm: 2380, bootSpaceL: 214, groundClearanceMm: 167 },
    }),
  },
  {
    slug: "celerio",
    seating: 5,
    dims: { lengthMm: 3695, widthMm: 1655, heightMm: 1555, wheelbaseMm: 2435, bootSpaceL: 313, groundClearanceMm: 170 },
    sourceNote: "verified Dec 2026 (CarDekho; sub-4m 998cc — GST 2.0 18%)",
    forEachVariant: () => ({
      forceSpecs: { gstRatePct: 18 },
      fillSpecs: { engineCc: 998, powerBhp: 67.58, torqueNm: 91.1, mileageArai: 24.97, seating: 5, lengthMm: 3695, widthMm: 1655, heightMm: 1555, wheelbaseMm: 2435, bootSpaceL: 313, groundClearanceMm: 170 },
    }),
  },
  {
    slug: "eeco",
    seating: 5,
    dims: { lengthMm: 3675, widthMm: 1475, heightMm: 1825, wheelbaseMm: 2350, bootSpaceL: 540, groundClearanceMm: 160 },
    sourceNote: "verified Dec 2026 (CarDekho, AckoDrive; sub-4m 1197cc — GST 2.0 18%)",
    forEachVariant: (v) => ({
      forceSpecs: { gstRatePct: 18 },
      fillSpecs: {
        engineCc: 1197,
        powerBhp: v.fuel === "CNG" ? 71 : 80,
        torqueNm: v.fuel === "CNG" ? 95 : 104.4,
        mileageArai: v.fuel === "CNG" ? 26.78 : 19.71,
        seating: 5, lengthMm: 3675, widthMm: 1475, heightMm: 1825, wheelbaseMm: 2350, bootSpaceL: 540, groundClearanceMm: 160,
      },
    }),
  },
  {
    slug: "ertiga",
    seating: 7,
    dims: { lengthMm: 4395, widthMm: 1735, heightMm: 1690, wheelbaseMm: 2740, bootSpaceL: 209, groundClearanceMm: 185 },
    sourceNote: "verified Dec 2026 (CarDekho, V3Cars; GST 40%)",
    forEachVariant: (v) => ({
      transmission: v.name === "LXi" ? "Manual" : undefined,
      fillSpecs: { engineCc: 1462, powerBhp: 101.64, torqueNm: 136.8, mileageArai: 20.51, seating: 7, lengthMm: 4395, widthMm: 1735, heightMm: 1690, wheelbaseMm: 2740, bootSpaceL: 209, groundClearanceMm: 185 },
    }),
  },
  {
    slug: "invicto",
    seating: 7,
    dims: { lengthMm: 4755, widthMm: 1845, heightMm: 1795, wheelbaseMm: 2850, bootSpaceL: 239, groundClearanceMm: 185 },
    sourceNote: "verified Dec 2026 (ZigWheels, CarDekho — Strong Hybrid, NOT Petrol; GST 40%)",
    variants: [
      { match: "Base", rename: "Zeta Plus 7S", fuel: "Hybrid", fillSpecs: { engineCc: 1987, powerBhp: 183, torqueNm: 188, mileageArai: 23.24, seating: 7, lengthMm: 4755, widthMm: 1845, heightMm: 1795, wheelbaseMm: 2850, bootSpaceL: 239, groundClearanceMm: 185 } },
      { match: "Top", rename: "Alpha Plus 7S", fuel: "Hybrid", fillSpecs: { engineCc: 1987, powerBhp: 183, torqueNm: 188, mileageArai: 23.24, seating: 7, lengthMm: 4755, widthMm: 1845, heightMm: 1795, wheelbaseMm: 2850, bootSpaceL: 239, groundClearanceMm: 185 } },
    ],
  },
  {
    slug: "jimny",
    seating: 4,
    dims: { lengthMm: 3985, widthMm: 1645, heightMm: 1720, wheelbaseMm: 2590, bootSpaceL: 211, groundClearanceMm: 210 },
    sourceNote: "verified Dec 2026 (CarDekho, ZigWheels; 1462cc Petrol >1200cc — GST 40%)",
    variants: [
      { match: "Base", rename: "Zeta MT", transmission: "Manual", fillSpecs: { engineCc: 1462, powerBhp: 103, torqueNm: 134.2, mileageArai: 16.94, seating: 4, lengthMm: 3985, widthMm: 1645, heightMm: 1720, wheelbaseMm: 2590, bootSpaceL: 211, groundClearanceMm: 210 } },
      { match: "Top", rename: "Alpha DT AT", fillSpecs: { engineCc: 1462, powerBhp: 103, torqueNm: 134.2, mileageArai: 16.39, seating: 4, lengthMm: 3985, widthMm: 1645, heightMm: 1720, wheelbaseMm: 2590, bootSpaceL: 211, groundClearanceMm: 210 } },
    ],
  },
  {
    slug: "s-presso",
    seating: 5,
    dims: { lengthMm: 3565, widthMm: 1520, heightMm: 1567, wheelbaseMm: 2380, bootSpaceL: 240, groundClearanceMm: 180 },
    sourceNote: "verified Dec 2026 (CarDekho, AckoDrive; sub-4m 998cc — GST 2.0 18%)",
    forEachVariant: () => ({
      forceSpecs: { gstRatePct: 18 },
      fillSpecs: { engineCc: 998, powerBhp: 68, torqueNm: 91.1, mileageArai: 24.12, seating: 5, lengthMm: 3565, widthMm: 1520, heightMm: 1567, wheelbaseMm: 2380, bootSpaceL: 240, groundClearanceMm: 180 },
    }),
  },
  {
    slug: "tour-h1",
    seating: 5,
    dims: { lengthMm: 3530, widthMm: 1490, heightMm: 1520, wheelbaseMm: 2380, bootSpaceL: 214, groundClearanceMm: 160 },
    sourceNote: "verified Dec 2026 (Maruti Commercial, CarDekho; GST 18%)",
    variants: [
      { match: "Standard", rename: "Tour H1 Petrol", fillSpecs: { mileageArai: 24.39, seating: 5, lengthMm: 3530, widthMm: 1490, heightMm: 1520, wheelbaseMm: 2380, bootSpaceL: 214, groundClearanceMm: 160 } },
    ],
  },
  {
    slug: "tour-m",
    seating: 7,
    dims: { lengthMm: 4395, widthMm: 1735, heightMm: 1690, wheelbaseMm: 2740, bootSpaceL: 209, groundClearanceMm: 185 },
    sourceNote: "verified Dec 2026 (CarDekho, Maxabout; GST 40%)",
    variants: [
      { match: "Standard", rename: "Tour M 1.5L 5MT", fillSpecs: { engineCc: 1462, powerBhp: 103, torqueNm: 138, mileageArai: 21.1, seating: 7, lengthMm: 4395, widthMm: 1735, heightMm: 1690, wheelbaseMm: 2740, bootSpaceL: 209, groundClearanceMm: 185 } },
    ],
  },
  {
    slug: "tour-s",
    seating: 5,
    dims: { lengthMm: 3995, widthMm: 1735, heightMm: 1525, wheelbaseMm: 2450, bootSpaceL: 382, groundClearanceMm: 163 },
    sourceNote: "verified Dec 2026 (Maruti Commercial, CarDekho; sub-4m 1197cc — GST 2.0 18%)",
    variants: [
      {
        match: "Standard", rename: "Tour S 1.2L 5MT",
        forceSpecs: { gstRatePct: 18 },
        fillSpecs: { engineCc: 1197, powerBhp: 80, torqueNm: 111.7, mileageArai: 26.06, seating: 5, lengthMm: 3995, widthMm: 1735, heightMm: 1525, wheelbaseMm: 2450, bootSpaceL: 382, groundClearanceMm: 163 },
      },
    ],
  },
  {
    slug: "victoris",
    seating: 5,
    dims: { lengthMm: 4360, widthMm: 1795, heightMm: 1655, wheelbaseMm: 2600, bootSpaceL: 439, groundClearanceMm: 210 },
    sourceNote: "verified Dec 2026 (V3Cars, HT Auto — launched late 2025; GST 40%)",
    forEachVariant: () => ({
      fillSpecs: { engineCc: 1462, powerBhp: 101.64, torqueNm: 139, mileageArai: 21.18, seating: 5, lengthMm: 4360, widthMm: 1795, heightMm: 1655, wheelbaseMm: 2600, bootSpaceL: 439, groundClearanceMm: 210 },
    }),
  },
  {
    slug: "wagon-r",
    seating: 5,
    dims: { lengthMm: 3655, widthMm: 1620, heightMm: 1675, wheelbaseMm: 2435, bootSpaceL: 341, groundClearanceMm: 170 },
    sourceNote: "verified Dec 2026 (CarDekho, CarWale; sub-4m <=1200cc — GST 2.0 18%)",
    variants: [
      { match: "LXi", forceSpecs: { gstRatePct: 18 }, fillSpecs: { engineCc: 998, powerBhp: 67.6, torqueNm: 91.1, mileageArai: 24.35, seating: 5, lengthMm: 3655, widthMm: 1620, heightMm: 1675, wheelbaseMm: 2435, bootSpaceL: 341, groundClearanceMm: 170 } },
      { match: "ZXi+", forceSpecs: { gstRatePct: 18 }, fillSpecs: { engineCc: 1197, powerBhp: 88.5, torqueNm: 113, mileageArai: 23.56, seating: 5, lengthMm: 3655, widthMm: 1620, heightMm: 1675, wheelbaseMm: 2435, bootSpaceL: 341, groundClearanceMm: 170 } },
    ],
  },
  {
    slug: "xl6",
    seating: 6,
    dims: { lengthMm: 4445, widthMm: 1775, heightMm: 1755, wheelbaseMm: 2740, bootSpaceL: 209, groundClearanceMm: 180 },
    sourceNote: "verified Dec 2026 (HT Auto, Spinny; GST 40%)",
    forEachVariant: () => ({
      fillSpecs: { engineCc: 1462, powerBhp: 101.64, torqueNm: 137, mileageArai: 20.27, seating: 6, lengthMm: 4445, widthMm: 1775, heightMm: 1755, wheelbaseMm: 2740, bootSpaceL: 209, groundClearanceMm: 180 },
    }),
  },
  {
    slug: "e-vitara",
    seating: 5,
    dims: { lengthMm: 4275, widthMm: 1800, heightMm: 1640, wheelbaseMm: 2700, bootSpaceL: 310, groundClearanceMm: 185 },
    sourceNote: "verified Dec 2026 (CarandBike, ZigWheels, CarDekho)",
    variants: [
      { match: "Base", rename: "Delta (49 kWh)", fillSpecs: { rangeKm: 440, powerBhp: 142, torqueNm: 193, seating: 5, lengthMm: 4275, widthMm: 1800, heightMm: 1640, wheelbaseMm: 2700, bootSpaceL: 310, groundClearanceMm: 185 } },
      { match: "Top", rename: "Alpha DT (61 kWh)", forceSpecs: { batteryKwh: 61 }, fillSpecs: { rangeKm: 543, powerBhp: 172, torqueNm: 193, seating: 5, lengthMm: 4275, widthMm: 1800, heightMm: 1640, wheelbaseMm: 2700, bootSpaceL: 310, groundClearanceMm: 185 } },
    ],
  },

  // ---- 24. MASERATI (7) ----
  {
    slug: "gt2-stradale",
    seating: 2,
    dims: { lengthMm: 4669, widthMm: 1965, heightMm: 1222, wheelbaseMm: 2700, bootSpaceL: 100, groundClearanceMm: 110 },
    sourceNote: "verified Dec 2026 (CarWale, CarDekho)",
    variants: [
      { match: "Standard", rename: "3.0L V6 Coupe", fillSpecs: { mileageArai: 8.6, seating: 2, lengthMm: 4669, widthMm: 1965, heightMm: 1222, wheelbaseMm: 2700, bootSpaceL: 100, groundClearanceMm: 110 } },
    ],
  },
  {
    slug: "grancabrio",
    seating: 4,
    dims: { lengthMm: 4959, widthMm: 2113, heightMm: 1365, wheelbaseMm: 2929 },
    sourceNote: "verified Dec 2026 (CarWale)",
    variants: [
      { match: "Standard", rename: "Modena", fillSpecs: { engineCc: 2992, powerBhp: 483, torqueNm: 600, seating: 4, lengthMm: 4959, widthMm: 2113, heightMm: 1365, wheelbaseMm: 2929 } },
    ],
  },
  {
    slug: "granturismo",
    seating: 4,
    dims: { lengthMm: 4959, widthMm: 1957, heightMm: 1353, wheelbaseMm: 2929 },
    sourceNote: "verified Dec 2026 (CarWale)",
    variants: [
      { match: "Standard", rename: "Modena", fillSpecs: { engineCc: 2992, powerBhp: 483, torqueNm: 600, seating: 4, lengthMm: 4959, widthMm: 1957, heightMm: 1353, wheelbaseMm: 2929 } },
    ],
  },
  {
    slug: "granturismo-folgore",
    seating: 4,
    dims: { lengthMm: 4966, widthMm: 2113, heightMm: 1365, wheelbaseMm: 2929 },
    sourceNote: "verified Dec 2026 (CarWale)",
    variants: [
      { match: "Standard", rename: "Folgore AWD", fillSpecs: { rangeKm: 441, seating: 4, lengthMm: 4966, widthMm: 2113, heightMm: 1365, wheelbaseMm: 2929 } },
    ],
  },
  {
    slug: "grecale",
    seating: 5,
    dims: { lengthMm: 4847, widthMm: 1979, heightMm: 1667, wheelbaseMm: 2901 },
    sourceNote: "verified Dec 2026 (CarWale)",
    variants: [
      { match: "Grecale", fillSpecs: { engineCc: 1995, powerBhp: 296, torqueNm: 450, seating: 5, lengthMm: 4847, widthMm: 1979, heightMm: 1667, wheelbaseMm: 2901 } },
      { match: "Grecale Modena", fillSpecs: { engineCc: 1995, powerBhp: 325, torqueNm: 450, seating: 5, lengthMm: 4847, widthMm: 1979, heightMm: 1667, wheelbaseMm: 2901 } },
      { match: "Grecale Modena V6", fillSpecs: { engineCc: 3000, powerBhp: 325, torqueNm: 450, seating: 5, lengthMm: 4847, widthMm: 1979, heightMm: 1667, wheelbaseMm: 2901 } },
      { match: "Grecale Trofeo V6", fillSpecs: { engineCc: 3000, powerBhp: 523, torqueNm: 620, seating: 5, lengthMm: 4859, widthMm: 1979, heightMm: 1659, wheelbaseMm: 2901 } },
    ],
  },
  {
    slug: "grecale-folgore",
    seating: 5,
    dims: { lengthMm: 4865, widthMm: 1948, heightMm: 1651, wheelbaseMm: 2903, bootSpaceL: 535 },
    sourceNote: "verified Dec 2026 (CarWale, evsoch)",
    variants: [
      { match: "Standard", rename: "Folgore AWD", fillSpecs: { seating: 5, lengthMm: 4865, widthMm: 1948, heightMm: 1651, wheelbaseMm: 2903, bootSpaceL: 535 } },
    ],
  },
  {
    slug: "mcpura",
    seating: 2,
    dims: { lengthMm: 4667, widthMm: 1965, heightMm: 1226, wheelbaseMm: 2700 },
    sourceNote: "verified Dec 2026 (CarWale)",
    variants: [
      { match: "Standard", rename: "Coupe", fillSpecs: { seating: 2, lengthMm: 4667, widthMm: 1965, heightMm: 1226, wheelbaseMm: 2700 } },
    ],
  },

  // ---- 25. MCLAREN (3) ----
  {
    slug: "750s",
    seating: 2,
    dims: { lengthMm: 4543, widthMm: 2161, heightMm: 1196, wheelbaseMm: 2450, bootSpaceL: 210, groundClearanceMm: 107 },
    sourceNote: "verified Dec 2026 (CarDekho)",
    variants: [
      { match: "Standard", rename: "Coupe", fillSpecs: { mileageArai: 6.1, seating: 2, lengthMm: 4543, widthMm: 2161, heightMm: 1196, wheelbaseMm: 2450 } },
    ],
  },
  {
    slug: "artura",
    seating: 2,
    dims: { lengthMm: 4539, widthMm: 1913, heightMm: 1193, wheelbaseMm: 2640, bootSpaceL: 160, groundClearanceMm: 110 },
    sourceNote: "verified Dec 2026 (carandbike — V6 PHEV Hybrid, NOT EV; GST 2.0 40%)",
    variants: [
      {
        match: "Standard", rename: "3.0L V6 PHEV Coupe", fuel: "Hybrid",
        forceSpecs: { gstRatePct: 40 },
        fillSpecs: { powerBhp: 671, mileageArai: 12.0, seating: 2, lengthMm: 4539, widthMm: 1913, heightMm: 1193, wheelbaseMm: 2640, groundClearanceMm: 110 },
      },
    ],
  },
  {
    slug: "gts",
    seating: 2,
    dims: { lengthMm: 4683, widthMm: 2095, heightMm: 1213, wheelbaseMm: 2928, bootSpaceL: 570, groundClearanceMm: 110 },
    sourceNote: "verified Dec 2026 (CarDekho)",
    variants: [
      { match: "Standard", rename: "4.0L V8 Coupe", fillSpecs: { mileageArai: 8.4, seating: 2, lengthMm: 4683, widthMm: 2095, heightMm: 1213, groundClearanceMm: 110 } },
    ],
  },

  // ---- 26. MERCEDES-BENZ (23) ----
  {
    slug: "a-class-hatchback",
    seating: 5,
    dims: { lengthMm: 4445, widthMm: 1850, heightMm: 1414, wheelbaseMm: 2729, bootSpaceL: 370 },
    sourceNote: "verified Dec 2026 (CarWale, CarDekho, HT Auto)",
    variants: [
      { match: "Standard", rename: "AMG A 45 S 4MATIC+", fillSpecs: { engineCc: 1991, mileageArai: 10.0, seating: 5, lengthMm: 4445, widthMm: 1850, heightMm: 1414, wheelbaseMm: 2729, bootSpaceL: 370 } },
    ],
  },
  {
    slug: "amg-gt-coupe",
    seating: 4,
    dims: { lengthMm: 4728, widthMm: 1984, heightMm: 1354, wheelbaseMm: 2700, bootSpaceL: 321 },
    sourceNote: "verified Dec 2026 (Autocar India, CarDekho, Mercedes-Benz India)",
    variants: [
      { match: "Standard", rename: "AMG GT 63 4MATIC+", fillSpecs: { engineCc: 3982, powerBhp: 576, torqueNm: 850, mileageArai: 7.0, seating: 4, lengthMm: 4728, widthMm: 1984, heightMm: 1354, wheelbaseMm: 2700, bootSpaceL: 321 } },
    ],
  },
  {
    slug: "c-class",
    seating: 5,
    dims: { lengthMm: 4751, widthMm: 1820, heightMm: 1437, wheelbaseMm: 2865, bootSpaceL: 480, groundClearanceMm: 157 },
    sourceNote: "verified Dec 2026 (CarAndBike, AckoDrive — C 200 Petrol 48V MHEV)",
    variants: [
      { match: "Standard", rename: "C 200", fuel: "Petrol", fillSpecs: { engineCc: 1496, powerBhp: 204, torqueNm: 300, seating: 5, lengthMm: 4751, widthMm: 1820, heightMm: 1437, wheelbaseMm: 2865, bootSpaceL: 480, groundClearanceMm: 157 } },
    ],
  },
  {
    slug: "cla",
    seating: 5,
    dims: { lengthMm: 4723, widthMm: 1855, heightMm: 1468, bootSpaceL: 405 },
    sourceNote: "verified Dec 2026 (Mercedes-Benz India, CarDekho — 2026 CLA 200 EV)",
    variants: [
      { match: "Standard", rename: "CLA 200", fillSpecs: { powerBhp: 221, torqueNm: 335, seating: 5, lengthMm: 4723, widthMm: 1855, heightMm: 1468, bootSpaceL: 405 } },
    ],
  },
  {
    slug: "cle-cabriolet",
    seating: 4,
    dims: { lengthMm: 4850, widthMm: 2042, heightMm: 1424, wheelbaseMm: 2865, bootSpaceL: 295, groundClearanceMm: 157 },
    sourceNote: "verified Dec 2026 (Autocar India, CarDekho)",
    variants: [
      { match: "Standard", rename: "CLE 300 4MATIC AMG Line", fillSpecs: { engineCc: 1999, torqueNm: 400, seating: 4, lengthMm: 4850, widthMm: 2042, heightMm: 1424, wheelbaseMm: 2865, bootSpaceL: 295, groundClearanceMm: 157 } },
    ],
  },
  {
    slug: "cle-coupe",
    seating: 4,
    dims: { lengthMm: 4941, wheelbaseMm: 2875 },
    sourceNote: "verified Dec 2026 (CarDekho, CarWale, CarAndBike)",
    variants: [
      { match: "Standard", rename: "AMG CLE 53 4MATIC+", fillSpecs: { engineCc: 2999, mileageArai: 10.0, seating: 4, lengthMm: 4941, wheelbaseMm: 2875 } },
    ],
  },
  {
    slug: "e-class",
    seating: 5,
    dims: { lengthMm: 4949 },
    sourceNote: "verified Dec 2026 (Spinny, HT Auto, CarWale — ₹1.45 Cr = AMG E 53 Hybrid 4MATIC+ PHEV, NOT EV; GST 2.0 40%)",
    variants: [
      {
        match: "Standard", rename: "AMG E 53 Hybrid 4MATIC+", fuel: "Hybrid",
        forceSpecs: { gstRatePct: 40 },
        fillSpecs: { engineCc: 2999, powerBhp: 585, torqueNm: 750, batteryKwh: 21.2, rangeKm: 100, seating: 5, lengthMm: 4949 },
      },
    ],
  },
  {
    slug: "eqs",
    seating: 5,
    dims: { lengthMm: 5216, widthMm: 1926, heightMm: 1512, wheelbaseMm: 3210 },
    sourceNote: "verified Dec 2026 (CarWale, Autocar India, CarDekho)",
    variants: [
      { match: "Standard", rename: "EQS 580 4MATIC", fillSpecs: { powerBhp: 516, torqueNm: 858, seating: 5, lengthMm: 5216, widthMm: 1926, heightMm: 1512, wheelbaseMm: 3210 } },
    ],
  },
  {
    slug: "g-class",
    seating: 5,
    dims: { lengthMm: 4825, widthMm: 2187, heightMm: 1973, wheelbaseMm: 2890, bootSpaceL: 640, groundClearanceMm: 241 },
    sourceNote: "verified Dec 2026 (Mercedes-Benz India, CarDekho, CarWale)",
    variants: [
      { match: "Standard", rename: "G 450d AMG Line", fuel: "Diesel", fillSpecs: { engineCc: 2989, powerBhp: 362, torqueNm: 750, seating: 5, lengthMm: 4825, widthMm: 2187, heightMm: 1973, wheelbaseMm: 2890, bootSpaceL: 640, groundClearanceMm: 241 } },
    ],
  },
  {
    slug: "g-class-electric",
    seating: 5,
    dims: { lengthMm: 4624, widthMm: 2187, heightMm: 1986, wheelbaseMm: 2890, bootSpaceL: 620, groundClearanceMm: 257 },
    sourceNote: "verified Dec 2026 (Mercedes-Benz India, CarDekho, CarWale)",
    variants: [
      { match: "Standard", rename: "G 580 with EQ Technology", fillSpecs: { rangeKm: 473, seating: 5, lengthMm: 4624, widthMm: 2187, heightMm: 1986, wheelbaseMm: 2890, bootSpaceL: 620, groundClearanceMm: 257 } },
    ],
  },
  {
    slug: "gla",
    seating: 5,
    dims: { lengthMm: 4412, widthMm: 2020, heightMm: 1616, wheelbaseMm: 2729, bootSpaceL: 427 },
    sourceNote: "verified Dec 2026 (Mercedes-Benz India, CarDekho, HT Auto)",
    variants: [
      { match: "Standard", rename: "GLA 200", fillSpecs: { engineCc: 1332, powerBhp: 161, torqueNm: 270, mileageArai: 17.4, seating: 5, lengthMm: 4412, widthMm: 2020, heightMm: 1616, wheelbaseMm: 2729, bootSpaceL: 427 } },
    ],
  },
  {
    slug: "glc",
    seating: 5,
    dims: { lengthMm: 4716, widthMm: 1890, heightMm: 1640, wheelbaseMm: 2888, bootSpaceL: 620 },
    sourceNote: "verified Dec 2026 (Autocar India, HT Auto)",
    variants: [
      { match: "Standard", rename: "GLC 300 4MATIC", fillSpecs: { engineCc: 1999, powerBhp: 255, torqueNm: 400, seating: 5, lengthMm: 4716, widthMm: 1890, heightMm: 1640, wheelbaseMm: 2888, bootSpaceL: 620 } },
    ],
  },
  {
    slug: "glc-coupe",
    seating: 5,
    dims: { lengthMm: 4792, widthMm: 2076, heightMm: 1603, wheelbaseMm: 2888, bootSpaceL: 545 },
    sourceNote: "verified Dec 2026 (Autocar India, CarDekho, CarWale)",
    variants: [
      { match: "Standard", rename: "AMG GLC 43 4MATIC", fillSpecs: { engineCc: 1991, powerBhp: 416, torqueNm: 500, seating: 5, lengthMm: 4792, widthMm: 2076, heightMm: 1603, wheelbaseMm: 2888, bootSpaceL: 545 } },
    ],
  },
  {
    slug: "glc-electric",
    seating: 5,
    dims: { lengthMm: 4856, widthMm: 1913, wheelbaseMm: 2972, bootSpaceL: 570 },
    sourceNote: "verified Dec 2026 (Autocar India, CarDekho, CarWale)",
    variants: [
      { match: "Standard", rename: "GLC 400 4MATIC", fillSpecs: { rangeKm: 711, powerBhp: 483, torqueNm: 800, seating: 5, lengthMm: 4856, widthMm: 1913, wheelbaseMm: 2972, bootSpaceL: 570 } },
    ],
  },
  {
    slug: "gle",
    seating: 5,
    dims: { lengthMm: 4924, widthMm: 2010, heightMm: 1797, wheelbaseMm: 2995 },
    sourceNote: "verified Dec 2026 (Mercedes-Benz India, CarDekho, CarAndBike)",
    variants: [
      { match: "Standard", rename: "GLE 300d 4MATIC", fuel: "Diesel", fillSpecs: { engineCc: 1993, powerBhp: 265, torqueNm: 550, seating: 5, lengthMm: 4924, widthMm: 2010, heightMm: 1797, wheelbaseMm: 2995 } },
    ],
  },
  {
    slug: "gle-coupe",
    seating: 5,
    dims: { lengthMm: 4961, widthMm: 2014, heightMm: 1716, wheelbaseMm: 2935, bootSpaceL: 655, groundClearanceMm: 200 },
    sourceNote: "verified Dec 2026 (Mercedes-Benz India, CarAndBike, Team-BHP)",
    variants: [
      { match: "Standard", rename: "AMG GLE 53 4MATIC+", fillSpecs: { engineCc: 2999, seating: 5, lengthMm: 4961, widthMm: 2014, heightMm: 1716, wheelbaseMm: 2935, bootSpaceL: 655, groundClearanceMm: 200 } },
    ],
  },
  {
    slug: "gls",
    seating: 7,
    dims: { lengthMm: 5209, widthMm: 2157, heightMm: 1823, wheelbaseMm: 3135 },
    sourceNote: "verified Dec 2026 (ZigWheels, HT Auto, CarDekho)",
    variants: [
      { match: "Standard", rename: "GLS 450 4MATIC", fillSpecs: { engineCc: 2999, powerBhp: 375, torqueNm: 500, seating: 7, lengthMm: 5209, widthMm: 2157, heightMm: 1823, wheelbaseMm: 3135 } },
    ],
  },
  {
    slug: "maybach-eqs-suv",
    seating: 4,
    dims: { lengthMm: 5125, widthMm: 2157, heightMm: 1721, wheelbaseMm: 3210, bootSpaceL: 440 },
    sourceNote: "verified Dec 2026 (CarDekho, CarWale, Mercedes-Benz India)",
    variants: [
      { match: "Standard", rename: "Maybach EQS 680 SUV", fillSpecs: { seating: 4, lengthMm: 5125, widthMm: 2157, heightMm: 1721, wheelbaseMm: 3210, bootSpaceL: 440 } },
    ],
  },
  {
    slug: "mercedes-benz-maybach-gls",
    seating: 4,
    dims: { lengthMm: 5208, widthMm: 2157, heightMm: 1838, wheelbaseMm: 3135, bootSpaceL: 520 },
    sourceNote: "verified Dec 2026 (HT Auto, ZigWheels, CarDekho)",
    variants: [
      { match: "Standard", rename: "Maybach GLS 600 4MATIC", fillSpecs: { engineCc: 3982, mileageArai: 8.5, seating: 4, lengthMm: 5208, widthMm: 2157, heightMm: 1838, wheelbaseMm: 3135, bootSpaceL: 520 } },
    ],
  },
  {
    slug: "mercedes-benz-maybach-s-class",
    seating: 4,
    dims: { lengthMm: 5469, widthMm: 1921, heightMm: 1510, wheelbaseMm: 3396 },
    sourceNote: "verified Dec 2026 (CarWale, CarDekho, CarAndBike)",
    variants: [
      { match: "Standard", rename: "Maybach S 580", fillSpecs: { engineCc: 3982, powerBhp: 496, seating: 4, lengthMm: 5469, widthMm: 1921, heightMm: 1510, wheelbaseMm: 3396 } },
    ],
  },
  {
    slug: "maybach-sl-monogram-series",
    seating: 2,
    dims: { lengthMm: 4697, widthMm: 2100, heightMm: 1358, wheelbaseMm: 2700, bootSpaceL: 240, groundClearanceMm: 146 },
    sourceNote: "verified Dec 2026 (Mercedes-Benz India, CarDekho, CarWale)",
    variants: [
      { match: "Standard", rename: "SL 680 Monogram Series", fillSpecs: { engineCc: 3982, seating: 2, lengthMm: 4697, widthMm: 2100, heightMm: 1358, wheelbaseMm: 2700, bootSpaceL: 240, groundClearanceMm: 146 } },
    ],
  },
  {
    slug: "s-class",
    seating: 5,
    dims: { lengthMm: 5289, widthMm: 1954, heightMm: 1503, wheelbaseMm: 3216, bootSpaceL: 550 },
    sourceNote: "verified Dec 2026 (CarDekho, ZigWheels — S 350d Diesel / S 450 Petrol MHEV)",
    variants: [
      { match: "Standard", rename: "S 450 4MATIC", fuel: "Petrol", fillSpecs: { engineCc: 2999, powerBhp: 362, torqueNm: 500, seating: 5, lengthMm: 5289, widthMm: 1954, heightMm: 1503, wheelbaseMm: 3216, bootSpaceL: 550 } },
    ],
  },
  {
    slug: "v-class",
    seating: 6,
    dims: { lengthMm: 5370, widthMm: 1928, heightMm: 1901, wheelbaseMm: 3430 },
    sourceNote: "verified Dec 2026 (Team-BHP, CarDekho, Mercedes-Benz India)",
    variants: [
      { match: "Standard", rename: "V 300 AMG Line", fillSpecs: { engineCc: 1999, powerBhp: 228, seating: 6, lengthMm: 5370, widthMm: 1928, heightMm: 1901, wheelbaseMm: 3430 } },
    ],
  },

  // ---- 27. MINI (6) ----
  {
    slug: "cooper-convertible",
    seating: 4,
    dims: { lengthMm: 3879, widthMm: 1744, heightMm: 1431, wheelbaseMm: 2495, bootSpaceL: 215 },
    sourceNote: "verified Dec 2026 (CarWale, HT Auto; 1998cc >1200cc — GST 40%)",
    variants: [
      { match: "Standard", rename: "Cooper S Convertible", fillSpecs: { mileageArai: 16.82, seating: 4, lengthMm: 3879, widthMm: 1744, heightMm: 1431, wheelbaseMm: 2495, bootSpaceL: 215 } },
    ],
  },
  {
    slug: "cooper-s",
    seating: 4,
    dims: { lengthMm: 3876, widthMm: 1744, heightMm: 1432, wheelbaseMm: 2495, bootSpaceL: 210 },
    sourceNote: "verified Dec 2026 (CarWale; 1998cc >1200cc — GST 40%)",
    variants: [
      { match: "Base", rename: "Essential", fillSpecs: { mileageArai: 15.0, seating: 4, lengthMm: 3876, widthMm: 1744, heightMm: 1432, wheelbaseMm: 2495, bootSpaceL: 210 } },
      { match: "Top", rename: "GP Inspired Edition", fillSpecs: { mileageArai: 15.0, seating: 4, lengthMm: 3876, widthMm: 1744, heightMm: 1432, wheelbaseMm: 2495, bootSpaceL: 210 } },
    ],
  },
  {
    slug: "cooper-se-new-gen",
    seating: 4,
    dims: { lengthMm: 3858, widthMm: 1756, heightMm: 1460, wheelbaseMm: 2526, bootSpaceL: 210 },
    sourceNote: "verified Dec 2026 (CarWale, Autocar India — LAUNCHED Nov 27, 2026 in India)",
    variants: [
      { match: "Standard", rename: "Cooper SE", fillSpecs: { seating: 4, lengthMm: 3858, widthMm: 1756, heightMm: 1460, wheelbaseMm: 2526, bootSpaceL: 210 } },
    ],
  },
  {
    slug: "countryman-c",
    seating: 5,
    dims: { lengthMm: 4445, widthMm: 1843, heightMm: 1645, wheelbaseMm: 2692 },
    sourceNote: "verified Dec 2026 (CarWale)",
    variants: [
      { match: "Standard", rename: "Favoured", fillSpecs: { mileageArai: 15.92, seating: 5, lengthMm: 4445, widthMm: 1843, heightMm: 1645, wheelbaseMm: 2692 } },
    ],
  },
  {
    slug: "countryman-electric",
    seating: 5,
    dims: { lengthMm: 4445, widthMm: 1843, heightMm: 1635, wheelbaseMm: 2692, bootSpaceL: 460 },
    sourceNote: "verified Dec 2026 (CarWale)",
    variants: [
      { match: "Base", rename: "E Classic", fillSpecs: { rangeKm: 462, seating: 5, lengthMm: 4445, widthMm: 1843, heightMm: 1635, wheelbaseMm: 2692, bootSpaceL: 460 } },
      { match: "Top", rename: "SE ALL4 JCW", fillSpecs: { rangeKm: 440, seating: 5, lengthMm: 4445, widthMm: 1843, heightMm: 1635, wheelbaseMm: 2692, bootSpaceL: 460 } },
    ],
  },
  {
    slug: "john-cooper-works-countryman-all4",
    seating: 5,
    dims: { lengthMm: 4447, widthMm: 1843, heightMm: 1645, wheelbaseMm: 2692, bootSpaceL: 505, groundClearanceMm: 190 },
    sourceNote: "verified Dec 2026 (CarWale, V3Cars)",
    variants: [
      { match: "Standard", rename: "JCW Countryman ALL4", fillSpecs: { mileageArai: 15.4, seating: 5, lengthMm: 4447, widthMm: 1843, heightMm: 1645, wheelbaseMm: 2692, groundClearanceMm: 190 } },
    ],
  },

  // ---- 28. NISSAN (4) ----
  {
    slug: "gravite",
    sourceNote: "verified Dec 2026 (Nissan India, CarDekho, CarWale; sub-4m 999cc — GST 2.0 18%)",
    variants: [
      { match: "Base", rename: "Visia MT", transmission: "Manual", fillSpecs: { mileageArai: 19.3 } },
      { match: "Top", rename: "Tekna Launch Edition EZ-Shift", fillSpecs: { mileageArai: 19.6 } },
    ],
  },
  {
    slug: "magnite",
    sourceNote: "verified Dec 2026 (CarDekho, Autocar India, ZigWheels; sub-4m 999cc — GST 2.0 18%)",
    variants: [
      { match: "Base", rename: "Visia", fillSpecs: { mileageArai: 19.3 } },
      { match: "Top", rename: "Tekna+ Turbo", fillSpecs: { mileageArai: 17.4 } },
    ],
  },
  {
    slug: "tekton",
    dims: { lengthMm: 4349, widthMm: 1815, heightMm: 1659, wheelbaseMm: 2657, bootSpaceL: 518, groundClearanceMm: 212 },
    sourceNote: "verified Dec 2026 (Autocar India, CarDekho, Nissan India — launched Jul 9, 2026; >4m 4349mm so GST 2.0 40%!)",
    variants: [
      { match: "Base", rename: "Visia 1.0L MT", forceSpecs: { gstRatePct: 40 }, fillSpecs: { mileageArai: 17.8, lengthMm: 4349, widthMm: 1815, heightMm: 1659, wheelbaseMm: 2657 } },
      { match: "Top", rename: "Tekna Plus 1.3L DCT", transmission: "Automatic", forceSpecs: { gstRatePct: 40 }, fillSpecs: { mileageArai: 19.4, lengthMm: 4349, widthMm: 1815, heightMm: 1659, wheelbaseMm: 2657 } },
    ],
  },
  {
    slug: "x-trail",
    sourceNote: "verified Dec 2026 (Cars24, HT Auto, CarWale — 12V ALiS Mild Hybrid Petrol)",
    variants: [
      { match: "Standard", rename: "VC-Turbo CVT", fuel: "Petrol", fillSpecs: { mileageArai: 13.7 } },
    ],
  },

  // ---- 29. PORSCHE (8) ----
  {
    slug: "911",
    dims: { lengthMm: 4519, widthMm: 1852, heightMm: 1298, wheelbaseMm: 2450, bootSpaceL: 135, groundClearanceMm: 122 },
    sourceNote: "verified Dec 2026 (CarWale, Porsche)",
    forEachVariant: () => ({ fillSpecs: { mileageArai: 9.0, lengthMm: 4519, widthMm: 1852, heightMm: 1298, wheelbaseMm: 2450, bootSpaceL: 135, groundClearanceMm: 122 } }),
  },
  {
    slug: "cayenne",
    sourceNote: "verified Dec 2026 (CarWale, CarDekho)",
    forEachVariant: () => ({ fillSpecs: { powerBhp: 348, torqueNm: 500, mileageArai: 10.0 } }),
  },
  {
    slug: "cayenne-coupe",
    dims: { lengthMm: 4931, widthMm: 1983, heightMm: 1676, wheelbaseMm: 2895 },
    sourceNote: "verified Dec 2026 (CarWale, CarDekho)",
    forEachVariant: () => ({ fillSpecs: { powerBhp: 348, torqueNm: 500, mileageArai: 9.0, lengthMm: 4931, widthMm: 1983, heightMm: 1676, wheelbaseMm: 2895 } }),
  },
  {
    slug: "cayenne-electric",
    sourceNote: "verified Dec 2026 (CarWale, Porsche — LAUNCHED in India, NOT upcoming 2027)",
    variants: [
      { match: "Cayenne Electric", fillSpecs: { torqueNm: 835 } },
      { match: "Cayenne Turbo Electric", fillSpecs: { torqueNm: 1500 } },
    ],
  },
  {
    slug: "macan",
    dims: { widthMm: 1923 },
    sourceNote: "verified Dec 2026 (CarWale)",
    variants: [
      { match: "Standard", rename: "Macan 2.0T", fillSpecs: { widthMm: 1923, mileageArai: 11.0 } },
    ],
  },
  {
    slug: "macan-electric",
    sourceNote: "verified Dec 2026 (CarWale, CarDekho)",
    variants: [
      { match: "Macan Electric", fillSpecs: { torqueNm: 650 } },
      { match: "Macan 4S Electric", fillSpecs: { torqueNm: 820 } },
      { match: "Macan Turbo Electric", fillSpecs: { torqueNm: 820 } },
    ],
  },
  {
    slug: "panamera",
    sourceNote: "verified Dec 2026 (CarWale)",
    variants: [
      { match: "Standard", rename: "Panamera 2.9L V6", fillSpecs: { mileageArai: 10.0 } },
    ],
  },
  {
    slug: "taycan",
    sourceNote: "verified Dec 2026 (CarWale — Electric EV, NOT Petrol; GST 2.0 5%)",
    variants: [
      { match: "Taycan 4S", fuel: "Electric", forceSpecs: { gstRatePct: 5 }, fillSpecs: { batteryKwh: 79.2, powerBhp: 590 } },
      { match: "Taycan 4S Black Edition", fuel: "Electric", forceSpecs: { gstRatePct: 5 }, fillSpecs: { batteryKwh: 79.2, powerBhp: 590 } },
      { match: "Taycan Turbo", fuel: "Electric", forceSpecs: { gstRatePct: 5 }, fillSpecs: { batteryKwh: 93.4, powerBhp: 872 } },
    ],
  },

  // ---- 30. RENAULT (4) ----
  {
    slug: "duster",
    sourceNote: "verified Dec 2026 (Autocar India, CarDekho, Renault India — 2026 India gen; base Petrol, top E-Tech Strong Hybrid)",
    variants: [
      { match: "Base", rename: "Authentic 1.0T MT", fuel: "Petrol", fillSpecs: { engineCc: 999, torqueNm: 166, mileageArai: 17.0 } },
      { match: "Top", rename: "E-Tech 160 Strong Hybrid", fuel: "Hybrid", fillSpecs: { torqueNm: 208, mileageArai: 29.0 } },
    ],
  },
  {
    slug: "kiger",
    sourceNote: "verified Dec 2026 (ZigWheels, Cars24, CarDekho; sub-4m 999cc — GST 2.0 18%)",
    variants: [
      { match: "Base", rename: "Authentic 1.0 MT", transmission: "Manual", fillSpecs: { mileageArai: 19.0 } },
      { match: "Top", rename: "Emotion 1.0 MT", transmission: "Manual", fillSpecs: { mileageArai: 19.0 } },
    ],
  },
  {
    slug: "kwid",
    sourceNote: "verified Dec 2026 (CarDekho, Autocar India; option 2 = AMT; sub-4m 999cc — GST 2.0 18%)",
    forEachVariant: (v) => ({
      rename: v.name.replace(/ – option 2$/, " AMT"),
      transmission: v.name.includes("option 2") ? "Automatic" : "Manual",
      fillSpecs: { mileageArai: 21.46 },
    }),
  },
  {
    slug: "triber",
    sourceNote: "verified Dec 2026 (CarDekho, CarWale, Renault India; option 2/3 cleaned; sub-4m 999cc — GST 2.0 18%)",
    forEachVariant: (v) => ({
      rename: v.name.replace(/ – option 2$/, " AMT").replace(/ – option 3$/, " (Config C)"),
      transmission: v.name.includes("option 2") ? "Automatic" : undefined,
      fillSpecs: { mileageArai: 21.0 },
    }),
  },

  // ---- 31. ROLLS-ROYCE (4) ----
  {
    slug: "cullinan",
    sourceNote: "verified Dec 2026 (CarDekho, CarWale)",
    forEachVariant: () => ({ fillSpecs: { powerBhp: 563, torqueNm: 850, mileageArai: 6.6 } }),
  },
  {
    slug: "ghost",
    sourceNote: "verified Dec 2026 (CarWale)",
    forEachVariant: () => ({ fillSpecs: { powerBhp: 563, torqueNm: 850, mileageArai: 9.52 } }),
  },
  {
    slug: "phantom",
    sourceNote: "verified Dec 2026 (CarWale)",
    forEachVariant: () => ({ fillSpecs: { powerBhp: 563, torqueNm: 900, mileageArai: 7.1 } }),
  },
  {
    slug: "spectre",
    sourceNote: "verified Dec 2026 (CarWale, CarDekho)",
    forEachVariant: () => ({ fillSpecs: { powerBhp: 577, torqueNm: 900 } }),
  },

  // ---- 32. SKODA (5) ----
  {
    slug: "kodiaq",
    sourceNote: "verified Dec 2026 (CarDekho, Skoda India)",
    forEachVariant: () => ({ fillSpecs: { mileageArai: 14.86 } }),
  },
  {
    slug: "kushaq",
    sourceNote: "verified Dec 2026 (CarDekho, Cars24, V3Cars)",
    forEachVariant: () => ({ fillSpecs: { mileageArai: 18.72 } }),
  },
  {
    slug: "kylaq",
    sourceNote: "verified Dec 2026 (CarDekho; sub-4m 999cc — GST 2.0 18%)",
    forEachVariant: () => ({ fillSpecs: { mileageArai: 19.05 } }),
  },
  {
    slug: "octavia-rs",
    sourceNote: "verified Dec 2026 (CarDekho, HT Auto, Team-BHP)",
    variants: [
      { match: "Standard", rename: "2.0 TSI DSG", fillSpecs: { mileageArai: 21.0 } },
    ],
  },
  {
    slug: "slavia",
    sourceNote: "verified Dec 2026 (Cars24, CarDekho, Team-BHP)",
    variants: [
      { match: "Base", rename: "Classic 1.0 MT", fillSpecs: { mileageArai: 20.32 } },
      { match: "Top", rename: "Monte Carlo 1.5 DSG", transmission: "Automatic", fillSpecs: { mileageArai: 18.79 } },
    ],
  },

  // ---- 33. TATA (14; Nexon, Nexon EV, Punch already complete) ----
  {
    slug: "altroz",
    dims: { lengthMm: 3990, widthMm: 1755, heightMm: 1523, wheelbaseMm: 2501, bootSpaceL: 345, groundClearanceMm: 165 },
    sourceNote: "verified Dec 2026 (ZigWheels, CarWale, CarDekho; sub-4m 1199cc — GST 2.0 18%)",
    variants: [
      {
        match: "Base", rename: "Smart Petrol", transmission: "Manual",
        forceSpecs: { gstRatePct: 18 },
        fillSpecs: { engineCc: 1199, powerBhp: 86.8, torqueNm: 115, mileageArai: 19.01, lengthMm: 3990, widthMm: 1755, heightMm: 1523, wheelbaseMm: 2501, bootSpaceL: 345, groundClearanceMm: 165 },
      },
      {
        match: "Top", rename: "Accomplished Plus S",
        forceSpecs: { gstRatePct: 18 },
        fillSpecs: { engineCc: 1199, powerBhp: 86.8, torqueNm: 115, mileageArai: 19.33, lengthMm: 3990, widthMm: 1755, heightMm: 1523, wheelbaseMm: 2501, bootSpaceL: 345, groundClearanceMm: 165 },
      },
    ],
  },
  {
    slug: "curvv",
    dims: { lengthMm: 4308, widthMm: 1810, heightMm: 1630, wheelbaseMm: 2560, bootSpaceL: 500, groundClearanceMm: 208 },
    sourceNote: "verified Dec 2026 (Team-BHP, Autocar India, CarDekho)",
    variants: [
      { match: "Base", rename: "Smart 1.2L Revotron", fillSpecs: { engineCc: 1199, powerBhp: 118, torqueNm: 170, lengthMm: 4308, widthMm: 1810, heightMm: 1630, wheelbaseMm: 2560, bootSpaceL: 500, groundClearanceMm: 208 } },
      { match: "Top", rename: "Accomplished Plus A", fillSpecs: { engineCc: 1199, powerBhp: 125, torqueNm: 225, lengthMm: 4308, widthMm: 1810, heightMm: 1630, wheelbaseMm: 2560, bootSpaceL: 500, groundClearanceMm: 208 } },
    ],
  },
  {
    slug: "curvv-ev",
    dims: { lengthMm: 4310, widthMm: 1810, heightMm: 1637, wheelbaseMm: 2560, bootSpaceL: 500, groundClearanceMm: 186 },
    sourceNote: "verified Dec 2026 (CarDekho)",
    variants: [
      { match: "Base", rename: "Creative", fillSpecs: { batteryKwh: 55, rangeKm: 502, powerBhp: 165, torqueNm: 215, lengthMm: 4310, widthMm: 1810, heightMm: 1637, wheelbaseMm: 2560, bootSpaceL: 500, groundClearanceMm: 186 } },
      { match: "Top", rename: "Empowered Plus A 55", fillSpecs: { batteryKwh: 55, rangeKm: 502, powerBhp: 165, torqueNm: 215, lengthMm: 4310, widthMm: 1810, heightMm: 1637, wheelbaseMm: 2560, bootSpaceL: 500, groundClearanceMm: 186 } },
    ],
  },
  {
    slug: "harrier",
    seating: 5,
    dims: { lengthMm: 4605, widthMm: 1922, heightMm: 1718, wheelbaseMm: 2741, bootSpaceL: 445, groundClearanceMm: 205 },
    sourceNote: "verified Dec 2026 (CarDekho, AutoX, V3Cars)",
    forEachVariant: () => ({ fillSpecs: { engineCc: 1498, powerBhp: 168, torqueNm: 280, seating: 5, lengthMm: 4605, widthMm: 1922, heightMm: 1718, wheelbaseMm: 2741, bootSpaceL: 445, groundClearanceMm: 205 } }),
  },
  {
    slug: "harrier-ev",
    dims: { lengthMm: 4607, widthMm: 1922, heightMm: 1740, wheelbaseMm: 2741, bootSpaceL: 502, groundClearanceMm: 205 },
    sourceNote: "verified Dec 2026 (CarDekho, Team-BHP, Cars24)",
    variants: [
      { match: "Base", rename: "Adventure 65", fillSpecs: { batteryKwh: 65, rangeKm: 538, powerBhp: 235, torqueNm: 315, lengthMm: 4607, widthMm: 1922, heightMm: 1740, wheelbaseMm: 2741, bootSpaceL: 502, groundClearanceMm: 205 } },
      { match: "Top", rename: "Empowered 75 QWD", fillSpecs: { batteryKwh: 75, rangeKm: 627, powerBhp: 390, torqueNm: 504, lengthMm: 4607, widthMm: 1922, heightMm: 1740, wheelbaseMm: 2741, bootSpaceL: 502, groundClearanceMm: 205 } },
    ],
  },
  {
    slug: "punch-ev",
    dims: { lengthMm: 3880, widthMm: 1742, heightMm: 1622, wheelbaseMm: 2445, bootSpaceL: 366, groundClearanceMm: 195 },
    sourceNote: "verified Dec 2026 (CarDekho, ZigWheels)",
    variants: [
      { match: "Base", rename: "Smart 30", fillSpecs: { batteryKwh: 30, rangeKm: 265, powerBhp: 87, torqueNm: 154, lengthMm: 3880, widthMm: 1742, heightMm: 1622, wheelbaseMm: 2445, bootSpaceL: 366, groundClearanceMm: 195 } },
      { match: "Top", rename: "Empowered Plus S 40", fillSpecs: { batteryKwh: 40, rangeKm: 468, powerBhp: 127, torqueNm: 154, lengthMm: 3880, widthMm: 1742, heightMm: 1622, wheelbaseMm: 2445, bootSpaceL: 366, groundClearanceMm: 195 } },
    ],
  },
  {
    slug: "safari",
    seating: 7,
    dims: { lengthMm: 4668, widthMm: 1922, heightMm: 1795, wheelbaseMm: 2741, bootSpaceL: 420, groundClearanceMm: 205 },
    sourceNote: "verified Dec 2026 (ZigWheels, V3Cars, CarDekho)",
    forEachVariant: () => ({ fillSpecs: { engineCc: 1498, powerBhp: 167.62, torqueNm: 280, seating: 7, lengthMm: 4668, widthMm: 1922, heightMm: 1795, wheelbaseMm: 2741, bootSpaceL: 420, groundClearanceMm: 205 } }),
  },
  {
    slug: "sierra",
    dims: { lengthMm: 4340, widthMm: 1841, heightMm: 1715, wheelbaseMm: 2730, bootSpaceL: 622, groundClearanceMm: 205 },
    sourceNote: "verified Dec 2026 (Autocar India, Cars24, CarDekho)",
    forEachVariant: () => ({ fillSpecs: { engineCc: 1498, powerBhp: 160, torqueNm: 280, lengthMm: 4340, widthMm: 1841, heightMm: 1715, wheelbaseMm: 2730, bootSpaceL: 622, groundClearanceMm: 205 } }),
  },
  {
    slug: "sierra-ev",
    dims: { lengthMm: 4340, widthMm: 1841, heightMm: 1750, wheelbaseMm: 2730, bootSpaceL: 622, groundClearanceMm: 205 },
    sourceNote: "verified Dec 2026 (CarWale, CarDekho, Autocar India — LAUNCHED & on sale, NOT upcoming 2027)",
    variants: [
      { match: "Base", rename: "Sierra EV 63 kWh", fillSpecs: { batteryKwh: 63, rangeKm: 624, lengthMm: 4340, widthMm: 1841, heightMm: 1750, wheelbaseMm: 2730, bootSpaceL: 622, groundClearanceMm: 205 } },
      { match: "Top", rename: "Sierra EV 75 kWh", fillSpecs: { batteryKwh: 75, rangeKm: 665, lengthMm: 4340, widthMm: 1841, heightMm: 1750, wheelbaseMm: 2730, bootSpaceL: 622, groundClearanceMm: 205 } },
    ],
  },
  {
    slug: "tiago",
    dims: { lengthMm: 3813, widthMm: 1684, heightMm: 1535, wheelbaseMm: 2400, bootSpaceL: 242, groundClearanceMm: 170 },
    sourceNote: "verified Dec 2026 (CarDekho, ZigWheels, Autocar India; sub-4m 1.2L — GST 2.0 18%)",
    variants: [
      { match: "Base", rename: "Smart Petrol MT", transmission: "Manual", fillSpecs: { powerBhp: 85, torqueNm: 113, mileageArai: 19.0, lengthMm: 3813, widthMm: 1684, heightMm: 1535 } },
      { match: "Top", rename: "Creative Plus", fillSpecs: { powerBhp: 85, torqueNm: 113, mileageArai: 19.0, lengthMm: 3813, widthMm: 1684, heightMm: 1535 } },
    ],
  },
  {
    slug: "tiago-ev",
    dims: { lengthMm: 3825, widthMm: 1684, heightMm: 1562, wheelbaseMm: 2400, bootSpaceL: 240, groundClearanceMm: 165 },
    sourceNote: "verified Dec 2026 (CarDekho, CarWale, Autocar India)",
    variants: [
      { match: "Base", rename: "Smart (19.2 kWh)", fillSpecs: { powerBhp: 62, torqueNm: 110, lengthMm: 3825, widthMm: 1684, heightMm: 1562, wheelbaseMm: 2400, bootSpaceL: 240, groundClearanceMm: 165 } },
      { match: "Top", rename: "Creative Plus (24 kWh)", fillSpecs: { powerBhp: 75, torqueNm: 114, lengthMm: 3825, widthMm: 1684, heightMm: 1562, wheelbaseMm: 2400, bootSpaceL: 240, groundClearanceMm: 165 } },
    ],
  },
  {
    slug: "tigor-ev",
    seating: 5,
    dims: { lengthMm: 3993, widthMm: 1677, heightMm: 1532, wheelbaseMm: 2450, bootSpaceL: 316, groundClearanceMm: 172 },
    sourceNote: "verified Dec 2026 (CarDekho)",
    forEachVariant: () => ({ fillSpecs: { batteryKwh: 26, rangeKm: 315, powerBhp: 73.75, torqueNm: 170, seating: 5, lengthMm: 3993, widthMm: 1677, heightMm: 1532, wheelbaseMm: 2450, bootSpaceL: 316, groundClearanceMm: 172 } }),
  },
  {
    slug: "xpres",
    seating: 5,
    dims: { lengthMm: 3996, widthMm: 1677, heightMm: 1532, wheelbaseMm: 2450, bootSpaceL: 419, groundClearanceMm: 165 },
    sourceNote: "verified Dec 2026 (HT Auto, ZigWheels, CarDekho; sub-4m 1199cc — GST 2.0 18%)",
    variants: [
      {
        match: "Standard", rename: "Xpres Petrol MT",
        forceSpecs: { gstRatePct: 18 },
        fillSpecs: { engineCc: 1199, powerBhp: 84.82, torqueNm: 113, mileageArai: 19.2, seating: 5, lengthMm: 3996, widthMm: 1677, heightMm: 1532, wheelbaseMm: 2450, groundClearanceMm: 165 },
      },
    ],
  },
  {
    slug: "xpres-t-ev",
    dims: { lengthMm: 3993, widthMm: 1677, heightMm: 1529, wheelbaseMm: 2450, bootSpaceL: 255, groundClearanceMm: 170 },
    sourceNote: "verified Dec 2026 (Tata Motors, CarDekho)",
    variants: [
      { match: "Standard", rename: "XM", fillSpecs: { powerBhp: 41, torqueNm: 105, lengthMm: 3993, widthMm: 1677, heightMm: 1529, wheelbaseMm: 2450 } },
    ],
  },

  // ---- 34. TESLA (1) — CRITICAL: Electric EV, GST 5%, WLTP 500/681 km (NOT 238!) ----
  {
    slug: "model-y",
    seating: 5,
    dims: { widthMm: 2129, bootSpaceL: 822, groundClearanceMm: 169 },
    sourceNote: "verified Dec 2026 (Team-BHP, CarDekho, ZigWheels — Electric EV GST 5%; fixed rangeKm 238 -> 500/681 WLTP)",
    variants: [
      {
        match: "Model Y Premium RWD", fuel: "Electric",
        forceSpecs: { gstRatePct: 5, rangeKm: 500 },
        fillSpecs: { batteryKwh: 60, powerBhp: 295, torqueNm: 420, seating: 5, widthMm: 2129 },
      },
      {
        match: "Model Y L Premium AWD", fuel: "Electric",
        forceSpecs: { gstRatePct: 5, rangeKm: 681 },
        fillSpecs: { batteryKwh: 88, powerBhp: 456, torqueNm: 560, seating: 6, widthMm: 2129 },
      },
    ],
  },

  // ---- 35. TOYOTA (13) — CRITICAL: 7 fuel fixes + GST 2.0 18% on Glanza/Taisor ----
  {
    slug: "camry",
    seating: 5,
    dims: { lengthMm: 4920, widthMm: 1840, heightMm: 1455, wheelbaseMm: 2825, groundClearanceMm: 145 },
    sourceNote: "verified Dec 2026 (ZigWheels, CarWale, CarDekho — Strong Hybrid, NOT Petrol)",
    variants: [
      { match: "Standard", rename: "Elegance Hybrid", fuel: "Hybrid", fillSpecs: { engineCc: 2487, powerBhp: 227, torqueNm: 221, mileageArai: 25.49, seating: 5, lengthMm: 4920, widthMm: 1840, heightMm: 1455, wheelbaseMm: 2825, groundClearanceMm: 145 } },
    ],
  },
  {
    slug: "fortuner",
    dims: { bootSpaceL: 296, groundClearanceMm: 225 },
    sourceNote: "verified Dec 2026 (Cars24, CarDekho, Toyota Bharat)",
    variants: [
      { match: "Base", rename: "2.7L Petrol 4x2 AT", fillSpecs: { engineCc: 2694, powerBhp: 164, torqueNm: 245, mileageArai: 10.0, bootSpaceL: 296, groundClearanceMm: 225 } },
      { match: "Top", rename: "2.8L Diesel 4x4 AT", fuel: "Diesel", fillSpecs: { engineCc: 2755, powerBhp: 201, torqueNm: 500, mileageArai: 14.0, bootSpaceL: 296, groundClearanceMm: 225 } },
    ],
  },
  {
    slug: "fortuner-legender",
    seating: 7,
    dims: { lengthMm: 4795, widthMm: 1855, heightMm: 1835, wheelbaseMm: 2745, bootSpaceL: 296, groundClearanceMm: 225 },
    sourceNote: "verified Dec 2026 (CarDekho, ZigWheels — Diesel ONLY, NOT Petrol)",
    variants: [
      { match: "Base", rename: "Legender 4x2 AT", fuel: "Diesel", fillSpecs: { engineCc: 2755, powerBhp: 201, torqueNm: 500, mileageArai: 14.0, seating: 7, lengthMm: 4795, widthMm: 1855, heightMm: 1835, wheelbaseMm: 2745, bootSpaceL: 296, groundClearanceMm: 225 } },
      { match: "Top", rename: "Legender 4x4 AT", fuel: "Diesel", fillSpecs: { engineCc: 2755, powerBhp: 201, torqueNm: 500, mileageArai: 14.0, seating: 7, lengthMm: 4795, widthMm: 1855, heightMm: 1835, wheelbaseMm: 2745, bootSpaceL: 296, groundClearanceMm: 225 } },
    ],
  },
  {
    slug: "glanza",
    dims: { bootSpaceL: 318, groundClearanceMm: 170 },
    sourceNote: "verified Dec 2026 (CarDekho, ZigWheels, Autocar India; sub-4m 1197cc — GST 2.0 18%)",
    variants: [
      { match: "Base", rename: "E MT", forceSpecs: { gstRatePct: 18 }, fillSpecs: { engineCc: 1197, powerBhp: 81.8, torqueNm: 112.4, mileageArai: 23.8, bootSpaceL: 318, groundClearanceMm: 170 } },
      { match: "Top", rename: "V(O)", forceSpecs: { gstRatePct: 18 }, fillSpecs: { engineCc: 1197, powerBhp: 81.8, torqueNm: 112.4, mileageArai: 24.77, bootSpaceL: 318, groundClearanceMm: 170 } },
    ],
  },
  {
    slug: "hilux",
    sourceNote: "verified Dec 2026 (CarandBike, Autocar India, CarWale — Diesel ONLY, NOT Petrol)",
    variants: [
      { match: "Base", rename: "GX 4x2 AT", fuel: "Diesel", fillSpecs: { engineCc: 2755, powerBhp: 201, torqueNm: 500, mileageArai: 10.0 } },
      { match: "Top", rename: "VX 4x4 AT", fuel: "Diesel", fillSpecs: { engineCc: 2755, powerBhp: 201, torqueNm: 500, mileageArai: 10.0 } },
    ],
  },
  {
    slug: "innova-crysta",
    seating: 7,
    dims: { lengthMm: 4735, widthMm: 1830, heightMm: 1795, wheelbaseMm: 2750, bootSpaceL: 300, groundClearanceMm: 178 },
    sourceNote: "verified Dec 2026 (CarDekho, Team-BHP, ZigWheels — Diesel ONLY, NOT Petrol)",
    variants: [
      { match: "Base", rename: "GX", fuel: "Diesel", fillSpecs: { engineCc: 2393, powerBhp: 147.51, torqueNm: 343, mileageArai: 11.33, seating: 7, lengthMm: 4735, widthMm: 1830, heightMm: 1795, wheelbaseMm: 2750, bootSpaceL: 300, groundClearanceMm: 178 } },
      { match: "Top", rename: "ZX", fuel: "Diesel", fillSpecs: { engineCc: 2393, powerBhp: 147.51, torqueNm: 343, mileageArai: 11.33, seating: 7, lengthMm: 4735, widthMm: 1830, heightMm: 1795, wheelbaseMm: 2750, bootSpaceL: 300, groundClearanceMm: 178 } },
    ],
  },
  {
    slug: "innova-hycross",
    dims: { bootSpaceL: 300, groundClearanceMm: 185 },
    sourceNote: "verified Dec 2026 (CarDekho, Autocar India)",
    variants: [
      { match: "Base", rename: "GX Petrol", transmission: "Automatic", fillSpecs: { engineCc: 1987, powerBhp: 173, torqueNm: 206, mileageArai: 15.0, bootSpaceL: 300, groundClearanceMm: 185 } },
      { match: "Top", rename: "ZX Strong-Hybrid", fuel: "Hybrid", transmission: "Automatic", fillSpecs: { engineCc: 1987, powerBhp: 197.13, torqueNm: 188, mileageArai: 23.24, bootSpaceL: 300, groundClearanceMm: 185 } },
    ],
  },
  {
    slug: "land-cruiser-300",
    seating: 5,
    dims: { lengthMm: 4965, widthMm: 1990, heightMm: 1945, wheelbaseMm: 2850, bootSpaceL: 1131, groundClearanceMm: 235 },
    sourceNote: "verified Dec 2026 (CarDekho, ZigWheels — Diesel ONLY, NOT Petrol)",
    variants: [
      { match: "Base", rename: "ZX", fuel: "Diesel", fillSpecs: { engineCc: 3346, powerBhp: 304.41, torqueNm: 700, mileageArai: 11.0, seating: 5, lengthMm: 4965, widthMm: 1990, heightMm: 1945, wheelbaseMm: 2850, bootSpaceL: 1131, groundClearanceMm: 235 } },
      { match: "Top", rename: "GR-S", fuel: "Diesel", fillSpecs: { engineCc: 3346, powerBhp: 304.41, torqueNm: 700, mileageArai: 11.0, seating: 5, lengthMm: 4965, widthMm: 1990, heightMm: 1945, wheelbaseMm: 2850, bootSpaceL: 1131, groundClearanceMm: 235 } },
    ],
  },
  {
    slug: "rumion",
    dims: { bootSpaceL: 209, groundClearanceMm: 185 },
    sourceNote: "verified Dec 2026 (CarDekho, Toyota Bharat)",
    variants: [
      { match: "Base", rename: "E", fillSpecs: { engineCc: 1462, powerBhp: 101.64, torqueNm: 136.8, mileageArai: 20.51, bootSpaceL: 209, groundClearanceMm: 185 } },
      { match: "Top", rename: "V", fillSpecs: { engineCc: 1462, powerBhp: 101.64, torqueNm: 136.8, mileageArai: 20.11, bootSpaceL: 209, groundClearanceMm: 185 } },
    ],
  },
  {
    slug: "urban-cruiser-ebella",
    seating: 5,
    dims: { lengthMm: 4285, widthMm: 1800, heightMm: 1640, wheelbaseMm: 2700 },
    sourceNote: "verified Dec 2026 (CarDekho, CarTrade, Toyota Bharat — BEV Electric GST 5%, NOT Petrol Manual!)",
    variants: [
      { match: "Base", rename: "E3 Monotone", fuel: "Electric", transmission: "Automatic", forceSpecs: { gstRatePct: 5 }, fillSpecs: { batteryKwh: 61, rangeKm: 543, powerBhp: 171.65, torqueNm: 189, seating: 5, lengthMm: 4285, widthMm: 1800, heightMm: 1640, wheelbaseMm: 2700 } },
      { match: "Top", rename: "E3 Dual-Tone", fuel: "Electric", transmission: "Automatic", forceSpecs: { gstRatePct: 5 }, fillSpecs: { batteryKwh: 61, rangeKm: 543, powerBhp: 171.65, torqueNm: 189, seating: 5, lengthMm: 4285, widthMm: 1800, heightMm: 1640, wheelbaseMm: 2700 } },
    ],
  },
  {
    slug: "urban-cruiser-hyryder",
    seating: 5,
    dims: { lengthMm: 4365, widthMm: 1795, heightMm: 1645, wheelbaseMm: 2600, bootSpaceL: 373, groundClearanceMm: 210 },
    sourceNote: "verified Dec 2026 (CarDekho, Autocar India, ZigWheels)",
    variants: [
      { match: "Base", rename: "E Mild Hybrid", fillSpecs: { engineCc: 1462, powerBhp: 101.64, torqueNm: 136.8, mileageArai: 21.12, seating: 5, lengthMm: 4365, widthMm: 1795, heightMm: 1645, wheelbaseMm: 2600, bootSpaceL: 373, groundClearanceMm: 210 } },
      { match: "Top", rename: "V Strong Hybrid", fuel: "Hybrid", transmission: "Automatic", fillSpecs: { engineCc: 1490, powerBhp: 114, torqueNm: 122, mileageArai: 27.97, seating: 5, lengthMm: 4365, widthMm: 1795, heightMm: 1645, wheelbaseMm: 2600, bootSpaceL: 255, groundClearanceMm: 210 } },
    ],
  },
  {
    slug: "urban-cruiser-taisor",
    seating: 5,
    dims: { lengthMm: 3995, widthMm: 1765, heightMm: 1550, wheelbaseMm: 2520, bootSpaceL: 308, groundClearanceMm: 190 },
    sourceNote: "verified Dec 2026 (CarWale, CarDekho; sub-4m <=1200cc — GST 2.0 18%)",
    variants: [
      { match: "Base", rename: "E 1.2L MT", forceSpecs: { gstRatePct: 18 }, fillSpecs: { engineCc: 1197, powerBhp: 89, torqueNm: 113, mileageArai: 21.7, seating: 5, lengthMm: 3995, widthMm: 1765, heightMm: 1550, wheelbaseMm: 2520, bootSpaceL: 308, groundClearanceMm: 190 } },
      { match: "Top", rename: "V 1.0L Turbo", forceSpecs: { gstRatePct: 18 }, fillSpecs: { engineCc: 998, powerBhp: 98.69, torqueNm: 147.6, mileageArai: 19.9, seating: 5, lengthMm: 3995, widthMm: 1765, heightMm: 1550, wheelbaseMm: 2520, bootSpaceL: 308, groundClearanceMm: 190 } },
    ],
  },
  {
    slug: "vellfire",
    dims: { bootSpaceL: 148 },
    sourceNote: "verified Dec 2026 (ZigWheels, CarDekho, Autocar India — Strong Hybrid, NOT Petrol)",
    variants: [
      { match: "Base", rename: "Hi", fuel: "Hybrid", fillSpecs: { engineCc: 2487, powerBhp: 190.42, torqueNm: 240, mileageArai: 19.28, bootSpaceL: 148 } },
      { match: "Top", rename: "VIP Executive Lounge", fuel: "Hybrid", fillSpecs: { engineCc: 2487, powerBhp: 190.42, torqueNm: 240, mileageArai: 18.28, bootSpaceL: 148 } },
    ],
  },

  // ---- 36. VINFAST (4) — CRITICAL: VF7 Electric EV, GST 5% ----
  {
    slug: "limo-green",
    dims: { widthMm: 1872, heightMm: 1729, wheelbaseMm: 2840, bootSpaceL: 126 },
    sourceNote: "verified Dec 2026 (VinFast India, CarDekho, HT Auto)",
    variants: [
      { match: "Standard", rename: "Limo Green Electric", fillSpecs: { widthMm: 1872, heightMm: 1729, wheelbaseMm: 2840, bootSpaceL: 126 } },
    ],
  },
  {
    slug: "vf-mpv-7",
    dims: { widthMm: 1872, heightMm: 1734, wheelbaseMm: 2840 },
    sourceNote: "verified Dec 2026 (CarWale, CarandBike, ZigWheels)",
    variants: [
      { match: "Standard", rename: "VF MPV 7", fillSpecs: { widthMm: 1872, heightMm: 1734, wheelbaseMm: 2840 } },
    ],
  },
  {
    slug: "vf6",
    dims: { widthMm: 1834, heightMm: 1615, wheelbaseMm: 2730, bootSpaceL: 423 },
    sourceNote: "verified Dec 2026 (CarDekho, ZigWheels, Autocar India)",
    forEachVariant: (v) => {
      const earth = /Earth/i.test(v.name);
      return {
        fillSpecs: {
          rangeKm: earth ? 410 : 468,
          powerBhp: earth ? 174 : 201,
          torqueNm: earth ? 250 : 310,
          widthMm: 1834, heightMm: 1615, wheelbaseMm: 2730, bootSpaceL: 423,
        },
      };
    },
  },
  {
    slug: "vf7",
    dims: { widthMm: 1893, heightMm: 1596, wheelbaseMm: 2840, bootSpaceL: 537 },
    sourceNote: "verified Dec 2026 (Autocar India, CarDekho, Cars24 — Electric EV, NOT Petrol; GST 2.0 5%)",
    forEachVariant: (v) => {
      const earth = /Earth/i.test(v.name);
      const sky = /Sky/i.test(v.name);
      return {
        fuel: "Electric",
        forceSpecs: { gstRatePct: 5 },
        fillSpecs: {
          batteryKwh: earth ? 59.6 : 70,
          rangeKm: earth ? 438 : sky ? 510 : 532,
          powerBhp: earth ? 174 : sky ? 348 : 204,
          torqueNm: earth ? 250 : sky ? 500 : 310,
          widthMm: 1893, heightMm: 1596, wheelbaseMm: 2840, bootSpaceL: 537,
        },
      };
    },
  },

  // ---- 37. VOLKSWAGEN (5) ----
  {
    slug: "golf-gti",
    dims: { lengthMm: 4289, widthMm: 1789, heightMm: 1471, wheelbaseMm: 2627, bootSpaceL: 380, groundClearanceMm: 136 },
    sourceNote: "verified Dec 2026 (CarDekho, HT Auto, ZigWheels)",
    variants: [
      { match: "Standard", rename: "2.0 TSI DSG", fillSpecs: { mileageArai: 16.34, lengthMm: 4289, widthMm: 1789, heightMm: 1471, wheelbaseMm: 2627, bootSpaceL: 380, groundClearanceMm: 136 } },
    ],
  },
  {
    slug: "taigun",
    dims: { lengthMm: 4221, widthMm: 1760, heightMm: 1612, wheelbaseMm: 2651, bootSpaceL: 385 },
    sourceNote: "verified Dec 2026 (CarDekho, CarWale; option 2 = AT)",
    forEachVariant: (v) => {
      const gt15 = /GT Plus/i.test(v.name);
      const isAt = /option 2/i.test(v.name) || gt15;
      return {
        rename: v.name.includes("– option 2") ? v.name.replace(/ – option 2$/, " AT") : undefined,
        transmission: isAt ? "Automatic" : "Manual",
        fillSpecs: {
          engineCc: gt15 ? 1498 : 999,
          powerBhp: gt15 ? 148 : 114,
          torqueNm: gt15 ? 250 : 178,
          mileageArai: gt15 ? 18.85 : isAt ? 19.54 : 19.98,
          lengthMm: 4221, widthMm: 1760, heightMm: 1612, wheelbaseMm: 2651, bootSpaceL: 385,
        },
      };
    },
  },
  {
    slug: "tayron",
    seating: 7,
    dims: { lengthMm: 4792, widthMm: 1853, heightMm: 1665, wheelbaseMm: 2789, bootSpaceL: 345 },
    sourceNote: "verified Dec 2026 (Volkswagen India, CarDekho, HT Auto)",
    variants: [
      { match: "Tayron Life", fillSpecs: { seating: 5, mileageArai: 12.5, lengthMm: 4792, widthMm: 1853, heightMm: 1665, wheelbaseMm: 2789, bootSpaceL: 885 } },
      { match: "Tayron R-Line", fillSpecs: { seating: 7, mileageArai: 12.5, lengthMm: 4792, widthMm: 1866, heightMm: 1666, wheelbaseMm: 2789, bootSpaceL: 345 } },
    ],
  },
  {
    slug: "tiguan-r-line",
    dims: { widthMm: 1859, heightMm: 1656, wheelbaseMm: 2680, bootSpaceL: 652, groundClearanceMm: 176 },
    sourceNote: "verified Dec 2026 (CarDekho, ZigWheels, HT Auto)",
    variants: [
      { match: "Standard", rename: "2.0L TSI R-Line", fillSpecs: { mileageArai: 12.58, widthMm: 1859, heightMm: 1656, wheelbaseMm: 2680, bootSpaceL: 652, groundClearanceMm: 176 } },
    ],
  },
  {
    slug: "virtus",
    dims: { widthMm: 1752, heightMm: 1507, wheelbaseMm: 2651, bootSpaceL: 521 },
    sourceNote: "verified Dec 2026 (Volkswagen India, CarDekho, Spinny)",
    variants: [
      { match: "Base", rename: "Comfortline 1.0 MT", fillSpecs: { mileageArai: 20.19, widthMm: 1752, heightMm: 1507, wheelbaseMm: 2651, bootSpaceL: 521 } },
      { match: "Top", rename: "GT Plus Sport 1.5 DSG", transmission: "Automatic", forceSpecs: { engineCc: 1498, powerBhp: 148, torqueNm: 250 }, fillSpecs: { mileageArai: 18.6, widthMm: 1752, heightMm: 1507, wheelbaseMm: 2651, bootSpaceL: 521 } },
    ],
  },

  // ---- 38. VOLVO (6) ----
  {
    slug: "ec40",
    seating: 5,
    dims: { lengthMm: 4440, widthMm: 1873, heightMm: 1591, wheelbaseMm: 2702 },
    sourceNote: "verified Dec 2026 (CarWale, Team-BHP, CarDekho)",
    variants: [
      { match: "Standard", rename: "EC40 Ultra", fillSpecs: { batteryKwh: 78, rangeKm: 530, powerBhp: 402, torqueNm: 660, seating: 5, lengthMm: 4440, widthMm: 1873, heightMm: 1591, wheelbaseMm: 2702 } },
    ],
  },
  {
    slug: "ex30",
    seating: 5,
    dims: { lengthMm: 4233, widthMm: 1838, heightMm: 1550, wheelbaseMm: 2650 },
    sourceNote: "verified Dec 2026 (ZigWheels, Volvo Cars, Team-BHP)",
    variants: [
      { match: "Standard", rename: "RWD Ultra", fillSpecs: { batteryKwh: 69, rangeKm: 475, powerBhp: 272, torqueNm: 343, seating: 5, lengthMm: 4233, widthMm: 1838, heightMm: 1550, wheelbaseMm: 2650 } },
    ],
  },
  {
    slug: "ex40",
    seating: 5,
    dims: { lengthMm: 4440, widthMm: 1873, heightMm: 1647, wheelbaseMm: 2702 },
    sourceNote: "verified Dec 2026 (Team-BHP, CarDekho, HT Auto)",
    variants: [
      { match: "Standard", rename: "E60 Plus", fillSpecs: { batteryKwh: 69, rangeKm: 475, powerBhp: 234, torqueNm: 420, seating: 5, lengthMm: 4440, widthMm: 1873, heightMm: 1647, wheelbaseMm: 2702 } },
    ],
  },
  {
    slug: "ex90",
    seating: 6,
    dims: { lengthMm: 5037, widthMm: 1964, heightMm: 1744, wheelbaseMm: 2985, groundClearanceMm: 213 },
    sourceNote: "verified Dec 2026 (Team-BHP, CarandBike, Volvo Cars — LAUNCHED Oct 12, 2026, deliveries Jan 2027)",
    variants: [
      { match: "Standard", rename: "EX90 Ultra", fillSpecs: { batteryKwh: 106, rangeKm: 625, powerBhp: 456, torqueNm: 670, seating: 6, lengthMm: 5037, widthMm: 1964, heightMm: 1744, wheelbaseMm: 2985, groundClearanceMm: 213 } },
    ],
  },
  {
    slug: "xc60",
    seating: 5,
    dims: { lengthMm: 4708, widthMm: 1902, heightMm: 1655, wheelbaseMm: 2865 },
    sourceNote: "verified Dec 2026 (Team-BHP, Autocar India — B5 Petrol 48V MHEV)",
    variants: [
      { match: "Standard", rename: "B5 Ultra", fuel: "Petrol", fillSpecs: { engineCc: 1969, powerBhp: 250, torqueNm: 360, mileageArai: 11.2, seating: 5, lengthMm: 4708, widthMm: 1902, heightMm: 1655, wheelbaseMm: 2865 } },
    ],
  },
  {
    slug: "xc90",
    seating: 7,
    dims: { lengthMm: 4953, widthMm: 2140, heightMm: 1771, wheelbaseMm: 2984 },
    sourceNote: "verified Dec 2026 (Cars24, CarDekho, ZigWheels — B5 Petrol 48V MHEV)",
    variants: [
      { match: "Standard", rename: "B5 Ultra", fuel: "Petrol", fillSpecs: { engineCc: 1969, powerBhp: 247, torqueNm: 360, mileageArai: 12.35, seating: 7, lengthMm: 4953, widthMm: 2140, heightMm: 1771, wheelbaseMm: 2984 } },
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
  console.log(`  Skipped (concurrent edit): ${skippedConcurrent}`);
  console.log(`  Missing slugs: ${missingSlugs}`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => p.$disconnect());
