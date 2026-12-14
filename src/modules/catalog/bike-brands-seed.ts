import fs from "node:fs";
import path from "node:path";
import { addBrandType } from "./brand-types";
import type { PrismaClient } from "@prisma/client";

const brandBadge = (name: string, bg: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><rect width="96" height="96" rx="20" fill="${bg}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="Arial,sans-serif" font-weight="800" font-size="24">${name.slice(0, 3).toUpperCase()}</text></svg>`,
  )}`;

const ALL_BIKE_BRANDS: Array<{ name: string; slug: string; country: string; color: string; logo?: string }> = [
  { name: "Royal Enfield", slug: "royal-enfield", country: "India", color: "#1F2937" },
  { name: "TVS", slug: "tvs", country: "India", color: "#1D4ED8" },
  { name: "Honda", slug: "honda-bikes", country: "Japan / India", color: "#DC2626" },
  { name: "Bajaj", slug: "bajaj", country: "India", color: "#1E40AF" },
  { name: "Hero", slug: "hero", country: "India", color: "#B91C1C" },
  { name: "Yamaha", slug: "yamaha", country: "Japan / India", color: "#1D4ED8" },
  { name: "KTM", slug: "ktm", country: "Austria / India", color: "#EA580C" },
  { name: "Triumph", slug: "triumph", country: "UK / India", color: "#111827" },
  { name: "Suzuki", slug: "suzuki-bikes", country: "Japan / India", color: "#0369A1" },
  { name: "Kawasaki", slug: "kawasaki", country: "Japan", color: "#15803D" },
  { name: "Ampere", slug: "ampere", country: "India", color: "#0F766E" },
  { name: "Aprilia", slug: "aprilia", country: "Italy", color: "#B91C1C" },
  { name: "Ather", slug: "ather", country: "India", color: "#0F172A" },
  { name: "BGauss", slug: "bgauss", country: "India", color: "#0284C7" },
  { name: "BMW", slug: "bmw-motorrad", country: "Germany", color: "#1D4ED8" },
  { name: "Bounce", slug: "bounce", country: "India", color: "#DC2626" },
  { name: "Brixton Motorcycles", slug: "brixton", country: "Austria", color: "#374151" },
  { name: "BSA", slug: "bsa", country: "UK / India", color: "#7F1D1D" },
  { name: "CFMoto", slug: "cfmoto", country: "China", color: "#0369A1" },
  { name: "Ducati", slug: "ducati", country: "Italy", color: "#DC2626" },
  { name: "Lectrix", slug: "lectrix", country: "India", color: "#0D9488" },
  { name: "Matter", slug: "matter", country: "India", color: "#2563EB" },
  { name: "Moto Guzzi", slug: "moto-guzzi", country: "Italy", color: "#991B1B" },
  { name: "Moto Morini", slug: "moto-morini", country: "Italy", color: "#B91C1C" },
  { name: "Norton", slug: "norton", country: "UK / India", color: "#111827" },
  { name: "Numeros", slug: "numeros", country: "India", color: "#0F766E" },
  { name: "Oben", slug: "oben", country: "India", color: "#4338CA" },
  { name: "Odysse", slug: "odysse", country: "India", color: "#1E3A8A" },
  { name: "Okinawa", slug: "okinawa", country: "India", color: "#047857" },
  { name: "OLA", slug: "ola-electric", country: "India", color: "#0F172A" },
  { name: "OPG Mobility", slug: "opg-mobility", country: "India", color: "#1D4ED8" },
  { name: "PURE EV", slug: "pure-ev", country: "India", color: "#059669" },
  { name: "QJ Motor", slug: "qj-motor", country: "China", color: "#B91C1C" },
  { name: "Quantum Energy", slug: "quantum-energy", country: "India", color: "#0F766E" },
  { name: "Raptee HV", slug: "raptee-hv", country: "India", color: "#4F46E5" },
  { name: "Revolt", slug: "revolt", country: "India", color: "#111827" },
  { name: "River", slug: "river", country: "India", color: "#0284C7" },
  { name: "Simple", slug: "simple-energy", country: "India", color: "#047857" },
  { name: "Ultraviolette", slug: "ultraviolette", country: "India", color: "#1E293B" },
  { name: "Vespa", slug: "vespa", country: "Italy / India", color: "#0EA5E9" },
  { name: "VIDA", slug: "vida-hero", country: "India", color: "#EA580C" },
  { name: "Harley-Davidson", slug: "harley-davidson", country: "USA / India", color: "#EA580C" },
  { name: "Hop Electric", slug: "hop-electric", country: "India", color: "#16A34A" },
  { name: "Husqvarna", slug: "husqvarna", country: "Sweden / India", color: "#1E3A8A" },
  { name: "Indian", slug: "indian-motorcycle", country: "USA", color: "#991B1B" },
  { name: "iVOOMi", slug: "ivoomi", country: "India", color: "#0284C7" },
  { name: "Jawa", slug: "jawa", country: "India", color: "#7F1D1D" },
  { name: "Joy e-bike", slug: "joy-ebike", country: "India", color: "#15803D" },
  { name: "Keeway", slug: "keeway", country: "Hungary / China", color: "#374151" },
  { name: "Kinetic", slug: "kinetic", country: "India", color: "#1E40AF" },
  { name: "Kinetic Green", slug: "kinetic-green", country: "India", color: "#15803D" },
  { name: "Lambretta", slug: "lambretta", country: "Italy", color: "#0369A1" },
  { name: "Avore", slug: "avore", country: "India", color: "#0F766E" },
  { name: "E3 Electric", slug: "e3-electric", country: "India", color: "#059669" },
  { name: "Evolet", slug: "evolet", country: "India", color: "#0D9488" },
  { name: "Ferrato", slug: "ferrato", country: "India", color: "#B91C1C" },
  { name: "Gemopai", slug: "gemopai", country: "India", color: "#1D4ED8" },
  { name: "Yezdi", slug: "yezdi", country: "India", color: "#374151" },
  { name: "Yo", slug: "yo-bykes", country: "India", color: "#0284C7" },
  { name: "Zontes", slug: "zontes", country: "China", color: "#1E293B" },
  { name: "VLF", slug: "vlf", country: "Italy", color: "#111827" },
  { name: "VinFast", slug: "vinfast-bikes", country: "Vietnam", color: "#1D4ED8" },
];

const BIKE_LOGOS_DIR = path.join(process.cwd(), "public", "brand-logos", "bikes");

/**
 * Resolves a local logo file in `public/brand-logos/bikes/` by slug, normalized name,
 * or stripped slug suffix (e.g. `honda-bikes` -> `honda.png`).
 */
export function resolveLocalBikeBrandLogo(slug: string, name?: string, withVersion = false): string | null {
  let files: string[];
  try {
    files = fs.readdirSync(BIKE_LOGOS_DIR);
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
    const norm = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (norm) candidates.push(norm);
  }
  const stripped = slug
    .toLowerCase()
    .replace(/-(bikes|motorrad|motorcycle|electric|energy|hero|bykes)$/, "");
  if (stripped && stripped !== slug.toLowerCase()) candidates.push(stripped);

  for (const key of candidates) {
    const hit = byStem.get(key);
    if (hit) {
      if (!withVersion) return `/brand-logos/bikes/${hit}`;
      try {
        const mtime = Math.floor(fs.statSync(path.join(BIKE_LOGOS_DIR, hit)).mtimeMs / 1000);
        return `/brand-logos/bikes/${hit}?v=${mtime}`;
      } catch {
        return `/brand-logos/bikes/${hit}`;
      }
    }
  }
  return null;
}

let bikeBrandSeedPromise: Promise<void> | null = null;

export async function ensureBikeBrandsSeeded(prisma: PrismaClient): Promise<void> {
  if (bikeBrandSeedPromise) return bikeBrandSeedPromise;
  bikeBrandSeedPromise = runBikeBrandsSeed(prisma).catch((err) => {
    bikeBrandSeedPromise = null;
    throw err;
  });
  return bikeBrandSeedPromise;
}

async function runBikeBrandsSeed(prisma: PrismaClient): Promise<void> {
  const existing = await prisma.brand.findMany({
    where: { types: { has: "BIKE" } },
    select: { slug: true, isActive: true, logo: true },
  });
  const bySlug = new Map(existing.map((b) => [b.slug, b]));

  for (const b of ALL_BIKE_BRANDS) {
    const localLogo = resolveLocalBikeBrandLogo(b.slug, b.name) ?? b.logo;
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
        types: ["BIKE"],
        country: b.country,
        about: `${b.name} two-wheelers, motorcycles, and scooters in India.`,
        logo: localLogo ?? brandBadge(b.name, b.color),
        isActive: true,
      },
    });
    // The slug may already belong to a brand of another type (e.g. a truck maker): add BIKE to it.
    await addBrandType(prisma, b.slug, "BIKE");
  }
}

