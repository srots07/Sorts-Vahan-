import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { validateAvatarFile } from "@/lib/customer-account";
import { publicObjectUrl, putObject, storageConfig } from "@/lib/storage";
import { detectMediaType } from "@/lib/media-sniff";

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await req.formData().catch(() => null);
  const file = formData?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Please select an image file." }, { status: 400 });
  }

  const check = validateAvatarFile({ size: file.size, type: file.type });
  if (!check.ok) {
    return NextResponse.json({ error: check.error }, { status: 400 });
  }

  const cfg = storageConfig();
  if (!cfg) {
    return NextResponse.json(
      { error: "Avatar storage is not configured on this environment (set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and SUPABASE_STORAGE_BUCKET)." },
      { status: 503 },
    );
  }

  // Decide the type from the file's bytes (the browser's claim can be faked); photos only, no SVG.
  const buffer = Buffer.from(await file.arrayBuffer());
  const detected = detectMediaType(buffer);
  if (!detected || detected.kind !== "image" || detected.mime === "image/svg+xml") {
    return NextResponse.json({ error: "Please upload a JPG, PNG, WebP or AVIF photo." }, { status: 400 });
  }
  const objectPath = `avatars/${session.userId}-${Date.now()}${detected.ext}`;
  const uploadRes = await putObject(cfg, objectPath, buffer, detected.mime);

  if (!uploadRes.ok) {
    const txt = await uploadRes.text().catch(() => "");
    console.error("[avatar:upload] Supabase error:", uploadRes.status, txt);
    return NextResponse.json({ error: "Failed to upload avatar to storage." }, { status: 502 });
  }

  const publicUrl = publicObjectUrl(cfg, objectPath);
  await prisma.user.update({
    where: { id: session.userId },
    data: { avatarUrl: publicUrl },
  });

  return NextResponse.json({ ok: true, avatarUrl: publicUrl });
}

