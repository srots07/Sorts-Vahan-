import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { errorResponse } from "@/lib/http-error";
import { SETTING_SCHEMAS, SETTINGS_TAG, type SettingKey } from "@/lib/settings";

/** PUT { key, value } — validated against the setting's schema, audit-logged. */
export async function PUT(req: NextRequest) {
  let session;
  try {
    session = await requirePermission("settings.manage");
  } catch (err) {
    return errorResponse(err);
  }

  const body = (await req.json().catch(() => null)) as { key?: string; value?: unknown } | null;
  const key = body?.key as SettingKey | undefined;
  if (!key || !(key in SETTING_SCHEMAS)) return NextResponse.json({ error: "Unknown setting" }, { status: 400 });

  const parsed = SETTING_SCHEMAS[key].safeParse(body?.value);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return NextResponse.json({ error: `${issue?.path.join(".") || key}: ${issue?.message}` }, { status: 400 });
  }

  const value = parsed.data as Prisma.InputJsonValue;
  await prisma.siteSetting.upsert({
    where: { key },
    create: { key, value, updatedBy: session.userId },
    update: { value, updatedBy: session.userId },
  });
  await prisma.auditLog.create({
    data: { userId: session.userId, action: "SETTINGS_UPDATE", entity: "SiteSetting", entityId: key, diff: value },
  });
  revalidateTag(SETTINGS_TAG, { expire: 0 });
  return NextResponse.json({ ok: true });
}
