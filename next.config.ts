import type { NextConfig } from "next";

const isProduction = process.env.NODE_ENV === "production";

// Google Ads conversion tracking uses hosts that cannot be listed in full, so these directives open to https:
// only when an ad ID is configured.
const hasGoogleAds = !!process.env.NEXT_PUBLIC_GOOGLE_ADS_ID?.trim();

const CSP = [
  "default-src 'self'",
  // Next.js injects inline bootstrap scripts, so 'unsafe-inline' is required without a nonce.
  // 'unsafe-eval' is only needed by the dev server / HMR; production does not get it.
  `script-src 'self' 'unsafe-inline'${isProduction ? "" : " 'unsafe-eval'"} https://accounts.google.com https://pagead2.googlesyndication.com https://www.googletagmanager.com https://googleads.g.doubleclick.net https://adservice.google.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.supabase.co https://*.googleusercontent.com https://images.unsplash.com https://i.ytimg.com https://ui-avatars.com https://pagead2.googlesyndication.com https://googleads.g.doubleclick.net https://*.google.com",
  "media-src 'self' blob: https://*.supabase.co",
  "font-src 'self' data:",
  "connect-src 'self' https://*.supabase.co https://accounts.google.com https://oauth2.googleapis.com https://www.googleapis.com https://pagead2.googlesyndication.com https://googleads.g.doubleclick.net https://www.google-analytics.com",
  // youtube-nocookie / player.vimeo.com: article videos (videoEmbed in src/lib/validation.ts).
  "frame-src https://www.youtube-nocookie.com https://player.vimeo.com https://accounts.google.com https://googleads.g.doubleclick.net https://tpc.googlesyndication.com https://www.google.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self' https://accounts.google.com",
]
  .map((directive) => (hasGoogleAds && /^(script|img|connect|frame|style|font)-src /.test(directive) ? `${directive} https:` : directive))
  .join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    // Resized + AVIF/WebP for known hosts. Other hosts are rendered with
    // `unoptimized` by <SmartImage> (keep this list in sync with it).
    // Next 16 defaults localPatterns to "any path, empty search only" — that
    // blocks ?v= cache-busters on /brand and /brand-logos, so allow those.
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 7,
    localPatterns: [
      { pathname: "/brand/**" }, // omit search → any ?v= allowed
      { pathname: "/brand-logos/**" },
      { pathname: "/**", search: "" }, // all other local assets, no query string
    ],
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "*.supabase.co" },
    ],
  },
  async redirects() {
    return [
      // Merged duplicate brands: the auto brand "euler-autos" became AUTO on "euler-motors".
      { source: "/euler-autos", destination: "/euler-motors-autos", permanent: true },
      { source: "/euler-autos/:model", destination: "/euler-motors-autos/:model", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: CSP },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
