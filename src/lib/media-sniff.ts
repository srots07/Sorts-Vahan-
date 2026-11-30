/** What an uploaded file really is, judged from its first bytes (the browser's MIME type and file name can lie). */
export type DetectedMedia = { mime: string; ext: string; kind: "image" | "video" };

const ascii = (b: Buffer, start: number, end: number) => b.subarray(start, end).toString("latin1");

export function detectMediaType(b: Buffer): DetectedMedia | null {
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { mime: "image/jpeg", ext: ".jpg", kind: "image" };
  if (b[0] === 0x89 && ascii(b, 1, 4) === "PNG") return { mime: "image/png", ext: ".png", kind: "image" };
  if (ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 12) === "WEBP") return { mime: "image/webp", ext: ".webp", kind: "image" };
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return { mime: "video/webm", ext: ".webm", kind: "video" };
  if (ascii(b, 4, 8) === "ftyp") {
    const brand = ascii(b, 8, 12);
    if (brand === "avif" || brand === "avis") return { mime: "image/avif", ext: ".avif", kind: "image" };
    if (brand === "qt  ") return { mime: "video/quicktime", ext: ".mov", kind: "video" };
    return { mime: "video/mp4", ext: ".mp4", kind: "video" };
  }
  // SVG is text: allow an optional BOM / XML prolog / comments before the <svg> root.
  const head = b.subarray(0, 1024).toString("utf8").replace(/^﻿/, "").trimStart();
  if (/^(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*(<!DOCTYPE svg[^>]*>\s*)?<svg[\s>]/i.test(head)) {
    return { mime: "image/svg+xml", ext: ".svg", kind: "image" };
  }
  return null;
}

/**
 * Conservative SVG check: an SVG served from our own domain can run JavaScript, so reject anything that could
 * execute code or pull in other documents (scripts, on* handlers, javascript: URLs, foreignObject, iframes,
 * external references other than in-document #ids and data:image URIs).
 */
export function isSafeSvg(svg: string): boolean {
  if (/<script\b/i.test(svg)) return false;
  if (/\son[a-z]+\s*=/i.test(svg)) return false;
  if (/javascript\s*:/i.test(svg)) return false;
  if (/<(foreignObject|iframe|embed|object|use\b[^>]*href\s*=\s*["'](?!#))/i.test(svg)) return false;
  if (/<!ENTITY/i.test(svg)) return false;
  const refs = svg.match(/(?:xlink:)?href\s*=\s*["']([^"']*)["']/gi) ?? [];
  for (const r of refs) {
    const v = r.replace(/^[^=]*=\s*["']/, "").replace(/["']$/, "").trim();
    if (!(v.startsWith("#") || v.startsWith("data:image/png") || v.startsWith("data:image/jpeg") || v.startsWith("data:image/webp"))) return false;
  }
  return true;
}
