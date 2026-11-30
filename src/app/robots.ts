import type { MetadataRoute } from "next";
import { env } from "@/lib/env";

/** /robots.txt — keep private and API routes out of search engines and point crawlers at the sitemap. */
export default function robots(): MetadataRoute.Robots {
  const baseUrl = env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/account", "/api/", "/login", "/register", "/forgot-password"] }],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
