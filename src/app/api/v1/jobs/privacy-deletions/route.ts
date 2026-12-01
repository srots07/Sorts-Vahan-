import { NextRequest, NextResponse } from "next/server";
import { checkJobAuth } from "@/lib/job-auth";
import { processDueDeletions } from "@/lib/privacy";

export const maxDuration = 300;

/**
 * /api/v1/jobs/privacy-deletions — daily DPDP job (vercel.json cron).
 * Erases every customer account whose 30-day deletion grace period has ended (the customer can cancel until then).
 * Needs `Authorization: Bearer $CRON_SECRET` (or $JOB_SECRET).
 */
export async function POST(req: NextRequest) {
  const denied = checkJobAuth(req);
  if (denied) return NextResponse.json({ error: denied.error }, { status: denied.status });

  const result = await processDueDeletions();
  return NextResponse.json({ ok: true, ...result });
}

// Vercel Cron calls jobs with GET.
export const GET = POST;
