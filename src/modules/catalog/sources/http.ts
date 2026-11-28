/**
 * Outbound HTTP for catalogue sources: timeout, token-bucket rate limit per source, and retries with
 * exponential backoff on 429 / 5xx / network errors (honours Retry-After). No secrets are logged.
 */
export class TokenBucket {
  private tokens: number;
  private last = Date.now();
  constructor(
    private readonly capacity: number,
    private readonly refillPerMs: number,
  ) {
    this.tokens = capacity;
  }
  /** e.g. perMinute(60) for "60 requests per minute". Starts at a burst of 1 to stay well-behaved. */
  static perMinute(n: number, burst = 1) {
    const b = new TokenBucket(burst, n / 60_000);
    return b;
  }
  async take(sleep: (ms: number) => Promise<void> = defaultSleep): Promise<void> {
    for (;;) {
      const now = Date.now();
      this.tokens = Math.min(this.capacity, this.tokens + (now - this.last) * this.refillPerMs);
      this.last = now;
      if (this.tokens >= 1) {
        this.tokens -= 1;
        return;
      }
      await sleep(Math.ceil((1 - this.tokens) / this.refillPerMs));
    }
  }
}

const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export class SourceHttpError extends Error {
  constructor(
    message: string,
    readonly status: number | null,
    readonly url: string,
  ) {
    super(message);
  }
}

export type FetchJsonOptions = {
  bucket?: TokenBucket;
  headers?: Record<string, string>;
  timeoutMs?: number;
  retries?: number;
  /** Injected in tests. */
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
};

const RETRYABLE = new Set([429, 500, 502, 503, 504]);

/** Retry-After as seconds or an HTTP date → milliseconds (capped at 2 minutes). */
export function retryAfterMs(value: string | null, fallback: number): number {
  if (!value) return fallback;
  const secs = Number(value);
  const ms = Number.isFinite(secs) ? secs * 1000 : new Date(value).getTime() - Date.now();
  return Number.isFinite(ms) && ms > 0 ? Math.min(ms, 120_000) : fallback;
}

export async function fetchJson<T>(url: string, opts: FetchJsonOptions = {}): Promise<T> {
  const { bucket, headers = {}, timeoutMs = 15_000, retries = 3, fetchImpl = fetch, sleep = defaultSleep } = opts;
  let attempt = 0;
  for (;;) {
    await bucket?.take(sleep);
    let res: Response | null = null;
    try {
      res = await fetchImpl(url, { headers: { Accept: "application/json", "User-Agent": "SortsVahan-catalog/1.0", ...headers }, signal: AbortSignal.timeout(timeoutMs) });
    } catch (e) {
      if (attempt >= retries) throw new SourceHttpError(`Network error: ${(e as Error).message}`, null, url);
    }
    if (res) {
      if (res.ok) return (await res.json()) as T;
      if (!RETRYABLE.has(res.status) || attempt >= retries) throw new SourceHttpError(`HTTP ${res.status}`, res.status, url);
    }
    const backoff = 1000 * 2 ** attempt;
    await sleep(res?.status === 429 ? retryAfterMs(res.headers.get("retry-after"), Math.max(backoff, 60_000)) : backoff);
    attempt++;
  }
}
