/**
 * Vehicle search over the cached catalogue. Every word of the query must match something about the model
 * (brand, name, body type, fuel or vehicle type), with room for small typos ("hundai creta").
 */
import { editDistance } from "./search-fuzzy";
import type { CatalogModel } from "./catalog";

type Searchable = Pick<CatalogModel, "name" | "type" | "bodyType" | "fuels" | "brand"> & { status?: CatalogModel["status"] };

const TYPE_WORDS: Record<string, CatalogModel["type"]> = {
  car: "CAR", cars: "CAR",
  bike: "BIKE", bikes: "BIKE", motorcycle: "BIKE", motorcycles: "BIKE",
  truck: "TRUCK", trucks: "TRUCK",
  auto: "AUTO", autos: "AUTO",
  bus: "BUS", buses: "BUS",
};
const FILLER = new Set(["a", "the", "in", "for", "of", "and", "with"]);
/** Old names people still type, mapped to the name in the catalogue. */
const RENAMED: [RegExp, string][] = [[/\bxuv[\s-]*700\b/gi, "xuv 7xo"]];

const words = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

/** How well one query word matches one word of the model (0 = not at all). */
function wordScore(q: string, t: string): number {
  if (q === t) return 100;
  if (t.startsWith(q)) return 80;
  // Numbers and short words must be typed correctly: "350" is not "450".
  // Typos rarely change the first letter; without this "scooter" would match "cooper".
  if (q.length < 4 || /\d/.test(q) || q[0] !== t[0]) return 0;
  const distance = editDistance(q, t);
  return distance <= (q.length >= 7 ? 2 : 1) ? 60 - distance * 10 : 0;
}

/** 0 = no match, higher = better. */
export function scoreVehicle(query: string, m: Searchable): number {
  const all = words(RENAMED.reduce((q, [from, to]) => q.replace(from, to), query));
  const meaningful = all.filter((w) => !FILLER.has(w));
  const terms = meaningful.length ? meaningful : all;
  if (!terms.length) return 0;

  const name = words(`${m.brand.name} ${m.name}`);
  const extra = words(`${m.bodyType} ${m.fuels.join(" ")}`);
  const compactName = name.join("");

  let total = 0;
  for (const term of terms) {
    const fromName = Math.max(0, ...name.map((t) => wordScore(term, t)));
    const fromExtra = Math.max(0, ...extra.map((t) => wordScore(term, t))) * 0.7;
    const fromType = TYPE_WORDS[term] === m.type ? 60 : 0;
    // "xuv700" finds "XUV 700".
    const joined = term.length >= 4 && compactName.includes(term) ? 70 : 0;
    const best = Math.max(fromName, fromExtra, fromType, joined);
    if (best === 0) return 0;
    total += best;
  }
  const exact = all.join("") === compactName || all.join("") === words(m.name).join("") ? 50 : 0;
  return total / terms.length + exact;
}

/** Matching models, best first. Ties keep the incoming order (the catalogue is sorted by popularity). */
export function searchVehicles<T extends Searchable>(query: string, models: T[]): { model: T; score: number }[] {
  return models
    .map((model) => ({ model, score: scoreVehicle(query, model) }))
    .filter((r) => r.score > 0)
    // Models that are no longer sold rank below live ones with a comparable match.
    .sort((a, b) => b.score - penalty(b.model) - (a.score - penalty(a.model)));
}

function penalty(m: Searchable): number {
  return m.status === "DISCONTINUED" || m.status === "ARCHIVED" ? 40 : 0;
}
