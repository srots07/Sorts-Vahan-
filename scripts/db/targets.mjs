/**
 * Safety checks for database tools:
 *   - prisma/seed.ts (RBAC reference data) only runs against local or explicitly allowed dev databases;
 *   - scripts/db/check-drift.mjs lets Prisma reset the shadow database on every run;
 *   - scripts/db/anonymize-dev.mjs and `npm run ci` must never touch production.
 *
 * Rules (fail closed: an unknown remote database is refused):
 *   - NODE_ENV=production                              → refused
 *   - endpoint listed in PROTECTED_DATABASE_ENDPOINTS  → always refused (comma-separated Neon endpoint ids or hosts)
 *   - local host (localhost, 127.0.0.1, ::1, host.docker.internal) → allowed
 *   - any other host → allowed only when SEED_ALLOW_REMOTE names that exact endpoint (e.g. ep-cool-name-a1b2c3)
 *
 * A Neon endpoint id is the first label of the host without "-pooler" (other hosts are used whole):
 *   ep-cool-name-a1b2c3-pooler.c-4.ap-southeast-1.aws.neon.tech → ep-cool-name-a1b2c3
 */

import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]", "host.docker.internal"]);

const list = (value) =>
  (value ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

/** @param {string | undefined} url @returns {{ host: string, endpoint: string, database: string, local: boolean } | null} */
export function describeTarget(url) {
  if (!url) return null;
  let parsed;
  try {
    parsed = new URL(url.replace(/^postgres(ql)?:\/\//i, "http://"));
  } catch {
    return null;
  }
  const host = parsed.hostname.toLowerCase();
  return {
    host,
    // Neon: the endpoint id (pooled and direct hosts share it). Anything else: the whole host.
    endpoint: host.endsWith(".neon.tech") ? host.split(".")[0].replace(/-pooler$/, "") : host,
    database: decodeURIComponent(parsed.pathname.replace(/^\//, "")) || "postgres",
    local: LOCAL_HOSTS.has(host),
  };
}

/** Two URLs point at the same database (pooled and direct URLs of one endpoint count as the same). */
export function sameDatabase(a, b) {
  const x = describeTarget(a);
  const y = describeTarget(b);
  return Boolean(x && y && x.endpoint === y.endpoint && x.database === y.database);
}

/** @typedef {Record<string, string | undefined>} Env */

/**
 * @param {string} url
 * @param {Env} [env]
 * @returns {string | null} why the target is protected, or null
 */
export function protectedReason(url, env = process.env) {
  const t = describeTarget(url);
  if (!t) return "the database URL could not be parsed";
  const protectedList = list(env.PROTECTED_DATABASE_ENDPOINTS);
  if (protectedList.includes(t.endpoint) || protectedList.includes(t.host)) {
    return `${t.endpoint} is listed in PROTECTED_DATABASE_ENDPOINTS`;
  }
  return null;
}

/**
 * First of the named URL variables that points at a protected database, as "NAME: reason", or null.
 * Used by `npm run ci` to refuse `prisma migrate deploy` against production.
 * @param {string[]} names e.g. ["DIRECT_URL", "DATABASE_URL"]
 * @param {Env} [env]
 * @returns {string | null}
 */
export function findProtectedTarget(names, env = process.env) {
  for (const name of names) {
    const url = env[name];
    if (!url) continue;
    const reason = protectedReason(url, env);
    if (reason) return `${name}: ${reason}`;
  }
  return null;
}

/**
 * Throws unless DATABASE_URL (and DIRECT_URL, when set) point at exactly `expectedEndpoint` and nothing protected.
 * For scripts that may only ever touch one known database (e.g. the dev-branch anonymiser).
 * @param {string} script
 * @param {string | undefined} expectedEndpoint Neon endpoint id (or host) the script is allowed to touch
 * @param {Env} [env]
 * @returns {{ url: string, host: string, endpoint: string, database: string, local: boolean }} the target to connect to
 */
export function assertExactTarget(script, expectedEndpoint, env = process.env) {
  const fail = (why) => {
    throw new Error(`${script} refused: ${why}.`);
  };
  const expected = (expectedEndpoint ?? "").trim().toLowerCase();
  if (env.NODE_ENV === "production") fail("NODE_ENV is production");
  if (!expected) fail("the allowed endpoint is not configured");
  if (list(env.PROTECTED_DATABASE_ENDPOINTS).includes(expected)) fail(`the allowed endpoint ${expected} is listed in PROTECTED_DATABASE_ENDPOINTS`);
  if (!env.DATABASE_URL) fail("DATABASE_URL is not set");

  for (const name of ["DATABASE_URL", "DIRECT_URL"]) {
    const url = env[name];
    if (!url) continue;
    const t = describeTarget(url);
    if (!t) fail(`${name} could not be parsed`);
    const reason = protectedReason(url, env);
    if (reason) fail(`${name}: ${reason}`);
    if (t.endpoint !== expected && t.host !== expected) fail(`${name} points at ${t.endpoint}/${t.database}, not ${expected}`);
  }
  const url = env.DIRECT_URL || env.DATABASE_URL;
  return { url, ...describeTarget(url) };
}

/**
 * Throws unless every URL Prisma could use is a local or explicitly allowed dev database (prisma/seed.ts).
 * Loads .env first (without overriding variables already set) so it checks exactly what Prisma will use.
 * @param {string} script
 * @param {Env} [env]
 * @returns {{ host: string, endpoint: string, database: string, local: boolean }}
 */
export function assertSeedTarget(script, env = process.env) {
  if (!env.DATABASE_URL && env === process.env && existsSync(".env")) {
    // Same rule as Prisma: .env only fills variables that are not already set.
    for (const [key, value] of Object.entries(parseEnv(readFileSync(".env", "utf8")))) {
      if (process.env[key] === undefined) process.env[key] = value;
    }
  }
  const fail = (why) => {
    throw new Error(`${script} refused: ${why}. It only runs against local or explicitly allowed dev databases (see docs/DATABASE.md).`);
  };

  if (env.NODE_ENV === "production") fail("NODE_ENV is production");
  if (!env.DATABASE_URL) fail("DATABASE_URL is not set");

  const allowed = list(env.SEED_ALLOW_REMOTE);
  let target = null;
  for (const name of ["DATABASE_URL", "DIRECT_URL"]) {
    const url = env[name];
    if (!url) continue;
    const t = describeTarget(url);
    if (!t) fail(`${name} could not be parsed`);
    const reason = protectedReason(url, env);
    if (reason) fail(`${name}: ${reason}`);
    if (!t.local && !allowed.includes(t.endpoint) && !allowed.includes(t.host)) {
      fail(`${name} points at the remote database ${t.endpoint}/${t.database}, which is not named in SEED_ALLOW_REMOTE`);
    }
    target ??= t;
  }
  return target;
}
