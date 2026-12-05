import { NextRequest, NextResponse } from "next/server";
import { sendOtp, verifyOtp } from "@/lib/otp";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rate-limit";

/** POST { action: "send", phone } | { action: "verify", phone, code } */
export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const ipLimit = await checkRateLimit({ key: `phone-otp:ip:${ip}`, limit: 20, windowSec: 600 });
  if (!ipLimit.ok) return rateLimitResponse(ipLimit.retryAfterSec);

  const body = (await req.json().catch(() => null)) as { action?: string; phone?: string; code?: string } | null;
  const phone = String(body?.phone ?? "").trim();

  if (body?.action === "send") {
    const r = await sendOtp(phone);
    return r.ok ? NextResponse.json({ ok: true, devCode: r.devCode }) : NextResponse.json({ error: r.error }, { status: r.status });
  }
  if (body?.action === "verify") {
    const r = await verifyOtp(phone, String(body.code ?? "").trim());
    return r.ok ? NextResponse.json({ ok: true, token: r.token }) : NextResponse.json({ error: r.error }, { status: r.status });
  }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
