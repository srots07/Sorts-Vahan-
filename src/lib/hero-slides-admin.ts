import { NextResponse } from "next/server";

/** Permission needed to manage the home hero slides (banners are content). */
export const HERO_PERMISSION = "content.manage";

/** 400 response naming the first zod issue. */
export function zodError(error: { issues: Array<{ path: PropertyKey[]; message: string }> }) {
  const issue = error.issues[0];
  return NextResponse.json({ error: `${issue?.path.map(String).join(".") || "slide"}: ${issue?.message}` }, { status: 400 });
}
