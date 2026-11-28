import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Resized + AVIF/WebP for known hosts. Other hosts are rendered with
    // `unoptimized` by <SmartImage> (keep this list in sync with it).
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 7,
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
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
