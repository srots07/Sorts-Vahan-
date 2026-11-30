import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { env } from "@/lib/env";
import { requireStaffSession } from "@/lib/rbac";
import { recordAudit } from "@/lib/audit";
import { errorResponse } from "@/lib/http-error";
import { detectMediaType, isSafeSvg } from "@/lib/media-sniff";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_VIDEO_BYTES = 100 * 1024 * 1024;

/**
 * POST multipart { file } — staff media upload (article covers/videos, ad images, brand logos).
 * The file type is decided from the file's own bytes, never from its name or the browser's claim, and the
 * extension comes from that type: a file called "x.html" can never be stored as a page on our domain.
 * SVGs are accepted only without scripts, event handlers or embedded content.
 */
export async function POST(req: NextRequest) {
  try {
    const { session, permissions } = await requireStaffSession();
    if (!permissions.has("content.manage") && !permissions.has("ads.manage") && !permissions.has("vehicles.edit")) {
      return NextResponse.json({ error: "Forbidden: missing media upload permission" }, { status: 403 });
    }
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
    if (!detected) {
      return NextResponse.json(
        { error: "Unsupported file. Upload a JPG, PNG, WebP, AVIF or SVG image, or an MP4, WebM or MOV video." },
        { status: 400 },
      );
    }
    if (detected.kind === "image" && file.size > MAX_IMAGE_BYTES) {
      return NextResponse.json({ error: "Image must be 10 MB or smaller." }, { status: 400 });
    }
    if (detected.mime === "image/svg+xml" && !isSafeSvg(buffer.toString("utf8"))) {
      return NextResponse.json({ error: "This SVG contains scripts or embedded content and can't be used. Export it as a plain SVG or PNG." }, { status: 400 });
    }

    const safeBase = path.parse(file.name).name.replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 40) || "media";
    const fileName = `${Date.now()}-${safeBase}${detected.ext}`;
    let url: string;

    if (env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY) {
      const bucket = env.SUPABASE_STORAGE_BUCKET || "media";
      const objectPath = `content/${fileName}`;
      const res = await fetch(`${env.SUPABASE_URL.replace(/\/$/, "")}/storage/v1/object/${bucket}/${objectPath}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, "Content-Type": detected.mime, "x-upsert": "true" },
        body: buffer,
      });
      if (!res.ok) {
        console.error("[upload] storage error", res.status, await res.text().catch(() => ""));
        return NextResponse.json({ error: "Cloud storage upload failed." }, { status: 502 });
      }
      url = `${env.SUPABASE_URL.replace(/\/$/, "")}/storage/v1/object/public/${bucket}/${objectPath}`;
    } else if (env.NODE_ENV !== "production") {
      // Development only: production servers usually can't write to (or serve new files from) public/.
      const dir = path.join(process.cwd(), "public", "uploads", "content");
      await mkdir(dir, { recursive: true });
      await writeFile(path.join(dir, fileName), buffer);
      url = `/uploads/content/${fileName}`;
    } else {
      return NextResponse.json(
        { error: "File uploads need cloud storage. Set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and SUPABASE_STORAGE_BUCKET, or paste an image URL instead." },
        { status: 503 },
      );
    }

    await recordAudit({ userId: session.userId, action: "UPLOAD_MEDIA", entity: "Media", entityId: fileName, newValue: { url, type: detected.mime, bytes: file.size }, req });
    return NextResponse.json({ ok: true, url, kind: detected.kind });
  } catch (err) {
    return errorResponse(err);
  }
}
