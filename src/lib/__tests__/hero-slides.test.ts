import { describe, expect, it } from "vitest";
import { HeroSlideInput, liveSlides } from "../hero-slides";

const row = (id: string, o: Partial<{ order: number; active: boolean; startsAt: string | null; endsAt: string | null }> = {}) => ({
  id,
  imageDesktop: `/hero/${id}.jpg`,
  imageMobile: null,
  videoUrl: null,
  alt: id,
  headline: null,
  subheadline: null,
  ctaLabel: null,
  link: null,
  order: 0,
  active: true,
  startsAt: null,
  endsAt: null,
  ...o,
});

describe("hero slides", () => {
  const now = new Date("2026-11-28T12:00:00Z");

  it("keeps active slides inside their date window, in order", () => {
    const rows = [
      row("b", { order: 2 }),
      row("a", { order: 1, startsAt: "2026-11-01T00:00:00Z", endsAt: "2026-12-01T00:00:00Z" }),
      row("off", { active: false }),
      row("future", { startsAt: "2026-12-01T00:00:00Z" }),
      row("ended", { endsAt: "2026-11-28T12:00:00Z" }),
    ];
    expect(liveSlides(rows, now).map((s) => s.id)).toEqual(["a", "b"]);
  });

  it("validates admin input", () => {
    const ok = HeroSlideInput.safeParse({ imageDesktop: "/brand/hero-banner.jpg", alt: "Banner", ctaLabel: "See offers", link: "/offers", imageMobile: "" });
    expect(ok.success && ok.data.imageMobile).toBe(null);

    const bad = (v: object) => HeroSlideInput.safeParse({ imageDesktop: "/x.jpg", alt: "Banner", ...v }).success;
    expect(bad({ imageDesktop: "http://insecure/x.jpg" })).toBe(false);
    expect(bad({ link: "javascript:alert(1)" })).toBe(false);
    expect(bad({ ctaLabel: "Go" })).toBe(false); // CTA without link
    expect(bad({ startsAt: "2026-12-02T00:00:00Z", endsAt: "2026-12-01T00:00:00Z" })).toBe(false);
    expect(bad({ alt: "" })).toBe(false);
  });
});
