import { timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";

/**
 * Scheduled jobs (/api/v1/jobs/*) accept `Authorization: Bearer <secret>`, where the secret is
 *   - CRON_SECRET: Vercel Cron sends it automatically (as a GET request) when the variable is set, or
 *   - JOB_SECRET: for any other scheduler or a manual run (POST).
 * Jobs are disabled when neither is set.
 * @returns null when the request may run the job, otherwise the error to return.
 */
export function checkJobAuth(req: Request, secrets: Array<string | undefined> = [env.JOB_SECRET, env.CRON_SECRET]): { status: 401 | 503; error: string } | null {
  const configured = secrets.filter((s): s is string => Boolean(s));
  if (configured.length === 0) return { status: 503, error: "Jobs are disabled (set CRON_SECRET or JOB_SECRET)" };
  const given = Buffer.from(req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "");
  const ok = configured.some((s) => {
    const want = Buffer.from(s);
    return given.length === want.length && timingSafeEqual(given, want);
  });
  return ok ? null : { status: 401, error: "Unauthorized" };
}
