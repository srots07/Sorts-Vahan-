import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rate-limit";

const FeedbackSchema = z.object({
  category: z.enum(["Bug", "Feature Idea", "Price Data Wrong", "General", "Estimate Pulse"]).default("General"),
  message: z.string().trim().min(1).max(1000),
  email: z.string().trim().email().optional().or(z.literal("")),
  context: z.string().trim().max(200).optional(),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = await checkRateLimit({ key: `feedback:${ip}`, limit: 10, windowSec: 3600 });
  if (!rl.ok) {
    return rateLimitResponse(rl.retryAfterSec, "Too many feedback submissions. Please try again later.");
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = FeedbackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid feedback input" }, { status: 400 });
  }

  console.info("[feedback]", {
    category: parsed.data.category,
    message: parsed.data.message,
    hasEmail: !!parsed.data.email,
    context: parsed.data.context ?? null,
    at: new Date().toISOString(),
  });

  return NextResponse.json({ ok: true });
}
