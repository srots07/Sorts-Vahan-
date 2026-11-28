/**
 * Pure gallery logic for the model-page hero (no React), unit-tested in gallery.test.ts.
 *
 * - General photos have no colourId. Picking a colour swatch swaps the pool to that colour's photos
 *   (Media.colourId), falling back to the colour's single Colour.imageUrl, then to the general photos.
 * - Category pills only show when the current pool has photos for them.
 */
export type GalleryMedia = { id: string; kind: string; url: string; alt: string; colourId?: string | null };
export type GalleryColour = { id: string; name: string; hex: string; hex2: string | null; priceDelta: number; imageUrl: string | null };
export type CategoryId = "overview" | "exterior" | "interior" | "dashboard" | "seats" | "boot";

export const CATEGORIES: ReadonlyArray<{ id: CategoryId; label: string; kinds: readonly string[] }> = [
  { id: "overview", label: "Overview", kinds: [] },
  { id: "exterior", label: "Exterior", kinds: ["EXTERIOR", "WHEELS", "OVERVIEW"] },
  { id: "interior", label: "Interior", kinds: ["INTERIOR", "INFOTAINMENT"] },
  { id: "dashboard", label: "Dashboard", kinds: ["DASHBOARD"] },
  { id: "seats", label: "Seats", kinds: ["SEATS"] },
  { id: "boot", label: "Boot", kinds: ["BOOT"] },
];

/** Kinds that are never gallery photos (video, spy shots, 360° frames have their own UI). */
const NON_PHOTO = new Set(["VIDEO", "SPY", "SPIN_360"]);

export function galleryPool(media: GalleryMedia[], colours: GalleryColour[], colourId: string | null): GalleryMedia[] {
  const photos = media.filter((m) => !NON_PHOTO.has(m.kind));
  const general = photos.filter((m) => !m.colourId);
  if (!colourId) return general.length ? general : photos;

  const own = photos.filter((m) => m.colourId === colourId);
  if (own.length) return own;
  const colour = colours.find((c) => c.id === colourId);
  if (colour?.imageUrl) return [{ id: `colour-${colour.id}`, kind: "EXTERIOR", url: colour.imageUrl, alt: colour.name, colourId }];
  return general.length ? general : photos;
}

/** True when picking this colour actually changes the photos (so the swatch can say "photos"). */
export function colourHasPhotos(media: GalleryMedia[], colour: GalleryColour): boolean {
  return !!colour.imageUrl || media.some((m) => m.colourId === colour.id && !NON_PHOTO.has(m.kind));
}

export function availableCategories(pool: GalleryMedia[]) {
  return CATEGORIES.filter((c) => c.id === "overview" || pool.some((p) => c.kinds.includes(p.kind)));
}

export function photosFor(pool: GalleryMedia[], category: CategoryId): GalleryMedia[] {
  if (category === "overview") return pool;
  const kinds = CATEGORIES.find((c) => c.id === category)!.kinds;
  return pool.filter((p) => kinds.includes(p.kind));
}

/** Wraps an index into [0, length). */
export function wrap(index: number, length: number): number {
  return length ? ((index % length) + length) % length : 0;
}
