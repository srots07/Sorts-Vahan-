import type { AdPlacement } from "@prisma/client";
import { LIVE_AD_PLACEMENTS } from "./ad-placements";
import type { CachedAd } from "./catalog";

/**
 * Sample ads shown when no ACTIVE campaign matches a placement.
 * Replace via Admin → Ads; real campaigns always win over these.
 */
const DAY_MS = 86_400_000;
const YEAR_MS = 365 * DAY_MS;

const COPY: Record<string, { title: string; text: string; cta: string; link: string; image: string }> = {
  HEADER_BANNER: {
    title: "Festival offers live now",
    text: "Sample site-wide header banner for brand and finance partners.",
    cta: "View offers",
    link: "/offers",
    image: "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1400&q=80",
  },
  FOOTER_BANNER: {
    title: "Advertise on Sorts Vahan",
    text: "Sample footer banner — reach buyers across cars, bikes, trucks and autos.",
    cta: "Advertise",
    link: "/advertise",
    image: "https://images.unsplash.com/photo-1485291571150-772bcfc10da5?auto=format&fit=crop&w=1400&q=80",
  },
  HOME_BANNER_TOP: {
    title: "Drive home for less this month",
    text: "Sample top home banner under the hero.",
    cta: "Explore offers",
    link: "/offers",
    image: "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1400&q=80",
  },
  HOME_BANNER_MID: {
    title: "Compare before you buy",
    text: "Sample mid-page home banner after Offers.",
    cta: "Start comparing",
    link: "/compare",
    image: "https://images.unsplash.com/photo-1485291571150-772bcfc10da5?auto=format&fit=crop&w=1400&q=80",
  },
  HOME_BANNER_BOTTOM: {
    title: "EV buyers guide 2026",
    text: "Sample bottom home banner before latest updates.",
    cta: "See electric",
    link: "/electric",
    image: "https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&w=1400&q=80",
  },
  HOME_RAIL: {
    title: "Finance from 7.9%*",
    text: "Sample home trending rail pill.",
    cta: "Check EMI",
    link: "/advertise",
    image: "/brand/car-styles/suv.png",
  },
  LISTING_TOP: {
    title: "Filter smarter, buy faster",
    text: "Sample listing top banner above the vehicle grid.",
    cta: "Get quotes",
    link: "/advertise",
    image: "https://images.unsplash.com/photo-1549317661-bd82d83b72df?auto=format&fit=crop&w=1400&q=80",
  },
  LISTING_INLINE: {
    title: "Get on-road price in your city",
    text: "Demo listing-grid inline ad.",
    cta: "Get quotes",
    link: "/advertise",
    image: "https://images.unsplash.com/photo-1549317661-bd82d83b72df?auto=format&fit=crop&w=1400&q=80",
  },
  LISTING_BOTTOM: {
    title: "Still deciding? Talk to a dealer",
    text: "Sample listing bottom banner under load more.",
    cta: "Find dealers",
    link: "/advertise",
    image: "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1400&q=80",
  },
  SEARCH_TOP: {
    title: "Ceramic Coating & PPF Studio",
    text: "Sample search top banner.",
    cta: "Advertise here",
    link: "/advertise",
    image: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=80",
  },
  SEARCH_MID: {
    title: "Didn't find it? Browse by budget",
    text: "Sample search mid banner between result groups.",
    cta: "Browse cars",
    link: "/new-cars",
    image: "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1400&q=80",
  },
  MODEL_TOP: {
    title: "Book a free test drive",
    text: "Sample model page top banner.",
    cta: "Book now",
    link: "/advertise",
    image: "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1400&q=80",
  },
  MODEL_SIDEBAR: {
    title: "Save up to 70% on Zero-Dep",
    text: "Sample model sidebar campaign.",
    cta: "View plans",
    link: "/advertise",
    image: "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1400&q=80",
  },
  MODEL_MID: {
    title: "Unlock city-wise on-road price",
    text: "Sample model mid-content banner.",
    cta: "Calculate",
    link: "/advertise",
    image: "https://images.unsplash.com/photo-1549317661-bd82d83b72df?auto=format&fit=crop&w=1400&q=80",
  },
  MODEL_BOTTOM: {
    title: "Compare with similar models",
    text: "Sample model bottom banner above similar rail.",
    cta: "Compare",
    link: "/compare",
    image: "https://images.unsplash.com/photo-1485291571150-772bcfc10da5?auto=format&fit=crop&w=1400&q=80",
  },
  NEWS_HUB_TOP: {
    title: "Industry roundup every morning",
    text: "Sample news hub top banner.",
    cta: "Subscribe",
    link: "/advertise",
    image: "https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=1400&q=80",
  },
  NEWS_INLINE: {
    title: "Upcoming launches this month",
    text: "Sample article inline banner.",
    cta: "See launches",
    link: "/just-launched",
    image: "https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=1400&q=80",
  },
  NEWS_SIDEBAR: {
    title: "Sponsored: gear & accessories",
    text: "Sample article sticky sidebar ad.",
    cta: "Shop",
    link: "/advertise",
    image: "https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=1400&q=80",
  },
  COMPARE_TOP: {
    title: "Pick the right duel",
    text: "Sample compare landing top banner.",
    cta: "Start compare",
    link: "/compare",
    image: "https://images.unsplash.com/photo-1485291571150-772bcfc10da5?auto=format&fit=crop&w=1400&q=80",
  },
  COMPARE_MID: {
    title: "Need financing for the winner?",
    text: "Sample compare mid / table banner.",
    cta: "Check EMI",
    link: "/advertise",
    image: "https://images.unsplash.com/photo-1549317661-bd82d83b72df?auto=format&fit=crop&w=1400&q=80",
  },
  OFFERS_TOP: {
    title: "Dealer cash discounts this week",
    text: "Sample offers page top banner.",
    cta: "Claim offer",
    link: "/offers",
    image: "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1400&q=80",
  },
  OFFERS_INLINE: {
    title: "Zero-down schemes available",
    text: "Sample offers grid inline banner.",
    cta: "Learn more",
    link: "/advertise",
    image: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=80",
  },
  USED_TOP: {
    title: "Sell your commercial vehicle",
    text: "Sample used vehicles top banner.",
    cta: "List yours",
    link: "/advertise",
    image: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&w=1400&q=80",
  },
  DEALERS_TOP: {
    title: "Verified showrooms near you",
    text: "Sample dealers directory top banner.",
    cta: "Advertise outlet",
    link: "/advertise",
    image: "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1400&q=80",
  },
  BRAND_HUB_TOP: {
    title: "Explore the full brand lineup",
    text: "Sample brand hub top banner.",
    cta: "See models",
    link: "/advertise",
    image: "https://images.unsplash.com/photo-1549317661-bd82d83b72df?auto=format&fit=crop&w=1400&q=80",
  },
};

function demo(placement: AdPlacement): CachedAd {
  const now = Date.now();
  const c = COPY[placement] ?? {
    title: "Sample sponsored placement",
    text: "Demo ad — replace from Admin → Ads.",
    cta: "Learn more",
    link: "/advertise",
    image: "/brand/hero-banner.jpg",
  };
  return {
    id: `demo-${placement.toLowerCase()}`,
    advertiser: "Sorts Vahan Sample",
    title: c.title,
    text: c.text,
    cta: c.cta,
    link: c.link,
    imageDesktop: c.image,
    imageMobile: c.image,
    placement,
    targeting: {},
    priority: 0,
    startAtMs: now - DAY_MS,
    endAtMs: now + YEAR_MS,
  };
}

const DEMOS: Partial<Record<AdPlacement, CachedAd>> = Object.fromEntries(
  LIVE_AD_PLACEMENTS.map((p) => [p.id, demo(p.id as AdPlacement)])
) as Partial<Record<AdPlacement, CachedAd>>;

/** Returns a labelled demo ad for the placement, or null if none is defined. */
export function getDemoAd(placement: AdPlacement): CachedAd | null {
  return DEMOS[placement] ?? null;
}
