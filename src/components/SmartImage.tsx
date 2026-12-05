import Image, { type ImageProps } from "next/image";

/**
 * Hosts sent through the Next.js image optimizer (must also be in next.config.ts remotePatterns).
 * ui-avatars.com is served directly: it sometimes returns SVG, which the optimizer (correctly) rejects.
 */
const OPTIMIZED_HOSTS = new Set(["images.unsplash.com"]);
// Our uploads (Supabase Storage): resized + cached by Next instead of sending full-size originals to every visitor.
const OPTIMIZED_HOST_SUFFIXES = [".supabase.co"];

function canOptimize(src: string) {
  // Next.js image optimizer rejects SVG, and local brand logos are served directly
  // so updated logo files with ?v= cache-busters bypass the 7-day optimizer cache.
  if (/\.svg(?:$|\?)/i.test(src)) return false;
  if (src.startsWith("/brand-logos/")) return false;
  if (src.startsWith("/")) return true; // local raster files in public/
  try {
    const host = new URL(src).hostname;
    return OPTIMIZED_HOSTS.has(host) || OPTIMIZED_HOST_SUFFIXES.some((s) => host.endsWith(s));
  } catch {
    return false;
  }
}

/**
 * Drop-in replacement for <img>: resized, modern-format, lazy-loaded images for known hosts;
 * any other URL (e.g. admin-entered) is served untouched. Server-renderable (no client JS per image).
 * Broken links are hidden by the global handler in <BrokenImageGuard/>, revealing the
 * `data-img-fallback` placeholder background instead of alt text.
 * `logo`: no placeholder background, which would show through a transparent logo's empty pixels.
 */
export function SmartImage({ src, alt, className, fill, logo, ...rest }: Omit<ImageProps, "src"> & { src: string; logo?: boolean }) {
  if (!src) {
    return <span aria-hidden="true" data-img-fallback className={`${className ?? ""} ${fill ? "absolute inset-0" : "block"}`} />;
  }
  return <Image src={src} alt={alt} className={className} fill={fill} unoptimized={!canOptimize(src)} data-img-fallback={logo ? undefined : true} suppressHydrationWarning {...rest} />;
}
