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

/**
 * One atomic Upstash transaction (MULTI/EXEC). `EXPIRE … NX` only sets an expiry when the key has none, so it is
 * safe to send on every call: a key can never be left without an expiry (which would block a user forever).
 */
async function upstash(commands: (string | number)[][]): Promise<unknown[]> {
  const res = await fetch(`${env.UPSTASH_REDIS_REST_URL!.replace(/\/$/, "")}/multi-exec`, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.UPSTASH_REDIS_REST_TOKEN!}` },
    body: JSON.stringify(commands),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Upstash ${res.status}`);
  const out = (await res.json()) as { result?: unknown; error?: string }[];
  const failed = out.find((r) => r.error);
  if (failed) throw new Error(`Upstash ${failed.error}`);
  return out.map((r) => r.result);
}

function ttlOrWindow(ttl: unknown, windowSec: number): number {
  const n = Number(ttl);
  return n > 0 ? n : windowSec;
}

async function checkUpstash(key: string, limit: number, windowSec: number): Promise<RateLimitResult> {
  const [count, , ttl] = await upstash([["INCR", key], ["EXPIRE", key, windowSec, "NX"], ["TTL", key]]);
  const n = Number(count);
  return { ok: n <= limit, remaining: Math.max(0, limit - n), retryAfterSec: n <= limit ? 0 : ttlOrWindow(ttl, windowSec) };
}

async function peekUpstash(key: string, limit: number, windowSec: number): Promise<RateLimitResult> {
  const [count, ttl] = await upstash([["GET", key], ["TTL", key]]);
  const n = Number(count ?? 0);
  return { ok: n < limit, remaining: Math.max(0, limit - n), retryAfterSec: n < limit ? 0 : ttlOrWindow(ttl, windowSec) };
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

async function peekDb(key: string, limit: number): Promise<RateLimitResult> {
  const now = new Date();
  const row = await prisma.rateLimit.findUnique({ where: { key } });
  if (!row || row.resetAt <= now || row.count < limit) {
    return { ok: true, remaining: Math.max(0, limit - (row && row.resetAt > now ? row.count : 0)), retryAfterSec: 0 };
  }
  return { ok: false, remaining: 0, retryAfterSec: Math.max(1, Math.ceil((row.resetAt.getTime() - now.getTime()) / 1000)) };
}

type RateLimitOpts = { key: string; limit: number; windowSec: number };
const storageKey = (key: string) => `rl:${hashKey(key)}`;

/**
 * Reusable rate limiter: counts one hit and says whether the caller is still within the limit.
 * Uses Upstash Redis when configured, otherwise the PostgreSQL `rate_limits` table, so it works without Redis.
 */
export async function checkRateLimit(opts: RateLimitOpts): Promise<RateLimitResult> {
  const hashed = storageKey(opts.key);
  if (env.upstashEnabled) {
    try {
      return await checkUpstash(hashed, opts.limit, opts.windowSec);
    } catch {
      // Fall back to DB if Upstash is temporarily unreachable
    }
  }
  return checkDb(hashed, opts.limit, opts.windowSec);
}

/** Reads a counter without adding to it: ok=false once `limit` hits were recorded in the window. */
export async function peekRateLimit(opts: RateLimitOpts): Promise<RateLimitResult> {
  const hashed = storageKey(opts.key);
  if (env.upstashEnabled) {
    try {
      return await peekUpstash(hashed, opts.limit, opts.windowSec);
    } catch {
      // fall through
    }
  }
  return peekDb(hashed, opts.limit);
}

/** Clears a counter (e.g. failed sign-ins after a successful one). Best effort. */
export async function resetRateLimit(key: string): Promise<void> {
  const hashed = storageKey(key);
  if (env.upstashEnabled) {
    try {
      await upstash([["DEL", hashed]]);
    } catch {
      // ignore: the DB row is cleared below either way
    }
  }
  await prisma.rateLimit.deleteMany({ where: { key: hashed } }).catch(() => {});
}
