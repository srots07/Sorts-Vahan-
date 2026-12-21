import { revalidateTag, unstable_cache } from "next/cache";
import type { AdPlacement, ArticleKind, ModelStatus, VehicleType } from "@prisma/client";
import { prisma } from "./prisma";
import { packListedFuels } from "@/modules/catalog/pack-meta";
import { normalizeTransmission } from "./transmissions";
import { ensureTrucksSeeded, resolveLocalTruckBrandLogo } from "@/modules/catalog/trucks-seed";
import { ensureAutoPricingSeeded, ensureAutosAndTrailersSeeded } from "@/modules/catalog/autos-trailers-seed";
import { ensureNewsSeeded } from "@/modules/catalog/news-seed";
import { ensureBikeBrandsSeeded, resolveLocalBikeBrandLogo } from "@/modules/catalog/bike-brands-seed";
import { ensureCarBrandsSeeded, resolveLocalCarBrandLogo } from "@/modules/catalog/car-brands-seed";
import { primaryBrandType } from "@/modules/catalog/brand-types";

/**
 * Cached read layer.
 *
 * The database is a remote Neon instance (~90 ms per round trip), so every
 * public page reads through these cached helpers instead of querying Prisma
 * directly. Values pass through JSON in the data cache, so dates are stored
 * as epoch milliseconds / ISO strings.
 *
 * Admin writes call `revalidateCatalog(...)` with the matching tags.
 */

export const CACHE_TAGS = {
  cities: "cities",
  rules: "onroad-rules",
  brands: "brands",
  models: "models",
  ads: "ads",
  articles: "articles",
  reviews: "reviews",
  dealers: "dealers",
  settings: "site-settings",
  trending: "trending",
} as const;

export type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS];

const REVALIDATE = 300; // seconds; admin writes invalidate sooner via tags

// ---------- Cities ----------

export type CityItem = { id: string; name: string; slug: string; state: string; stateCode: string | null; isPopular: boolean };

export const getCities = unstable_cache(
  async (): Promise<CityItem[]> =>
    prisma.city.findMany({
      select: { id: true, name: true, slug: true, state: true, stateCode: true, isPopular: true },
      orderBy: [{ isPopular: "desc" }, { name: "asc" }],
    }),
  ["cities-v2"],
  { tags: [CACHE_TAGS.cities], revalidate: 3600 }
);

// ---------- On-road rules ----------

export const getCachedOnRoadRules = unstable_cache(
  async () =>
    prisma.onRoadRule.findMany({
      select: {
        state: true,
        type: true,
        fuel: true,
        priceFrom: true,
        priceTo: true,
        rtoPct: true,
        insurancePct: true,
        fixedFees: true,
      },
    }),
  ["onroad-rules-v1"],
  { tags: [CACHE_TAGS.rules], revalidate: 3600 }
);

// ---------- Brands ----------

/** Local logo file for the brand's primary type (car logos win for multi-type brands, as before), else the stored one. */
function resolveBrandLogo(b: { slug: string; name: string; logo: string; types: string[] }): string {
  const t = b.types.includes("CAR") ? "CAR" : primaryBrandType(b);
  const local =
    t === "BIKE"
      ? resolveLocalBikeBrandLogo(b.slug, b.name, true)
      : t === "TRUCK"
        ? resolveLocalTruckBrandLogo(b.slug, b.name, true)
        : t === "CAR"
          ? resolveLocalCarBrandLogo(b.slug, b.name, true)
          : null;
  return local ?? b.logo;
}

export type BrandItem = {
  id: string;
  name: string;
  slug: string;
  types: Array<"CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS">;
  logo: string;
  country: string;
  about: string;
  updatedAtMs: number;
};

export const getActiveBrands = unstable_cache(
  async (): Promise<BrandItem[]> => {
    const queryBrands = () =>
      prisma.brand.findMany({
        where: { isActive: true },
        select: {
          id: true, name: true, slug: true, types: true, logo: true, country: true, about: true, updatedAt: true,
          _count: { select: { models: { where: { status: { in: ["LAUNCHED", "UPCOMING"] }, deletedAt: null } } } },
        },
        orderBy: { name: "asc" },
      });
    let rows = await queryBrands();
    const bikeCount = rows.filter((b) => b.types.includes("BIKE")).length;
    const truckHasSvg = rows.some((b) => b.types.includes("TRUCK") && b.logo.startsWith("data:image/svg"));
    // Keep car logos/activation in sync with public/brand-logos/cars (once per process).
    await ensureCarBrandsSeeded(prisma).catch((err) => console.error("[car-brands-seed]", err));
    // Always refresh truck brand logo URLs (replaces old SVG placeholders in DB).
    await ensureTrucksSeeded(prisma).catch((err) => console.error("[trucks-seed]", err));
    rows = await queryBrands();
    if (bikeCount < 50) {
      await ensureBikeBrandsSeeded(prisma).catch((err) => console.error("[bike-brands-seed]", err));
      rows = await queryBrands();
    } else if (truckHasSvg) {
      rows = await queryBrands();
    }
    // Bike-only brands with nothing live or upcoming (e.g. not sold in India) would be empty pages: leave them out.
    const visible = rows.filter((b) => !(b._count.models === 0 && b.types.length === 1 && b.types[0] === "BIKE"));
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- _count is stripped from the public shape
    return visible.map(({ updatedAt, _count, ...b }) => ({
      ...b,
      logo:
        resolveBrandLogo(b),
      updatedAtMs: updatedAt.getTime(),
    }));
  },
  ["brands-v9"],
  { tags: [CACHE_TAGS.brands], revalidate: REVALIDATE }
);

/** Includes inactive brands (brand pages resolve by slug regardless of status). */
export const getBrandBySlug = unstable_cache(
  async (slug: string): Promise<BrandItem | null> => {
    const b = await prisma.brand.findUnique({
      where: { slug },
      select: { id: true, name: true, slug: true, types: true, logo: true, country: true, about: true, updatedAt: true },
    });
    if (!b) return null;
    const { updatedAt, ...rest } = b;
    return {
      ...rest,
      logo:
        resolveBrandLogo(rest),
      updatedAtMs: updatedAt.getTime(),
    };
  },
  ["brand-by-slug-v4"],
  { tags: [CACHE_TAGS.brands], revalidate: REVALIDATE }
);

// ---------- Model catalogue (lean) ----------

export type CatalogVariant = {
  id: string;
  exShowroomPrice: number;
  fuel: string;
  specs?: Record<string, string | number | boolean>;
};

export type CatalogModel = {
  id: string;
  brandId: string;
  name: string;
  slug: string;
  type: VehicleType;
  bodyType: string;
  segment: string;
  status: ModelStatus;
  heroFeatured: boolean;
  popularity: number;
  expertScore: number | null;
  isSample: boolean;
  expectedPriceMin: number | null;
  expectedPriceMax: number | null;
  launchDateMs: number | null;
  createdAtMs: number;
  updatedAtMs: number;
  brand: { name: string; slug: string; logo: string };
  image: string;
  /** Sorted by exShowroomPrice ascending. Empty for a published model that has no prices yet. */
  variants: CatalogVariant[];
  /** Distinct fuels across variants; for a model without variants, the fuels its data source listed. */
  fuels: string[];
  /** Distinct transmissions across variants (for filters). */
  transmissions: string[];
  /** Distinct highlight feature tags across variants (e.g. sunroof, adas, abs). */
  features?: string[];
  /** Cheapest variant details (what cards/compare show). */
  baseFuel: string | null;
  baseTransmission: string | null;
  baseSpecs: Record<string, string | number | boolean>;
  /** Seat count from the model row (preferred) or variant specs. */
  seating: number | null;
};

/** Public catalogue excludes drafts: they are admin work in progress (e.g. imported, not yet published). */
const PUBLIC_MODEL = { deletedAt: null, status: { not: "DRAFT" } } as const;

/**
 * Every published (non-deleted, non-draft) model in one cached entry, ordered by popularity.
 * The catalogue is small (tens to low hundreds of models), so pages filter
 * it in memory instead of issuing their own queries.
 */
export const getCatalogModels = unstable_cache(
  async (): Promise<CatalogModel[]> => {
    const queryModels = () =>
      prisma.model.findMany({
        where: PUBLIC_MODEL,
        select: {
          id: true,
          brandId: true,
          name: true,
          slug: true,
          type: true,
          bodyType: true,
          segment: true,
          status: true,
          heroFeatured: true,
          popularity: true,
          expertScore: true,
          isSample: true,
          expectedPriceMin: true,
          expectedPriceMax: true,
          launchDate: true,
          createdAt: true,
          updatedAt: true,
          dataSource: true,
          seating: true,
          brand: { select: { name: true, slug: true, logo: true } },
          media: { select: { url: true }, orderBy: { order: "asc" }, take: 1 },
          variants: {
            where: { status: "PUBLISHED" },
            select: {
              id: true,
              name: true,
              exShowroomPrice: true,
              fuel: true,
              transmission: true,
              transmissionRef: { select: { type: true } },
              specs: true,
              features: true,
            },
            orderBy: { exShowroomPrice: "asc" },
          },
        },
        orderBy: { popularity: "desc" },
      });

    let rows = await queryModels();
    const truckRows = rows.filter((m) => m.type === "TRUCK");
    const autoRows = rows.filter((m) => m.type === "AUTO");
    if (
      truckRows.length < 15 ||
      autoRows.length < 10 ||
      truckRows.some((m) => !m.media[0]?.url || m.media[0].url.startsWith("data:image/svg+xml"))
    ) {
      await ensureTrucksSeeded(prisma).catch((err) => console.error("[trucks-seed]", err));
      await ensureAutosAndTrailersSeeded(prisma).catch((err) => console.error("[autos-trailers-seed]", err));
      rows = await queryModels();
    } else {
      await ensureAutoPricingSeeded(prisma).catch((err) => console.error("[auto-pricing-seed]", err));
    }

    const extractFeatureTags = (variants: typeof rows[number]["variants"]) => {
      const tags = new Set<string>();
      for (const v of variants) {
        const f = ((v.features ?? {}) as Record<string, unknown>) || {};
        if (f.sunroof === true || (typeof f.sunroof === "string" && f.sunroof !== "None")) tags.add("sunroof");
        if (f.adas === true || f.adasLevel === "Level 1" || f.adasLevel === "Level 2") tags.add("adas");
        if (Number(f.airbagsCount) >= 6 || f.sixAirbags === true) tags.add("sixAirbags");
        if (f.camera360 === true) tags.add("camera360");
        if (f.ventilatedSeats === true) tags.add("ventilatedSeats");
        if (f.cruiseControl === true) tags.add("cruiseControl");
        if (f.abs === true) tags.add("abs");
        if (f.tractionControl === true) tags.add("tractionControl");
        if (f.ridingModes === true) tags.add("ridingModes");
        if (f.quickshifter === true) tags.add("quickshifter");
        if (f.tftDisplay === true) tags.add("tftDisplay");
        if (f.ledHeadlamps === true) tags.add("ledHeadlamps");
      }
      return [...tags];
    };

    return rows.map((m) => {
      const base = m.variants[0];
      const normalizedTx = m.variants.map((v) =>
        normalizeTransmission(v.transmissionRef?.type || v.transmission, m.type, v.name),
      );
      return {
        id: m.id,
        brandId: m.brandId,
        name: m.name,
        slug: m.slug,
        type: m.type,
        bodyType: m.bodyType,
        segment: m.segment,
        status: m.status,
        heroFeatured: m.heroFeatured,
        popularity: m.popularity,
        expertScore: m.expertScore,
        isSample: m.isSample,
        expectedPriceMin: m.expectedPriceMin,
        expectedPriceMax: m.expectedPriceMax,
        launchDateMs: m.launchDate ? m.launchDate.getTime() : null,
        createdAtMs: m.createdAt.getTime(),
        updatedAtMs: m.updatedAt.getTime(),
        brand: m.brand,
        image: m.media[0]?.url ?? "",
        variants: m.variants.map((v) => ({
          id: v.id,
          exShowroomPrice: v.exShowroomPrice,
          fuel: v.fuel,
          specs: ((v.specs ?? {}) as Record<string, string | number | boolean>) || {},
        })),
        fuels: m.variants.length ? [...new Set(m.variants.map((v) => v.fuel))] : packListedFuels(m.dataSource),
        transmissions: [...new Set(normalizedTx)],
        features: extractFeatureTags(m.variants),
        baseFuel: base?.fuel ?? null,
        baseTransmission: normalizedTx[0] ?? base?.transmission ?? null,
        baseSpecs: ((base?.specs ?? {}) as Record<string, string | number | boolean>) || {},
        seating:
          m.seating ??
          (Number(((base?.specs ?? {}) as Record<string, unknown>).seating) || null),
      };
    });
  },
  ["catalog-models-v11"], // v11: model.seating for listing capacity filter
  { tags: [CACHE_TAGS.models, CACHE_TAGS.brands], revalidate: REVALIDATE }
);

// ---------- Model detail ----------

export const getModelDetail = unstable_cache(
  async (brandSlug: string, slug: string, type: VehicleType) => {
    const m = await prisma.model.findFirst({
      where: {
        slug,
        type,
        ...PUBLIC_MODEL,
        brand: {
          slug: {
            in: [brandSlug, `${brandSlug}-cars`, `${brandSlug}-bikes`, `${brandSlug}-trucks`],
          },
        },
      },
      include: {
        brand: { select: { name: true, slug: true } },
        variants: {
          where: { status: "PUBLISHED" },
          select: { id: true, name: true, fuel: true, transmission: true, exShowroomPrice: true, specs: true, features: true },
          orderBy: { exShowroomPrice: "asc" },
        },
        colours: { select: { id: true, name: true, hex: true, hex2: true, priceDelta: true, imageUrl: true } },
        media: { select: { id: true, kind: true, url: true, alt: true, colourId: true }, orderBy: { order: "asc" } },
        faqs: { select: { id: true, question: true, answer: true }, orderBy: { order: "asc" } },
        reviews: {
          where: { status: "APPROVED" },
          select: {
            id: true,
            title: true,
            body: true,
            ownershipMonths: true,
            kmDriven: true,
            reportedMileage: true,
            helpful: true,
            ratings: true,
            createdAt: true,
            user: { select: { name: true } },
          },
          orderBy: { helpful: "desc" },
        },
      },
    });
    if (!m) return null;
    const { launchDate, createdAt, updatedAt, deletedAt, reviews, ...rest } = m;
    void createdAt;
    void updatedAt;
    void deletedAt;
    return {
      ...rest,
      launchDate: launchDate ? launchDate.toISOString() : null,
      reviews: reviews.map((r) => ({
        id: r.id,
        userName: r.user.name,
        title: r.title,
        body: r.body,
        ownershipMonths: r.ownershipMonths,
        kmDriven: r.kmDriven,
        reportedMileage: r.reportedMileage,
        helpful: r.helpful,
        ratings: (r.ratings || {}) as Record<string, number>,
        createdAt: r.createdAt.toISOString(),
      })),
    };
  },
  ["model-detail-v4"], // v4: unpublished variants are no longer shown
  { tags: [CACHE_TAGS.models, CACHE_TAGS.reviews, CACHE_TAGS.brands], revalidate: REVALIDATE }
);

export type ModelDetail = NonNullable<Awaited<ReturnType<typeof getModelDetail>>>;

// ---------- Dealers ----------

export const getDealers = unstable_cache(
  async () =>
    prisma.dealer.findMany({
      select: { id: true, brandId: true, cityId: true, name: true, address: true, phone: true, hours: true },
      orderBy: { name: "asc" },
    }),
  ["dealers-v1"],
  { tags: [CACHE_TAGS.dealers], revalidate: 3600 }
);

// ---------- Ads ----------

export type CachedAd = {
  id: string;
  advertiser: string;
  title: string;
  text: string;
  cta: string;
  link: string;
  imageDesktop: string;
  imageMobile: string;
  placement: AdPlacement;
  targeting: { type?: string; citySlugs?: string[]; brandIds?: string[] };
  priority: number;
  startAtMs: number;
  endAtMs: number;
};

/** All ACTIVE ads; the time window is checked per request so scheduling stays accurate. */
export const getActiveAds = unstable_cache(
  async (): Promise<CachedAd[]> => {
    const rows = await prisma.ad.findMany({
      where: { status: "ACTIVE", endAt: { gte: new Date() } },
      orderBy: { priority: "desc" },
    });
    return rows.map((a) => ({
      id: a.id,
      advertiser: a.advertiser,
      title: a.title,
      text: a.text,
      cta: a.cta,
      link: a.link,
      imageDesktop: a.imageDesktop,
      imageMobile: a.imageMobile,
      placement: a.placement,
      targeting: (a.targeting || {}) as CachedAd["targeting"],
      priority: a.priority,
      startAtMs: a.startAt.getTime(),
      endAtMs: a.endAt.getTime(),
    }));
  },
  ["active-ads-v1"],
  { tags: [CACHE_TAGS.ads], revalidate: 120 }
);

// ---------- Articles (list metadata, no body) ----------

export type ArticleListItem = {
  id: string;
  kind: ArticleKind;
  title: string;
  slug: string;
  summary: string;
  coverUrl: string;
  readingMinutes: number;
  durationSec: number | null;
  viewCount: number;
  modelIds: string[];
  authorName: string;
  publishAtMs: number;
  updatedAtMs: number;
};

/**
 * Every PUBLISHED or SCHEDULED article, newest first. A scheduled story goes live by itself at its publish time,
 * so callers must filter `publishAtMs <= now` (use getLiveArticles).
 */
export const getPublishedArticles = unstable_cache(
  async (): Promise<ArticleListItem[]> => {
    const queryArticles = () =>
      prisma.article.findMany({
        where: { status: { in: ["PUBLISHED", "SCHEDULED"] } },
      select: {
        id: true,
        kind: true,
        title: true,
        slug: true,
        summary: true,
        coverUrl: true,
        readingMinutes: true,
        durationSec: true,
        viewCount: true,
        modelIds: true,
        publishAt: true,
        updatedAt: true,
        author: { select: { name: true } },
      },
      orderBy: { publishAt: "desc" },
    });
    let rows = await queryArticles();
    if (rows.length === 0) {
      await ensureNewsSeeded(prisma).catch((err) => console.error("[news-seed]", err));
      rows = await queryArticles();
    }
    return rows.map(({ author, publishAt, updatedAt, ...a }) => ({
      ...a,
      authorName: author.name,
      publishAtMs: publishAt.getTime(),
      updatedAtMs: updatedAt.getTime(),
    }));
  },
  ["published-articles-v3"], // v3: scheduled stories included (time-filtered by callers)
  { tags: [CACHE_TAGS.articles], revalidate: REVALIDATE }
);

export async function getLiveArticles(): Promise<ArticleListItem[]> {
  const now = Date.now();
  return (await getPublishedArticles()).filter((a) => a.publishAtMs <= now);
}

// ---------- Article detail ----------

export const getArticleBySlug = unstable_cache(
  async (slug: string) => {
    const a = await prisma.article.findUnique({
      where: { slug },
      select: {
        id: true,
        kind: true,
        title: true,
        summary: true,
        bodyMDX: true,
        coverUrl: true,
        videoUrl: true,
        readingMinutes: true,
        viewCount: true,
        publishAt: true,
        status: true,
        author: { select: { name: true } },
      },
    });
    // Drafts are never public, even by direct link.
    if (!a || a.status === "DRAFT") return null;
    return { ...a, publishAt: a.publishAt.toISOString() };
  },
  ["article-by-slug-v2"], // v2: drafts excluded
  { tags: [CACHE_TAGS.articles], revalidate: REVALIDATE }
);

/** An article page is public only once its publish time has passed (scheduled stories 404 until then). */
export async function getLiveArticleBySlug(slug: string) {
  const a = await getArticleBySlug(slug);
  if (!a || new Date(a.publishAt).getTime() > Date.now()) return null;
  return a;
}

/** Call after admin writes so the next request reads fresh data instead of the cached copy. */
export function revalidateCatalog(...tags: CacheTag[]) {
  for (const tag of tags) revalidateTag(tag, { expire: 0 });
}
