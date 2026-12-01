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

/** Other names browsers use for the same types. */
const TYPE_ALIASES: Record<string, string> = {
  "image/jpg": "image/jpeg",
  "image/pjpeg": "image/jpeg",
  "image/x-png": "image/png",
  "video/x-m4v": "video/mp4",
  "video/m4v": "video/mp4",
  "application/mp4": "video/mp4",
};
const EXT_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  jfif: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
  svg: "image/svg+xml",
  mp4: "video/mp4",
  m4v: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  qt: "video/quicktime",
};

/**
 * The upload type to use for a file, from the browser's declared type, else its file name (browsers often send an
 * empty or non-standard type, e.g. for .avif or .m4v). Only a first guess: the bytes decide after upload.
 */
export function resolveUploadType(declared: string, fileName: string): string | null {
  const t = declared.trim().toLowerCase();
  if (UPLOAD_TYPES[t]) return t;
  if (TYPE_ALIASES[t]) return TYPE_ALIASES[t];
  const ext = /\.([a-z0-9]+)$/.exec(fileName.toLowerCase())?.[1];
  return (ext && EXT_TYPES[ext]) || null;
}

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

const safeBase = (fileName: string) => fileName.replace(/\.[^.]*$/, "").replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 40) || "media";

/** content/<uuid>-<safe name><ext>: unguessable until we hand out the URL, and only ever under content/. */
export function newContentPath(fileName: string, ext: string): string {
  return `content/${randomUUID()}-${safeBase(fileName)}${ext}`;
}

/**
 * staging/<uuid>-<safe name>: where the browser uploads before the server has checked the bytes. Checked files move
 * to content/ with the extension of their real type; anything left here is deleted by the daily cleanup.
 */
export function newStagingPath(fileName: string): string {
  return `staging/${randomUUID()}-${safeBase(fileName)}`;
}

const STAGING_PATH = /^staging\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-[a-zA-Z0-9_-]{1,40}$/;

/** Only staging paths this server could have issued are accepted back from the browser. */
export const isStagingPath = (p: unknown): p is string => typeof p === "string" && STAGING_PATH.test(p);

/** content/<uuid>-<name><ext> for a checked staging/<uuid>-<name> upload. */
export const contentPathFor = (stagingPath: string, ext: string) => `${stagingPath.replace(/^staging\//, "content/")}${ext}`;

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

/** Size, stored Content-Type and the first bytes of an object (public bucket: no key needed). null when missing. */
export async function readObjectHead(
  cfg: StorageConfig,
  objectPath: string,
  bytes = 65536,
): Promise<{ size: number; head: Buffer; contentType: string } | null> {
  const url = publicObjectUrl(cfg, objectPath);
  const res = await fetch(url, { headers: { Range: `bytes=0-${bytes - 1}` }, cache: "no-store" });
  if (res.status === 404 || res.status === 400) return null;
  if (!res.ok) throw new Error(`storage read failed (${res.status})`);
  const total = Number(res.headers.get("content-range")?.split("/")[1] ?? res.headers.get("content-length") ?? NaN);
  const head = Buffer.from(await res.arrayBuffer()).subarray(0, bytes);
  const contentType = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  return { size: Number.isFinite(total) ? total : head.length, head, contentType };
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

/** Moves an object inside the bucket (keeps its stored Content-Type). */
export async function moveObject(cfg: StorageConfig, from: string, to: string): Promise<void> {
  const res = await fetch(`${cfg.base}/object/move`, {
    method: "POST",
    headers: { ...storageHeaders(cfg), "Content-Type": "application/json" },
    body: JSON.stringify({ bucketId: cfg.bucket, sourceKey: from, destinationKey: to }),
  });
  if (!res.ok) throw new Error(`storage move failed (${res.status}): ${await res.text().catch(() => "")}`);
}

/** Deletes staging/ uploads older than `maxAgeMs` that were never checked (the browser skipped "complete"). */
export async function cleanupStagingUploads(cfg: StorageConfig, maxAgeMs = 6 * 60 * 60 * 1000): Promise<number> {
  const cutoff = Date.now() - maxAgeMs;
  let removed = 0;
  for (let round = 0; round < 20; round++) {
    const res = await fetch(`${cfg.base}/object/list/${cfg.bucket}`, {
      method: "POST",
      headers: { ...storageHeaders(cfg), "Content-Type": "application/json" },
      body: JSON.stringify({ prefix: "staging/", limit: 1000, offset: 0, sortBy: { column: "created_at", order: "asc" } }),
    });
    if (!res.ok) throw new Error(`storage list failed (${res.status})`);
    const items = (await res.json()) as { name: string; id?: string | null; created_at?: string | null }[];
    const old = items.filter((i) => i.id && i.created_at && Date.parse(i.created_at) < cutoff).map((i) => `staging/${i.name}`);
    if (old.length === 0) break;
    const del = await fetch(`${cfg.base}/object/${cfg.bucket}`, {
      method: "DELETE",
      headers: { ...storageHeaders(cfg), "Content-Type": "application/json" },
      body: JSON.stringify({ prefixes: old }),
    });
    if (!del.ok) throw new Error(`storage delete failed (${del.status})`);
    removed += old.length;
    if (old.length < items.length) break; // the rest are newer than the cutoff
  }
  return removed;
}

/** Server-side upload of a small buffer (multipart uploads, avatars). */
export async function putObject(cfg: StorageConfig, objectPath: string, body: Buffer, contentType: string): Promise<Response> {
  return fetch(`${cfg.base}/object/${cfg.bucket}/${objectPath}`, {
    method: "POST",
    headers: { ...storageHeaders(cfg), "Content-Type": contentType, "x-upsert": "true" },
    body: new Uint8Array(body),
  });
}
