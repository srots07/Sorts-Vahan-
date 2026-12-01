import { NextRequest, NextResponse } from "next/server";
import { checkJobAuth } from "@/lib/job-auth";
import { sendDueLaunchAlerts } from "@/lib/launch-alerts";

export const maxDuration = 300;

/**
 * /api/v1/jobs/launch-alerts — run by Vercel Cron (vercel.json: daily on Hobby, hourly on Pro). Emails "notify me" subscribers once their model is
 * LAUNCHED. Needs `Authorization: Bearer $CRON_SECRET` (or $JOB_SECRET), and RESEND_API_KEY to actually send.
 */
export async function POST(req: NextRequest) {
  const denied = checkJobAuth(req);
  if (denied) return NextResponse.json({ error: denied.error }, { status: denied.status });
  return NextResponse.json({ ok: true, ...(await sendDueLaunchAlerts()) });
}

// Vercel Cron calls jobs with GET.
export const GET = POST;
