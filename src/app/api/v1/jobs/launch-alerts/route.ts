import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";
import { sendDueLaunchAlerts } from "@/lib/launch-alerts";

export const maxDuration = 300;

/**
 * POST /api/v1/jobs/launch-alerts — run hourly. Emails "notify me" subscribers once their model is LAUNCHED.
 * Needs `Authorization: Bearer $JOB_SECRET` and RESEND_API_KEY to actually send. Disabled when JOB_SECRET is not set.
 */
export async function POST(req: NextRequest) {
  const secret = env.JOB_SECRET;
  if (!secret) return NextResponse.json({ error: "Jobs are disabled (JOB_SECRET not set)" }, { status: 503 });
  const given = Buffer.from(req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "");
  const want = Buffer.from(secret);
  if (given.length !== want.length || !timingSafeEqual(given, want)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ ok: true, ...(await sendDueLaunchAlerts()) });
}
