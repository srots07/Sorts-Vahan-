import { unstable_cache } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

/** Home hero slides (HeroSlide table), managed at /admin/settings. */
export const HERO_SLIDES_TAG = "hero-slides";

export type HeroSlideView = {
  id: string;
  imageDesktop: string;
  imageMobile: string | null;
  videoUrl: string | null;
  alt: string;
  headline: string | null;
  subheadline: string | null;
  ctaLabel: string | null;
  link: string | null;
};

/** Shown when no slide is live, so the hero never renders empty. */
export const DEFAULT_HERO_SLIDE: HeroSlideView = {
  id: "default",
  imageDesktop: "/brand/hero-banner.jpg",
  imageMobile: null,
  videoUrl: null,
  alt: "Sorts Vahan — cars & bikes",
  headline: null,
  subheadline: null,
  ctaLabel: null,
  link: null,
};

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => v || null);

/** Site-relative path ("/brand/x.jpg") or an https URL. */
const mediaUrl = z
  .string()
  .trim()
  .min(1, "required")
  .refine((v) => v.startsWith("/") || /^https:\/\//.test(v), "must start with / or https://");

const optionalMediaUrl = z
  .string()
  .trim()
  .nullish()
  .transform((v) => v || null)
  .refine((v) => v === null || v.startsWith("/") || /^https:\/\//.test(v), "must start with / or https://");

const optionalDate = z
  .string()
  .nullish()
  .transform((v, ctx) => {
    if (!v) return null;
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) {
      ctx.addIssue({ code: "custom", message: "invalid date" });
      return z.NEVER;
    }
    return d;
  });

export const HeroSlideInput = z
  .object({
    imageDesktop: mediaUrl,
    imageMobile: optionalMediaUrl,
    videoUrl: optionalMediaUrl,
    alt: z.string().trim().min(3, "alt text is required").max(160),
    headline: optionalText(90),
    subheadline: optionalText(160),
    ctaLabel: optionalText(30),
    link: optionalText(300).refine((v) => v === null || v.startsWith("/") || /^https:\/\//.test(v), "must start with / or https://"),
    order: z.coerce.number().int().min(0).max(999).default(0),
    active: z.boolean().default(true),
    startsAt: optionalDate,
    endsAt: optionalDate,
  })
  .refine((s) => !s.startsAt || !s.endsAt || s.endsAt > s.startsAt, { path: ["endsAt"], message: "must be after the start date" })
  .refine((s) => !s.ctaLabel || !!s.link, { path: ["link"], message: "a CTA needs a link" });
export type HeroSlideInput = z.infer<typeof HeroSlideInput>;

type SlideRow = HeroSlideView & { order: number; active: boolean; startsAt: Date | string | null; endsAt: Date | string | null };

/** Active slides whose date window contains `now`, in display order. */
export function liveSlides(rows: SlideRow[], now: Date): HeroSlideView[] {
  const t = now.getTime();
  return rows
    .filter((r) => r.active && (!r.startsAt || new Date(r.startsAt).getTime() <= t) && (!r.endsAt || new Date(r.endsAt).getTime() > t))
    .sort((a, b) => a.order - b.order)
    .map(({ id, imageDesktop, imageMobile, videoUrl, alt, headline, subheadline, ctaLabel, link }) => ({
      id,
      imageDesktop,
      imageMobile,
      videoUrl,
      alt,
      headline,
      subheadline,
      ctaLabel,
      link,
    }));
}

// Cache every active row; the date window is applied per request so scheduled slides go live on time.
const loadActive = unstable_cache(
  async () =>
    (await prisma.heroSlide.findMany({ where: { active: true }, orderBy: { order: "asc" } })).map((r) => ({
      ...r,
      startsAt: r.startsAt?.toISOString() ?? null,
      endsAt: r.endsAt?.toISOString() ?? null,
      createdAt: undefined,
      updatedAt: undefined,
    })),
  ["hero-slides-v1"],
  { tags: [HERO_SLIDES_TAG], revalidate: 600 },
);

export async function getHeroSlides(now = new Date()): Promise<HeroSlideView[]> {
  try {
    const live = liveSlides(await loadActive(), now);
    return live.length ? live : [DEFAULT_HERO_SLIDE];
  } catch {
    return [DEFAULT_HERO_SLIDE]; // DB unreachable: keep the home page rendering
  }
}
