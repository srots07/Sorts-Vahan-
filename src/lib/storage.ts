/**
 * Supabase Storage (files only; the database stays on Neon). Server-side helpers: never import from client code,
 * the service key must not reach the browser.
 *
 * Large files don't pass through our server (Vercel caps a request body at 4.5 MB): the server issues a one-time
 * signed upload URL, the browser PUTs the file straight to Supabase, then the server checks the stored bytes
 * (type, size, SVG safety) and deletes anything that fails. See /api/admin/upload.
 */
import { randomUUID } from "node:crypto";
import { env } from "@/lib/env";

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 100 * 1024 * 1024;

/** Types staff may upload, by declared MIME type. The real type is checked from the bytes after upload. */
export const UPLOAD_TYPES: Record<string, { ext: string; kind: "image" | "video" }> = {
  "image/jpeg": { ext: ".jpg", kind: "image" },
  "image/png": { ext: ".png", kind: "image" },
  "image/webp": { ext: ".webp", kind: "image" },
  "image/avif": { ext: ".avif", kind: "image" },
  "image/svg+xml": { ext: ".svg", kind: "image" },
  "video/mp4": { ext: ".mp4", kind: "video" },
  "video/webm": { ext: ".webm", kind: "video" },
  "video/quicktime": { ext: ".mov", kind: "video" },
};

export type StorageConfig = { base: string; bucket: string; key: string };

/** null when Supabase Storage is not configured (all three variables are needed). */
export function storageConfig(): StorageConfig | null {
  if (!env.supabaseStorageEnabled) return null;
  return {
    base: `${env.SUPABASE_URL!.replace(/\/$/, "")}/storage/v1`,
    bucket: env.SUPABASE_STORAGE_BUCKET!,
    key: env.SUPABASE_SERVICE_ROLE_KEY!,
  };
}

/** Same headers supabase-js sends: works with the legacy service_role JWT and with the newer secret keys. */
export const storageHeaders = (cfg: StorageConfig) => ({ apikey: cfg.key, Authorization: `Bearer ${cfg.key}` });

export const publicObjectUrl = (cfg: StorageConfig, objectPath: string) => `${cfg.base}/object/public/${cfg.bucket}/${objectPath}`;

/** content/<uuid>-<safe name><ext>: unguessable until we hand out the URL, and only ever under content/. */
export function newContentPath(fileName: string, ext: string): string {
  const base = fileName.replace(/\.[^.]*$/, "").replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 40) || "media";
  return `content/${randomUUID()}-${base}${ext}`;
}

const CONTENT_PATH = /^content\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-[a-zA-Z0-9_-]{1,40}\.(jpg|png|webp|avif|svg|mp4|webm|mov)$/;

/** Only paths this server could have issued are accepted back from the browser. */
export const isContentPath = (p: unknown): p is string => typeof p === "string" && CONTENT_PATH.test(p);

/** A one-time URL the browser can PUT one file to (valid ~2 hours). */
export async function createSignedUpload(cfg: StorageConfig, objectPath: string): Promise<string> {
  const res = await fetch(`${cfg.base}/object/upload/sign/${cfg.bucket}/${objectPath}`, {
    method: "POST",
    headers: storageHeaders(cfg),
  });
  const data = (await res.json().catch(() => ({}))) as { url?: string; message?: string; error?: string };
  if (!res.ok || !data.url) throw new Error(`signed upload URL failed (${res.status}): ${data.message || data.error || "no url"}`);
  return `${cfg.base}${data.url}`;
}

/** Size and the first bytes of a stored object (public bucket: no key needed). null when it doesn't exist. */
export async function readObjectHead(cfg: StorageConfig, objectPath: string, bytes = 65536): Promise<{ size: number; head: Buffer } | null> {
  const url = publicObjectUrl(cfg, objectPath);
  const res = await fetch(url, { headers: { Range: `bytes=0-${bytes - 1}` }, cache: "no-store" });
  if (res.status === 404 || res.status === 400) return null;
  if (!res.ok) throw new Error(`storage read failed (${res.status})`);
  const total = Number(res.headers.get("content-range")?.split("/")[1] ?? res.headers.get("content-length") ?? NaN);
  const head = Buffer.from(await res.arrayBuffer()).subarray(0, bytes);
  return { size: Number.isFinite(total) ? total : head.length, head };
}

/** Whole object as text (for SVG checks; SVGs are small). */
export async function readObjectText(cfg: StorageConfig, objectPath: string): Promise<string> {
  const res = await fetch(publicObjectUrl(cfg, objectPath), { cache: "no-store" });
  if (!res.ok) throw new Error(`storage read failed (${res.status})`);
  return res.text();
}

export async function deleteObject(cfg: StorageConfig, objectPath: string): Promise<void> {
  await fetch(`${cfg.base}/object/${cfg.bucket}`, {
    method: "DELETE",
    headers: { ...storageHeaders(cfg), "Content-Type": "application/json" },
    body: JSON.stringify({ prefixes: [objectPath] }),
  }).catch(() => undefined);
}

/** Server-side upload of a small buffer (multipart uploads, avatars). */
export async function putObject(cfg: StorageConfig, objectPath: string, body: Buffer, contentType: string): Promise<Response> {
  return fetch(`${cfg.base}/object/${cfg.bucket}/${objectPath}`, {
    method: "POST",
    headers: { ...storageHeaders(cfg), "Content-Type": contentType, "x-upsert": "true" },
    body: new Uint8Array(body),
  });
}
