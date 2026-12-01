/**
 * Browser side of staff media uploads (see /api/admin/upload). Safe for client components: no secrets here.
 *
 * With cloud storage configured the file goes straight from the browser to Supabase through a one-time signed URL,
 * so size is not limited by the 4.5 MB request cap on Vercel functions; the server then checks the stored bytes.
 * Without cloud storage (local development) it falls back to sending the file through our server.
 */
export type UploadedMedia = { url: string; kind: "image" | "video" };

async function postJson(body: unknown) {
  const res = await fetch("/api/admin/upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { res, data };
}

async function uploadThroughServer(file: File): Promise<UploadedMedia> {
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Upload failed (${res.status})`);
  return data as UploadedMedia;
}

/** Uploads one file and returns its public URL. Throws an Error with a message fit to show the user. */
export async function uploadMedia(file: File): Promise<UploadedMedia> {
  const sign = await postJson({ action: "sign", fileName: file.name, size: file.size, type: file.type });
  if (sign.res.status === 501 && sign.data.fallback === "multipart") return uploadThroughServer(file);
  if (!sign.res.ok) throw new Error(sign.data.error || `Upload failed (${sign.res.status})`);

  const put = await fetch(sign.data.uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": sign.data.contentType, "x-upsert": "false" },
    body: file,
  });
  if (!put.ok) {
    const detail = await put.json().catch(() => ({}));
    throw new Error(detail.message || detail.error || `Upload to storage failed (${put.status})`);
  }

  const done = await postJson({ action: "complete", path: sign.data.path });
  if (!done.res.ok) throw new Error(done.data.error || `Upload check failed (${done.res.status})`);
  return done.data as UploadedMedia;
}
