/**
 * Elasticsearch over its REST API (no client library). Server-only; optional: check `env.elasticsearchEnabled` first.
 * Nothing in the app calls it yet.
 */
import { env } from "@/lib/env";

export async function elasticsearch<T = unknown>(method: "GET" | "POST" | "PUT" | "DELETE", path: string, body?: unknown): Promise<T> {
  if (!env.elasticsearchEnabled) throw new Error("Elasticsearch is not configured (ELASTICSEARCH_URL, ELASTICSEARCH_API_KEY)");
  const res = await fetch(`${env.ELASTICSEARCH_URL!.replace(/\/$/, "")}/${path.replace(/^\//, "")}`, {
    method,
    headers: { Authorization: `ApiKey ${env.ELASTICSEARCH_API_KEY!}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Elasticsearch ${res.status}`);
  return (await res.json()) as T;
}
