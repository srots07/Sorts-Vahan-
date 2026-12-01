import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { env } from "@/lib/env";
import { requireStaffSession } from "@/lib/rbac";
import { recordAudit } from "@/lib/audit";
import { errorResponse } from "@/lib/http-error";
import { detectMediaType, isSafeSvg } from "@/lib/media-sniff";
import {
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
  UPLOAD_TYPES,
  createSignedUpload,
  deleteObject,
  isContentPath,
  newContentPath,
  publicObjectUrl,
  putObject,
  readObjectHead,
  readObjectText,
  storageConfig,
} from "@/lib/storage";

/**
 * Staff media upload (article covers/videos, ad images, brand logos). Two ways in:
 *
 * 1. Direct to cloud storage (production; any size up to the limits):
 *    POST JSON { action: "sign", fileName, size, type } → { uploadUrl, path, contentType }
 *    browser PUTs the file to uploadUrl (Supabase), then
 *    POST JSON { action: "complete", path } → { url, kind }. The stored bytes are checked; failures are deleted.
 *    Needed on Vercel, which caps a request body at 4.5 MB.
 * 2. POST multipart { file } through this server: small files, and local development without cloud storage.
 *
 * Either way the type is decided from the file's own bytes, never from its name or the browser's claim, and the
 * extension comes from that type: a file called "x.html" can never be stored as a page. SVGs are accepted only
 * without scripts, event handlers or embedded content.
 */

const UNSUPPORTED = "Unsupported file. Upload a JPG, PNG, WebP, AVIF or SVG image, or an MP4, WebM or MOV video.";
const NO_STORAGE =
  "File uploads need cloud storage. Set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and SUPABASE_STORAGE_BUCKET, or paste an image URL instead.";

const SignBody = z.object({
  action: z.literal("sign"),
  fileName: z.string().trim().min(1).max(200),
  size: z.number().int().positive(),
  type: z.string().trim().toLowerCase(),
});
const CompleteBody = z.object({ action: z.literal("complete"), path: z.string() });

const tooBig = (kind: "image" | "video", size: number) => size > (kind === "image" ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES);
const sizeError = (kind: "image" | "video") => (kind === "image" ? "Image must be 10 MB or smaller." : "Video must be 100 MB or smaller.");

async function requireUploader() {
  const { session, permissions } = await requireStaffSession();
  if (!permissions.has("content.manage") && !permissions.has("ads.manage") && !permissions.has("vehicles.edit")) {
    return { session, denied: NextResponse.json({ error: "Forbidden: missing media upload permission" }, { status: 403 }) };
  }
  return { session, denied: null };
}

export async function POST(req: NextRequest) {
  try {
    const { session, denied } = await requireUploader();
    if (denied) return denied;
    if ((req.headers.get("content-type") ?? "").includes("application/json")) {
      return await handleDirect(req, session.userId);
    }
    return await handleMultipart(req, session.userId);
  } catch (err) {
    return errorResponse(err);
  }
}

async function handleDirect(req: NextRequest, userId: string) {
  const body = await req.json();
  const cfg = storageConfig();
  if (!cfg) {
    // Local development without cloud storage: the client falls back to a multipart upload through this server.
    if (env.NODE_ENV !== "production") return NextResponse.json({ error: NO_STORAGE, fallback: "multipart" }, { status: 501 });
    return NextResponse.json({ error: NO_STORAGE }, { status: 503 });
  }

  if (body?.action === "sign") {
    const parsed = SignBody.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Select a file to upload." }, { status: 400 });
    const type = UPLOAD_TYPES[parsed.data.type];
    if (!type) return NextResponse.json({ error: UNSUPPORTED }, { status: 400 });
    if (tooBig(type.kind, parsed.data.size)) return NextResponse.json({ error: sizeError(type.kind) }, { status: 400 });
    const objectPath = newContentPath(parsed.data.fileName, type.ext);
    const uploadUrl = await createSignedUpload(cfg, objectPath);
    return NextResponse.json({ ok: true, uploadUrl, path: objectPath, contentType: parsed.data.type });
  }

  const parsed = CompleteBody.safeParse(body);
  if (!parsed.success || !isContentPath(parsed.data.path)) return NextResponse.json({ error: "Unknown upload." }, { status: 400 });
  const objectPath = parsed.data.path;

  const reject = async (error: string) => {
    await deleteObject(cfg, objectPath);
    return NextResponse.json({ error }, { status: 400 });
  };
  const stored = await readObjectHead(cfg, objectPath);
  if (!stored) return NextResponse.json({ error: "The upload didn't reach storage. Try again." }, { status: 400 });
  const detected = detectMediaType(stored.head);
  if (!detected) return reject(UNSUPPORTED);
  // The extension in the path came from the declared type; the bytes must agree with it.
  if (!objectPath.endsWith(detected.ext)) return reject(UNSUPPORTED);
  if (stored.size <= 0 || tooBig(detected.kind, stored.size)) return reject(sizeError(detected.kind));
  if (detected.mime === "image/svg+xml" && !isSafeSvg(await readObjectText(cfg, objectPath))) {
    return reject("This SVG contains scripts or embedded content and can't be used. Export it as a plain SVG or PNG.");
  }

  const url = publicObjectUrl(cfg, objectPath);
  await recordAudit({ userId, action: "UPLOAD_MEDIA", entity: "Media", entityId: objectPath, newValue: { url, type: detected.mime, bytes: stored.size }, req });
  return NextResponse.json({ ok: true, url, kind: detected.kind });
}

async function handleMultipart(req: NextRequest, userId: string) {
  const fd = await req.formData().catch(() => null);
  const file = fd?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Select a file to upload." }, { status: 400 });
  }
  if (file.size <= 0 || file.size > MAX_VIDEO_BYTES) {
    return NextResponse.json({ error: "File must be 100 MB or smaller." }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const detected = detectMediaType(buffer);
  if (!detected) return NextResponse.json({ error: UNSUPPORTED }, { status: 400 });
  if (tooBig(detected.kind, file.size)) return NextResponse.json({ error: sizeError(detected.kind) }, { status: 400 });
  if (detected.mime === "image/svg+xml" && !isSafeSvg(buffer.toString("utf8"))) {
    return NextResponse.json({ error: "This SVG contains scripts or embedded content and can't be used. Export it as a plain SVG or PNG." }, { status: 400 });
  }

  const cfg = storageConfig();
  let url: string;
  let entityId: string;
  if (cfg) {
    const objectPath = newContentPath(file.name, detected.ext);
    const res = await putObject(cfg, objectPath, buffer, detected.mime);
    if (!res.ok) {
      console.error("[upload] storage error", res.status, await res.text().catch(() => ""));
      return NextResponse.json({ error: "Cloud storage upload failed." }, { status: 502 });
    }
    url = publicObjectUrl(cfg, objectPath);
    entityId = objectPath;
  } else if (env.NODE_ENV !== "production") {
    // Development only: production servers usually can't write to (or serve new files from) public/.
    const safeBase = path.parse(file.name).name.replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 40) || "media";
    const fileName = `${Date.now()}-${safeBase}${detected.ext}`;
    const dir = path.join(process.cwd(), "public", "uploads", "content");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, fileName), buffer);
    url = `/uploads/content/${fileName}`;
    entityId = fileName;
  } else {
    return NextResponse.json({ error: NO_STORAGE }, { status: 503 });
  }

  await recordAudit({ userId, action: "UPLOAD_MEDIA", entity: "Media", entityId, newValue: { url, type: detected.mime, bytes: file.size }, req });
  return NextResponse.json({ ok: true, url, kind: detected.kind });
}
