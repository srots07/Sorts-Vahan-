import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import type { z } from "zod";
import { env } from "@/lib/env";
import { checkRateLimit } from "@/lib/rate-limit";

/* ------------------------------------------------------------------ */
/* Cache + rate-limit stores: in-memory by default, Upstash Redis REST  */
/* when UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN are set.      */
/* ------------------------------------------------------------------ */

interface KvStore {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttlSec: number): Promise<void>;
  incr(key: string, ttlSec: number): Promise<number>;
}

class MemoryStore implements KvStore {
  private map = new Map<string, { v: string; exp: number }>();
  private sweep() {
    if (this.map.size < 5000) return;
    const now = Date.now();
    for (const [k, e] of this.map) if (e.exp < now) this.map.delete(k);
    while (this.map.size > 4000) this.map.delete(this.map.keys().next().value!);
  }
  async get(key: string) {
    const e = this.map.get(key);
    if (!e || e.exp < Date.now()) return null;
    return e.v;
  }
  async set(key: string, v: string, ttlSec: number) {
    this.sweep();
    this.map.set(key, { v, exp: Date.now() + ttlSec * 1000 });
  }
  async incr(key: string, ttlSec: number) {
    const e = this.map.get(key);
    const now = Date.now();
    if (!e || e.exp < now) {
      this.map.set(key, { v: "1", exp: now + ttlSec * 1000 });
      return 1;
    }
    e.v = String(Number(e.v) + 1);
    return Number(e.v);
  }
}

class UpstashStore implements KvStore {
  constructor(private url: string, private token: string) {}
  private async cmd(...args: (string | number)[]) {
    const res = await fetch(this.url, { method: "POST", headers: { Authorization: `Bearer ${this.token}` }, body: JSON.stringify(args), cache: "no-store" });
    if (!res.ok) throw new Error(`Upstash ${res.status}`);
    return ((await res.json()) as { result: unknown }).result;
  }
  async get(key: string) {
    return (await this.cmd("GET", key)) as string | null;
  }
  async set(key: string, v: string, ttlSec: number) {
    await this.cmd("SET", key, v, "EX", ttlSec);
  }
  /** INCR + EXPIRE NX in one atomic transaction, so a counter can never be left without an expiry. */
  async incr(key: string, ttlSec: number) {
    const res = await fetch(`${this.url.replace(/\/$/, "")}/multi-exec`, {
      method: "POST",
      headers: { Authorization: `Bearer ${this.token}` },
      body: JSON.stringify([["INCR", key], ["EXPIRE", key, ttlSec, "NX"]]),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Upstash ${res.status}`);
    const [count] = (await res.json()) as { result?: unknown; error?: string }[];
    if (!count || count.error) throw new Error(`Upstash ${count?.error ?? "no result"}`);
    return Number(count.result);
  }
}

const globalStore = globalThis as unknown as { __svKv?: KvStore };
export function kv(): KvStore {
  if (!globalStore.__svKv) {
    globalStore.__svKv = env.upstashEnabled ? new UpstashStore(env.UPSTASH_REDIS_REST_URL!, env.UPSTASH_REDIS_REST_TOKEN!) : new MemoryStore();
  }
  return globalStore.__svKv;
}

export const hashKey = (...parts: unknown[]) => createHash("sha256").update(JSON.stringify(parts)).digest("hex").slice(0, 40);

/* ------------------------------------------------------------------ */
/* Request helpers                                                     */
/* ------------------------------------------------------------------ */

export function clientIp(req: NextRequest) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
}

/**
 * Fixed-window limiter. Returns a 429 response when over the limit, else null.
 * Delegates to the shared limiter in `src/lib/rate-limit.ts` (Upstash Redis, then Postgres),
 * so there is one counting implementation for the whole app.
 */
export async function rateLimit(req: NextRequest, bucket: string, limit: number, windowSec = 60): Promise<NextResponse | null> {
  try {
    const r = await checkRateLimit({ key: `route:${bucket}:${clientIp(req)}`, limit, windowSec });
    if (!r.ok) {
      return json({ error: "Too many requests. Please slow down." }, 429, {
        "Retry-After": String(Math.max(1, Math.ceil(r.retryAfterSec))),
      });
    }
  } catch (e) {
    // Limiter unavailable (Redis and the DB fallback both failed) → fail closed, so an outage cannot be used to
    // bypass the limit. The pricing endpoints need the same database, so they would be failing anyway.
    console.error("[rate-limit] limiter unavailable, rejecting request", e);
    return json({ error: "Service temporarily unavailable. Please try again shortly." }, 503, { "Retry-After": "30" });
  }
  return null;
}

/** JSON response that serialises bigint safely. */
export function json(data: unknown, status = 200, headers: Record<string, string> = {}) {
  return new NextResponse(JSON.stringify(data, (_, v) => (typeof v === "bigint" ? Number(v) : v)), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

export function zodError(err: z.ZodError) {
  const i = err.issues[0];
  return json({ error: `${i?.path.join(".") || "body"}: ${i?.message}` }, 400);
}
