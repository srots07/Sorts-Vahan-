import { z } from "zod";

/** True for a site-local path ("/brand/x.jpg") or an absolute http(s) URL. Rejects "//host" and other schemes. */
export function isImageRef(value: string): boolean {
  if (value.startsWith("/")) return !value.startsWith("//") && !/\s/.test(value);
  try {
    const u = new URL(value);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

/** An image or file reference: a file in public/ ("/brand/hero.jpg") or a full http(s) URL. */
export const imageRef = z
  .string()
  .trim()
  .min(1, "Image is required")
  .refine(isImageRef, "Use a path that starts with / (a file in public/) or a full https:// URL");

/** A click-through link: a site path ("/offers") or an https:// URL. */
export const linkRef = z
  .string()
  .trim()
  .min(1, "Link is required")
  .refine((v) => (v.startsWith("/") ? !v.startsWith("//") : /^https:\/\//.test(v) && isImageRef(v)), "Link must be a site path (/offers) or an https:// URL");

/** How an article video should be shown: a direct file in a <video> player, or a known provider's embed page. */
export function videoEmbed(url: string | null | undefined): { kind: "file" | "iframe"; src: string } | null {
  if (!url || !isImageRef(url)) return null;
  if (/\.(mp4|webm|mov)(\?|$)/i.test(url) || url.startsWith("/")) return { kind: "file", src: url };
  try {
    const u = new URL(url);
    if (u.protocol !== "https:") return null;
    const host = u.hostname.replace(/^www\./, "");
    if (host === "youtube.com" || host === "m.youtube.com") {
      const id = u.pathname.startsWith("/embed/") ? u.pathname.split("/")[2] : u.searchParams.get("v");
      return id && /^[\w-]{6,20}$/.test(id) ? { kind: "iframe", src: `https://www.youtube-nocookie.com/embed/${id}` } : null;
    }
    if (host === "youtu.be") {
      const id = u.pathname.slice(1);
      return /^[\w-]{6,20}$/.test(id) ? { kind: "iframe", src: `https://www.youtube-nocookie.com/embed/${id}` } : null;
    }
    if (host === "youtube-nocookie.com") return { kind: "iframe", src: url };
    if (host === "vimeo.com" && /^\/\d+$/.test(u.pathname)) return { kind: "iframe", src: `https://player.vimeo.com/video${u.pathname}` };
    if (host === "player.vimeo.com") return { kind: "iframe", src: url };
    // Any other https file URL: try it as a direct video file.
    return { kind: "file", src: url };
  } catch {
    return null;
  }
}

/** Article video field: a YouTube/Vimeo link, an https video file or an uploaded /uploads/... file. */
export const videoRef = z
  .string()
  .trim()
  .refine((v) => v === "" || videoEmbed(v) !== null, "Video must be a YouTube/Vimeo link, an https video file or an uploaded file");

/** An external web link: http(s) only (zod's url() alone also accepts javascript: and data: URLs). */
export const httpUrl = z
  .string()
  .trim()
  .refine((v) => /^https?:\/\/\S+$/i.test(v) && isImageRef(v), "Must be a full http(s):// link");

/**
 * For rendering stored links as <a href>: returns the URL only if it is http(s) or a site path, else undefined.
 * Protects visitors from links saved before this validation existed.
 */
export function safeHref(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  const v = url.trim();
  if (v.startsWith("/") && !v.startsWith("//")) return v;
  return /^https?:\/\//i.test(v) ? v : undefined;
}
