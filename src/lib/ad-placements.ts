/**
 * Canonical ad inventory — 25 live banner/slot placements.
 * Keep Admin UI, API zod enum, and Prisma AdPlacement in sync with this list.
 */
export const LIVE_AD_PLACEMENTS = [
  { id: "HEADER_BANNER", label: "Site header banner" },
  { id: "FOOTER_BANNER", label: "Site footer banner" },
  { id: "HOME_BANNER_TOP", label: "Home banner (under hero)" },
  { id: "HOME_BANNER_MID", label: "Home banner (mid-page)" },
  { id: "HOME_BANNER_BOTTOM", label: "Home banner (bottom)" },
  { id: "HOME_RAIL", label: "Home trending rail" },
  { id: "LISTING_TOP", label: "Listing pages (top)" },
  { id: "LISTING_INLINE", label: "Listing pages (inline)" },
  { id: "LISTING_BOTTOM", label: "Listing pages (bottom)" },
  { id: "SEARCH_TOP", label: "Search results (top)" },
  { id: "SEARCH_MID", label: "Search results (mid)" },
  { id: "MODEL_TOP", label: "Model page (top)" },
  { id: "MODEL_SIDEBAR", label: "Model page sidebar" },
  { id: "MODEL_MID", label: "Model page (mid)" },
  { id: "MODEL_BOTTOM", label: "Model page (bottom)" },
  { id: "NEWS_HUB_TOP", label: "News hub (top)" },
  { id: "NEWS_INLINE", label: "News article (inline)" },
  { id: "NEWS_SIDEBAR", label: "News article (sidebar)" },
  { id: "COMPARE_TOP", label: "Compare page (top)" },
  { id: "COMPARE_MID", label: "Compare page (mid)" },
  { id: "OFFERS_TOP", label: "Offers page (top)" },
  { id: "OFFERS_INLINE", label: "Offers page (inline)" },
  { id: "USED_TOP", label: "Used vehicles (top)" },
  { id: "DEALERS_TOP", label: "Dealers page (top)" },
  { id: "BRAND_HUB_TOP", label: "Brand hub (top)" },
] as const;

export type LiveAdPlacementId = (typeof LIVE_AD_PLACEMENTS)[number]["id"];

/** Includes legacy HOME_HERO (hero CMS) plus the 25 live slots. */
export const ALL_AD_PLACEMENT_IDS = ["HOME_HERO", ...LIVE_AD_PLACEMENTS.map((p) => p.id)] as const;

export const LIVE_AD_PLACEMENT_COUNT = LIVE_AD_PLACEMENTS.length;
