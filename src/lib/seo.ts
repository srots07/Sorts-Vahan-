import type { Metadata } from "next";
import { env } from "@/lib/env";

/** One place for canonical URLs, social cards and index rules. */
export const SITE_NAME = "Sorts Vahan";
export const DEFAULT_OG_IMAGE = "/brand/hero-banner.jpg";

export const siteUrl = () => env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
export const absoluteUrl = (path: string) => (/^https?:\/\//.test(path) ? path : `${siteUrl()}${path === "/" ? "" : path}`);

/** Price bands (₹ lakh) that get an indexable /cars-under-N-lakh or /bikes-under-N-lakh page. */
export const BUDGETS = { CAR: [5, 10, 15, 20], BIKE: [1, 2, 3] };

/**
 * The same vehicle catalogued twice: the key is the duplicate page, the value the page Google should index.
 * Remove a line once the duplicate entry is deleted in Admin.
 */
const DUPLICATE_PAGES: Record<string, string> = {
  "/mahindra-cars/mahindra-bolero-pik-up": "/mahindra-trucks/bolero-pik-up",
  "/maruti-suzuki-cars/maruti-suzuki-super-carry": "/maruti-trucks/super-carry",
};

/** Canonical path of a model page. A duplicate points elsewhere only while that other page exists. */
export function canonicalPath(path: string, livePaths: ReadonlySet<string>): string {
  const target = DUPLICATE_PAGES[path];
  return target && livePaths.has(target) ? target : path;
}

/** Lengths Google shows in full, roughly; longer text is cut off in results. */
export const TITLE_MAX = 60;
export const DESCRIPTION_MAX = 160;

const withSiteName = (title: string) => (title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`);

/** The first title (most detailed first) that fits with the site name added, else the last one. */
export function fitTitle(...titles: [string, ...string[]]): string {
  return titles.find((t) => withSiteName(t).length <= TITLE_MAX) ?? titles[titles.length - 1];
}

/** `base` plus each extra sentence that still fits in a search result. */
export function fitDescription(base: string, ...extras: string[]): string {
  return extras.reduce((text, extra) => (`${text} ${extra}`.length <= DESCRIPTION_MAX ? `${text} ${extra}` : text), base);
}

/**
 * Metadata for one page. `path` is the canonical path (relative, resolved against metadataBase).
 * `noindex` keeps a thin, private or sample page out of search results while its links are still followed.
 */
export function pageMeta({
  title,
  description,
  path,
  image,
  noindex,
  type = "website",
}: {
  title: string;
  description: string;
  path: string;
  image?: string | null;
  noindex?: boolean;
  type?: "website" | "article";
}): Metadata {
  const images = [image || DEFAULT_OG_IMAGE];
  return {
    // The layout appends the site name. Skip it when the title already has it, or has no room for it.
    title: title.includes(SITE_NAME) || withSiteName(title).length > TITLE_MAX ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: SITE_NAME, locale: "en_IN", type, images },
    twitter: { card: "summary_large_image", title, description, images },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  };
}
