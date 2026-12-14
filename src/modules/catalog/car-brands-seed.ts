import fs from "node:fs";
import path from "node:path";
import { addBrandType } from "./brand-types";
import type { PrismaClient } from "@prisma/client";

const brandBadge = (name: string, bg: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><rect width="96" height="96" rx="20" fill="${bg}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="Arial,sans-serif" font-weight="800" font-size="24">${name.slice(0, 3).toUpperCase()}</text></svg>`,
  )}`;

/** All passenger-car brands we ship logos for under `public/brand-logos/cars/`. */
const ALL_CAR_BRANDS: Array<{ name: string; slug: string; country: string; color: string }> = [
  { name: "Maruti Suzuki", slug: "maruti-suzuki", country: "India / Japan", color: "#0369A1" },
  { name: "Tata", slug: "tata", country: "India", color: "#1D4ED8" },
  { name: "Mahindra", slug: "mahindra", country: "India", color: "#DC2626" },
  { name: "Hyundai", slug: "hyundai", country: "South Korea", color: "#0369A1" },
  { name: "Kia", slug: "kia", country: "South Korea", color: "#111827" },
  { name: "Toyota", slug: "toyota", country: "Japan", color: "#DC2626" },
  { name: "Honda", slug: "honda", country: "Japan", color: "#DC2626" },
  { name: "JSW Motor", slug: "jsw-motor", country: "India", color: "#111827" },
  { name: "BMW", slug: "bmw", country: "Germany", color: "#1D4ED8" },
  { name: "MG", slug: "mg", country: "UK / China", color: "#DC2626" },
  { name: "Skoda", slug: "skoda", country: "Czechia", color: "#15803D" },
  { name: "Renault", slug: "renault", country: "France", color: "#FBBF24" },
  { name: "Volkswagen", slug: "volkswagen", country: "Germany", color: "#1E3A8A" },
  { name: "Mercedes-Benz", slug: "mercedes-benz", country: "Germany", color: "#111827" },
  { name: "Land Rover", slug: "land-rover", country: "UK", color: "#166534" },
  { name: "Nissan", slug: "nissan", country: "Japan", color: "#C2410C" },
  { name: "Audi", slug: "audi", country: "Germany", color: "#111827" },
  { name: "Citroen", slug: "citroen", country: "France", color: "#DC2626" },
  { name: "VinFast", slug: "vinfast", country: "Vietnam", color: "#1D4ED8" },
  { name: "Jeep", slug: "jeep", country: "USA", color: "#166534" },
  { name: "BYD", slug: "byd", country: "China", color: "#111827" },
  { name: "Porsche", slug: "porsche", country: "Germany", color: "#B45309" },
  { name: "Lexus", slug: "lexus", country: "Japan", color: "#111827" },
  { name: "MINI", slug: "mini", country: "UK / Germany", color: "#111827" },
  { name: "Volvo", slug: "volvo", country: "Sweden", color: "#1E3A8A" },
  { name: "Lamborghini", slug: "lamborghini", country: "Italy", color: "#B45309" },
  { name: "Jaguar", slug: "jaguar", country: "UK", color: "#111827" },
  { name: "Rolls-Royce", slug: "rolls-royce", country: "UK", color: "#111827" },
  { name: "Force Motors", slug: "force-motors", country: "India", color: "#1D4ED8" },
  { name: "Tesla", slug: "tesla", country: "USA", color: "#DC2626" },
  { name: "Ferrari", slug: "ferrari", country: "Italy", color: "#DC2626" },
  { name: "Maserati", slug: "maserati", country: "Italy", color: "#111827" },
  { name: "Denza", slug: "denza", country: "China", color: "#1E3A8A" },
  { name: "Aston Martin", slug: "aston-martin", country: "UK", color: "#166534" },
  { name: "McLaren", slug: "mclaren", country: "UK", color: "#EA580C" },
  { name: "Isuzu", slug: "isuzu", country: "Japan", color: "#DC2626" },
  { name: "Bentley", slug: "bentley", country: "UK", color: "#111827" },
  { name: "Lotus", slug: "lotus", country: "UK", color: "#FBBF24" },
  { name: "Genesis", slug: "genesis", country: "South Korea", color: "#111827" },
  { name: "Fisker", slug: "fisker", country: "USA", color: "#EA580C" },
  { name: "Leapmotor", slug: "leapmotor", country: "China", color: "#111827" },
];

const CAR_LOGOS_DIR = path.join(process.cwd(), "public", "brand-logos", "cars");

/**
 * Resolves a local logo file in `public/brand-logos/cars/` by slug or normalized name.
 */
export function resolveLocalCarBrandLogo(slug: string, name?: string, withVersion = false): string | null {
  let files: string[];
  try {
    files = fs.readdirSync(CAR_LOGOS_DIR);
  } catch {
    return null;
  }

  const extPriority = [".png", ".webp", ".svg", ".jpg", ".jpeg"];
  const byStem = new Map<string, string>();
  for (const f of files) {
    const ext = path.extname(f).toLowerCase();
    if (!extPriority.includes(ext)) continue;
    const stem = path.basename(f, ext).toLowerCase();
    const prev = byStem.get(stem);
    if (!prev || extPriority.indexOf(ext) < extPriority.indexOf(path.extname(prev).toLowerCase())) {
      byStem.set(stem, f);
    }
  }

  const candidates = [slug.toLowerCase()];
  if (name) {
    const norm = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    if (norm) candidates.push(norm);
  }

  for (const key of candidates) {
    const hit = byStem.get(key);
    if (hit) {
      if (!withVersion) return `/brand-logos/cars/${hit}`;
      try {
        const mtime = Math.floor(fs.statSync(path.join(CAR_LOGOS_DIR, hit)).mtimeMs / 1000);
        return `/brand-logos/cars/${hit}?v=${mtime}`;
      } catch {
        return `/brand-logos/cars/${hit}`;
      }
    }
  }
  return null;
}

let carBrandSeedPromise: Promise<void> | null = null;

export async function ensureCarBrandsSeeded(prisma: PrismaClient): Promise<void> {
  if (carBrandSeedPromise) return carBrandSeedPromise;
  carBrandSeedPromise = runCarBrandsSeed(prisma).catch((err) => {
    carBrandSeedPromise = null;
    throw err;
  });
  return carBrandSeedPromise;
}

async function runCarBrandsSeed(prisma: PrismaClient): Promise<void> {
  const existing = await prisma.brand.findMany({
    where: { types: { has: "CAR" } },
    select: { slug: true, isActive: true, logo: true },
  });
  const bySlug = new Map(existing.map((b) => [b.slug, b]));

  for (const b of ALL_CAR_BRANDS) {
    const localLogo = resolveLocalCarBrandLogo(b.slug, b.name);
    const found = bySlug.get(b.slug);
    if (found) {
      const updates: { isActive?: boolean; logo?: string } = {};
      if (!found.isActive) updates.isActive = true;
      if (localLogo && found.logo !== localLogo) updates.logo = localLogo;
      if (Object.keys(updates).length > 0) {
        await prisma.brand.update({
          where: { slug: b.slug },
          data: updates,
        });
      }
      continue;
    }

    await prisma.brand.upsert({
      where: { slug: b.slug },
      update: { isActive: true, ...(localLogo ? { logo: localLogo } : {}) },
      create: {
        name: b.name,
        slug: b.slug,
        types: ["CAR"],
        country: b.country,
        about: `${b.name} passenger cars and SUVs in India.`,
        logo: localLogo ?? brandBadge(b.name, b.color),
        isActive: true,
      },
    });
    // The slug may already belong to a brand of another type (e.g. a truck maker): add CAR to it.
    await addBrandType(prisma, b.slug, "CAR");
  }
}
