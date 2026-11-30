import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";

export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  retryAfterSec: number;
}

export function getClientIp(req?: NextRequest | Request | null): string {
  if (!req) return "unknown";
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim() || "unknown";
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}

function hashKey(raw: string): string {
  return createHash("sha256").update(raw).digest("hex").slice(0, 48);
}

export function formatRetryAfter(seconds: number): string {
  const s = Math.max(1, Math.ceil(seconds));
  if (s < 60) return `${s} second${s === 1 ? "" : "s"}`;
  const mins = Math.ceil(s / 60);
  return `${mins} minute${mins === 1 ? "" : "s"}`;
}

export function rateLimitResponse(retryAfterSec: number, message?: string): NextResponse {
  const waitText = formatRetryAfter(retryAfterSec);
  return NextResponse.json(
    {
      error: message ?? `Too many requests. Please try again in ${waitText}.`,
      retryAfterSec: Math.max(1, Math.ceil(retryAfterSec)),
    },
    {
      status: 429,
      headers: { "Retry-After": String(Math.max(1, Math.ceil(retryAfterSec))) },
    },
  );
}

async function checkUpstash(key: string, limit: number, windowSec: number): Promise<RateLimitResult> {
  const url = env.UPSTASH_REDIS_REST_URL!;
  const token = env.UPSTASH_REDIS_REST_TOKEN!;
  const call = async (...args: (string | number)[]) => {
    const res = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(args),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Upstash ${res.status}`);
    return ((await res.json()) as { result: unknown }).result;
  };

  const count = Number(await call("INCR", key));
  if (count === 1) {
    await call("EXPIRE", key, windowSec);
  }
  const ttl = Math.max(1, Number(await call("TTL", key)) || windowSec);
  return {
    ok: count <= limit,
    remaining: Math.max(0, limit - count),
    retryAfterSec: count <= limit ? 0 : ttl,
  };
}

async function checkDb(key: string, limit: number, windowSec: number): Promise<RateLimitResult> {
  const now = new Date();
  const nextReset = new Date(now.getTime() + windowSec * 1000);

  return prisma.$transaction(async (tx) => {
    const existing = await tx.rateLimit.findUnique({ where: { key } });
    if (!existing || existing.resetAt <= now) {
      await tx.rateLimit.upsert({
        where: { key },
        create: { key, count: 1, resetAt: nextReset },
        update: { count: 1, resetAt: nextReset },
      });
      return { ok: true, remaining: Math.max(0, limit - 1), retryAfterSec: 0 };
    }

    const updated = await tx.rateLimit.update({
      where: { key },
      data: { count: { increment: 1 } },
    });
    const retryAfterSec = Math.max(1, Math.ceil((updated.resetAt.getTime() - now.getTime()) / 1000));
    return {
      ok: updated.count <= limit,
      remaining: Math.max(0, limit - updated.count),
      retryAfterSec: updated.count <= limit ? 0 : retryAfterSec,
    };
  });
}

/**
 * Reusable rate limiter: uses Upstash Redis when configured, otherwise falls back to
 * the PostgreSQL `rate_limits` table so it works in dev and production without Redis.
 */
export async function checkRateLimit(opts: {
  key: string;
  limit: number;
  windowSec: number;
}): Promise<RateLimitResult> {
  const hashed = `rl:${hashKey(opts.key)}`;
  if (env.upstashEnabled) {
    try {
      return await checkUpstash(hashed, opts.limit, opts.windowSec);
    } catch {
      // Fall back to DB if Upstash is temporarily unreachable
    }
  }
  return checkDb(hashed, opts.limit, opts.windowSec);
}

