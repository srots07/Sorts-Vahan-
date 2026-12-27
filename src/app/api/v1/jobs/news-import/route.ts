import { NextRequest, NextResponse } from "next/server";
import { checkJobAuth } from "@/lib/job-auth";
import { importNews } from "@/modules/news/import-news";

export const maxDuration = 120;

/**
 * /api/v1/jobs/news-import — run daily by Vercel Cron (vercel.json). Saves new stories from the feeds in
 * src/modules/news/feeds.ts as drafts for staff to review. Needs `Authorization: Bearer $CRON_SECRET` (or $JOB_SECRET).
 */
export async function POST(req: NextRequest) {
  const denied = checkJobAuth(req);
  if (denied) return NextResponse.json({ error: denied.error }, { status: denied.status });
  const result = await importNews();
  const ok = result.feeds.some((f) => !f.error);
  return NextResponse.json({ ok, ...result }, { status: ok ? 200 : 502 });
}

// Vercel Cron calls jobs with GET.
export const GET = POST;
