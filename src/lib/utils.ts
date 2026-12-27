import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Formats an integer amount in INR with Lakh / Crore shorthand or full Indian comma grouping.
 */
export function formatINR(amount: number, compact = true): string {
  if (!Number.isFinite(amount)) return "₹0";
  if (compact) {
    if (amount >= 10000000) {
      return `₹${(amount / 10000000).toFixed(2)} Cr`;
    }
    if (amount >= 100000) {
      return `₹${(amount / 100000).toFixed(2)} Lakh`;
    }
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatINRRange(min: number, max: number): string {
  if (min === max) return formatINR(min, true);
  if (min >= 100000 && max >= 100000 && max < 10000000) {
    return `₹${(min / 100000).toFixed(2)} - ${(max / 100000).toFixed(2)} Lakh`;
  }
  return `${formatINR(min, true)} - ${formatINR(max, true)}`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function getBrandUrl(type: "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS", brandSlug: string): string {
  if (type === "CAR") return `/${brandSlug}-cars`;
  if (type === "TRUCK") return brandSlug.endsWith("-trucks") ? `/${brandSlug}` : `/${brandSlug}-trucks`;
  if (type === "AUTO") return brandSlug.endsWith("-autos") ? `/${brandSlug}` : `/${brandSlug}-autos`;
  if (type === "BUS") return brandSlug.endsWith("-buses") ? `/${brandSlug}` : `/${brandSlug}-buses`;
  return brandSlug.endsWith("-bikes") ? `/${brandSlug}` : `/${brandSlug}-bikes`;
}

export function getModelUrl(type: "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS", brandSlug: string, modelSlug: string): string {
  return `${getBrandUrl(type, brandSlug)}/${modelSlug}`;
}


/** "₹14.19 – 26.73 Lakh", "₹1.05 – 1.32 Cr", "₹74,000 – ₹89,500". */
export function formatPriceRange(min: number, max: number): string {
  if (!min && !max) return "Price TBA";
  if (!max || min === max) return formatINR(min || max, true);
  const lakh = (n: number) => (n / 100000).toFixed(2);
  const cr = (n: number) => (n / 10000000).toFixed(2);
  if (min >= 100000 && max < 10000000) return `₹${lakh(min)} – ${lakh(max)} Lakh`;
  if (min >= 10000000) return `₹${cr(min)} – ${cr(max)} Cr`;
  return `${formatINR(min, true)} – ${formatINR(max, true)}`;
}

export function formatCount(n: number): string {
  if (n >= 10000000) return `${(n / 10000000).toFixed(1)}Cr`;
  if (n >= 100000) return `${(n / 100000).toFixed(1)}L`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return String(n);
}

/**
 * JSON for a <script type="application/ld+json"> tag. JSON.stringify leaves "<" alone, so text like
 * "</script><script>…" in an article title or FAQ would end the tag and run as code; escape it.
 */
export function jsonLdString(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
}

/** Brand + model for titles and headings, without repeating a shared word ("Piaggio Ape" + "Ape Xtra" → "Piaggio Ape Xtra"). */
export function vehicleName(brand: string, model: string): string {
  const last = brand.split(" ").at(-1)!.toLowerCase();
  const [first, ...rest] = model.split(" ");
  return rest.length > 0 && first.toLowerCase() === last ? `${brand} ${rest.join(" ")}` : `${brand} ${model}`;
}
