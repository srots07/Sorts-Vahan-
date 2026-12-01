import { NextRequest, NextResponse } from "next/server";
import { checkJobAuth } from "@/lib/job-auth";
import { processDueDeletions } from "@/lib/privacy";
import { cleanupStagingUploads, storageConfig } from "@/lib/storage";

export const maxDuration = 300;

/**
 * /api/v1/jobs/privacy-deletions — daily clean-up job (vercel.json cron).
 * - Erases every customer account whose 30-day deletion grace period has ended (DPDP; the customer can cancel until then).
 * - Deletes staff uploads that were never checked (left in staging/ because the browser skipped "complete").
 * Needs `Authorization: Bearer $CRON_SECRET` (or $JOB_SECRET).
 */
export async function POST(req: NextRequest) {
  const denied = checkJobAuth(req);
  if (denied) return NextResponse.json({ error: denied.error }, { status: denied.status });

  const result = await processDueDeletions();

  let stagingRemoved: number | null = null;
  let stagingError: string | undefined;
  const cfg = storageConfig();
  if (cfg) {
    try {
      stagingRemoved = await cleanupStagingUploads(cfg);
    } catch (err) {
      stagingError = err instanceof Error ? err.message : String(err);
      console.error("[jobs:privacy-deletions] staging cleanup failed:", stagingError);
    }
  }
  return NextResponse.json({ ok: true, ...result, stagingRemoved, ...(stagingError ? { stagingError } : {}) });
}

// Vercel Cron calls jobs with GET.
export const GET = POST;
