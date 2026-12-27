import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/rbac";
import { errorResponse } from "@/lib/http-error";
import { importNews } from "@/modules/news/import-news";

export const maxDuration = 120;

/** "Import latest" button: runs the daily news import now. New stories are saved as drafts. */
export async function POST() {
  try {
    const session = await requirePermission("content.manage");
    const result = await importNews(session.userId);
    if (result.feeds.every((f) => f.error)) return NextResponse.json({ error: "No news feed could be read. Try again later." }, { status: 502 });
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return errorResponse(err);
  }
}
