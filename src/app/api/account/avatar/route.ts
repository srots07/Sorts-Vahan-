import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { env } from "@/lib/env";
import { validateAvatarFile } from "@/lib/customer-account";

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

  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(
      { error: "Avatar storage is not configured on this environment (set SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY)." },
      { status: 503 },
    );
  }

  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : file.type === "image/avif" ? "avif" : "jpg";
  const objectPath = `avatars/${session.userId}-${Date.now()}.${ext}`;
  const bucket = env.SUPABASE_STORAGE_BUCKET || "avatars";
  const uploadUrl = `${env.SUPABASE_URL.replace(/\/$/, "")}/storage/v1/object/${bucket}/${objectPath}`;

  const buffer = Buffer.from(await file.arrayBuffer());
  const uploadRes = await fetch(uploadUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      "Content-Type": file.type,
      "x-upsert": "true",
    },
    body: buffer,
  });

  if (!uploadRes.ok) {
    const txt = await uploadRes.text().catch(() => "");
    console.error("[avatar:upload] Supabase error:", uploadRes.status, txt);
    return NextResponse.json({ error: "Failed to upload avatar to storage." }, { status: 502 });
  }

  const publicUrl = `${env.SUPABASE_URL.replace(/\/$/, "")}/storage/v1/object/public/${bucket}/${objectPath}`;
  await prisma.user.update({
    where: { id: session.userId },
    data: { avatarUrl: publicUrl },
  });

  return NextResponse.json({ ok: true, avatarUrl: publicUrl });
}

