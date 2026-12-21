/**
 * Cassandra (DataStax Astra DB). Server-only; optional: check `env.cassandraEnabled` first.
 * Nothing in the app calls it yet. The secure connect bundle is a file on disk and is never committed.
 */
import { Client } from "cassandra-driver";
import { env } from "@/lib/env";

const globalStore = globalThis as unknown as { __svCassandra?: Client };

export function cassandra(): Client {
  if (!env.cassandraEnabled) throw new Error("Cassandra is not configured (ASTRA_DB_SECURE_BUNDLE_PATH, ASTRA_DB_APPLICATION_TOKEN)");
  // The driver connects on the first execute() and keeps the connection pool.
  globalStore.__svCassandra ??= new Client({
    cloud: { secureConnectBundle: env.ASTRA_DB_SECURE_BUNDLE_PATH! },
    credentials: { username: "token", password: env.ASTRA_DB_APPLICATION_TOKEN! },
    keyspace: env.ASTRA_DB_KEYSPACE,
  });
  return globalStore.__svCassandra;
}
