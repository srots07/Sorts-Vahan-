import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo";

/**
 * /robots.txt — keep private and API routes out of search engines and point crawlers at the sitemap.
 * Sign-in pages are not listed: they carry `noindex`, which Google only sees if it may fetch them.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/account", "/api/"] }],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
