/**
 * Attribution for Sorts Vahan media & open-source assets, rendered on /credits.
 */
export type AssetCredit = {
  asset: string;
  file: string;
  author: string;
  sourceUrl: string | null;
  licence: string;
  licenceUrl: string | null;
};

export const BRAND_ASSET_CREDITS: AssetCredit[] = [
  {
    asset: "Sorts Vahan Hero Banner",
    file: "public/brand/hero-banner.jpg",
    author: "Sorts Vahan",
    sourceUrl: null,
    licence: "Proprietary — Sorts Vahan brand asset",
    licenceUrl: null,
  },
];

export const LIBRARY_CREDITS: AssetCredit[] = [
  {
    asset: "UI Icons",
    file: "lucide-react",
    author: "Lucide Contributors",
    sourceUrl: "https://lucide.dev",
    licence: "ISC",
    licenceUrl: "https://opensource.org/license/isc",
  },
];
