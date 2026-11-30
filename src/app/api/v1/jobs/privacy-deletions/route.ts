import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";
import { processDueDeletions } from "@/lib/privacy";

export const maxDuration = 300;

/**
 * POST /api/v1/jobs/privacy-deletions — daily DPDP job.
 * Erases every customer account whose 30-day deletion grace period has ended (the customer can cancel until then).
 * Call it once a day from any scheduler with `Authorization: Bearer $JOB_SECRET`. Disabled when JOB_SECRET is not set.
 */
export async function POST(req: NextRequest) {
  const secret = env.JOB_SECRET;
  if (!secret) return NextResponse.json({ error: "Jobs are disabled (JOB_SECRET not set)" }, { status: 503 });
  const given = Buffer.from(req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "");
  const want = Buffer.from(secret);
  if (given.length !== want.length || !timingSafeEqual(given, want)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await processDueDeletions();
  return NextResponse.json({ ok: true, ...result });
}
