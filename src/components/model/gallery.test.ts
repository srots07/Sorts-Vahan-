import { describe, expect, it } from "vitest";
import { availableCategories, colourHasPhotos, galleryPool, photosFor, wrap, type GalleryColour, type GalleryMedia } from "./gallery";

const m = (id: string, kind: string, colourId: string | null = null): GalleryMedia => ({ id, kind, url: `https://img/${id}.jpg`, alt: id, colourId });
const colour = (id: string, imageUrl: string | null = null): GalleryColour => ({ id, name: id, hex: "#000", hex2: null, priceDelta: 0, imageUrl });

const media = [m("front", "EXTERIOR"), m("dash", "DASHBOARD"), m("cabin", "INTERIOR"), m("spy", "SPY"), m("vid", "VIDEO"), m("frame", "SPIN_360"), m("red-front", "EXTERIOR", "red"), m("red-side", "EXTERIOR", "red")];
const colours = [colour("red"), colour("blue", "https://img/blue.jpg"), colour("grey")];

describe("model gallery", () => {
  it("shows general photos only (no video, spy, 360 frames, colour photos) by default", () => {
    expect(galleryPool(media, colours, null).map((p) => p.id)).toEqual(["front", "dash", "cabin"]);
  });

  it("swaps to the colour's own photos when a swatch is picked", () => {
    expect(galleryPool(media, colours, "red").map((p) => p.id)).toEqual(["red-front", "red-side"]);
  });

  it("falls back to the colour's single image, then to general photos", () => {
    expect(galleryPool(media, colours, "blue")).toEqual([expect.objectContaining({ url: "https://img/blue.jpg", kind: "EXTERIOR" })]);
    expect(galleryPool(media, colours, "grey").map((p) => p.id)).toEqual(["front", "dash", "cabin"]);
  });

  it("uses colour photos when a model has no general photos", () => {
    expect(galleryPool([m("a", "EXTERIOR", "red")], colours, null).map((p) => p.id)).toEqual(["a"]);
  });

  it("only offers categories that have photos, and filters by them", () => {
    const pool = galleryPool(media, colours, null);
    expect(availableCategories(pool).map((c) => c.id)).toEqual(["overview", "exterior", "interior", "dashboard"]);
    expect(photosFor(pool, "dashboard").map((p) => p.id)).toEqual(["dash"]);
    expect(photosFor(pool, "overview")).toHaveLength(3);
  });

  it("knows which swatches have photos", () => {
    expect(colours.map((c) => colourHasPhotos(media, c))).toEqual([true, true, false]);
  });

  it("wraps indexes in both directions", () => {
    expect([wrap(-1, 3), wrap(3, 3), wrap(4, 3), wrap(0, 0)]).toEqual([2, 0, 1, 0]);
  });
});
