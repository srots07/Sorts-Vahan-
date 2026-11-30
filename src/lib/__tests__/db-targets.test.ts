import { describe, expect, it } from "vitest";
import { assertExactTarget, assertSeedTarget, describeTarget, findProtectedTarget, protectedReason, sameDatabase } from "../../../scripts/db/targets.mjs";

const REMOTE_POOLED = "postgresql://u:p@ep-prod-name-a1b2c3-pooler.c-4.ap-southeast-1.aws.neon.tech/gaadihub?sslmode=require";
const REMOTE_DIRECT = "postgresql://u:p@ep-prod-name-a1b2c3.c-4.ap-southeast-1.aws.neon.tech/gaadihub?sslmode=require";
const DEV = "postgresql://u:p@ep-dev-name-d4e5f6.c-4.ap-southeast-1.aws.neon.tech/gaadihub?sslmode=require";
const LOCAL = "postgresql://postgres@127.0.0.1:5432/sv_dev";

describe("database targets", () => {
  it("reads the Neon endpoint id, database and locality", () => {
    expect(describeTarget(REMOTE_POOLED)).toMatchObject({ endpoint: "ep-prod-name-a1b2c3", database: "gaadihub", local: false });
    expect(describeTarget(LOCAL)).toMatchObject({ host: "127.0.0.1", endpoint: "127.0.0.1", database: "sv_dev", local: true });
    expect(describeTarget("not a url")).toBeNull();
  });

  it("treats the pooled and direct URL of one endpoint as the same database", () => {
    expect(sameDatabase(REMOTE_POOLED, REMOTE_DIRECT)).toBe(true);
    expect(sameDatabase(REMOTE_DIRECT, DEV)).toBe(false);
    expect(sameDatabase(REMOTE_DIRECT, REMOTE_DIRECT.replace("/gaadihub", "/shadow"))).toBe(false);
  });

  it("flags protected endpoints", () => {
    expect(protectedReason(REMOTE_POOLED, { PROTECTED_DATABASE_ENDPOINTS: "ep-other, ep-prod-name-a1b2c3" })).toMatch(/PROTECTED/);
    expect(protectedReason(DEV, { PROTECTED_DATABASE_ENDPOINTS: "ep-prod-name-a1b2c3" })).toBeNull();
  });

  it("finds a protected deploy target in DIRECT_URL or DATABASE_URL (npm run ci guard)", () => {
    const PROTECTED = { PROTECTED_DATABASE_ENDPOINTS: "ep-prod-name-a1b2c3" };
    expect(findProtectedTarget(["DIRECT_URL", "DATABASE_URL"], { ...PROTECTED, DIRECT_URL: REMOTE_DIRECT, DATABASE_URL: REMOTE_POOLED })).toMatch(/^DIRECT_URL: /);
    expect(findProtectedTarget(["DIRECT_URL", "DATABASE_URL"], { ...PROTECTED, DIRECT_URL: DEV, DATABASE_URL: REMOTE_POOLED })).toMatch(/^DATABASE_URL: /);
    expect(findProtectedTarget(["DIRECT_URL", "DATABASE_URL"], { ...PROTECTED, DIRECT_URL: DEV, DATABASE_URL: DEV })).toBeNull();
    expect(findProtectedTarget(["DIRECT_URL", "DATABASE_URL"], { DIRECT_URL: REMOTE_DIRECT })).toBeNull();
  });
});

describe("exact-target guard (db:anonymize-dev)", () => {
  const DEV_DIRECT = DEV;
  const DEV_POOLED = DEV.replace("ep-dev-name-d4e5f6.", "ep-dev-name-d4e5f6-pooler.");
  const PROTECTED = { PROTECTED_DATABASE_ENDPOINTS: "ep-prod-name-a1b2c3" };
  const guard = (expected: string | undefined, env: Record<string, string>) => () => assertExactTarget("anon", expected, env);

  it("allows only the configured endpoint, on both URLs, and connects with DIRECT_URL", () => {
    expect(guard("ep-dev-name-d4e5f6", { ...PROTECTED, DATABASE_URL: DEV_POOLED, DIRECT_URL: DEV_DIRECT })()).toMatchObject({
      url: DEV_DIRECT,
      endpoint: "ep-dev-name-d4e5f6",
    });
  });

  it("refuses production, other databases, and a mismatched DIRECT_URL", () => {
    expect(guard("ep-dev-name-d4e5f6", { ...PROTECTED, DATABASE_URL: REMOTE_POOLED })).toThrow(/PROTECTED_DATABASE_ENDPOINTS/);
    expect(guard("ep-dev-name-d4e5f6", { DATABASE_URL: REMOTE_POOLED })).toThrow(/not ep-dev-name-d4e5f6/);
    expect(guard("ep-dev-name-d4e5f6", { DATABASE_URL: LOCAL })).toThrow(/not ep-dev-name-d4e5f6/);
    expect(guard("ep-dev-name-d4e5f6", { DATABASE_URL: DEV_POOLED, DIRECT_URL: REMOTE_DIRECT })).toThrow(/DIRECT_URL/);
  });

  it("refuses when not configured, when the allowed endpoint is itself protected, or in production mode", () => {
    expect(guard(undefined, { DATABASE_URL: DEV_POOLED })).toThrow(/not configured/);
    expect(guard("ep-prod-name-a1b2c3", { ...PROTECTED, DATABASE_URL: REMOTE_POOLED })).toThrow(/PROTECTED/);
    expect(guard("ep-dev-name-d4e5f6", { NODE_ENV: "production", DATABASE_URL: DEV_POOLED })).toThrow(/NODE_ENV/);
  });
});

describe("seed guard", () => {
  const guard = (env: Record<string, string>) => () => assertSeedTarget("seed", env);

  it("refuses production mode, even on a local database", () => {
    expect(guard({ NODE_ENV: "production", DATABASE_URL: LOCAL })).toThrow(/NODE_ENV is production/);
  });

  it("refuses a remote database that is not explicitly allowed (fail closed)", () => {
    expect(guard({ DATABASE_URL: REMOTE_POOLED, DIRECT_URL: REMOTE_DIRECT })).toThrow(/not named in SEED_ALLOW_REMOTE/);
    expect(guard({ DATABASE_URL: REMOTE_POOLED, SEED_ALLOW_REMOTE: "ep-dev-name-d4e5f6" })).toThrow(/SEED_ALLOW_REMOTE/);
  });

  it("refuses a protected endpoint even when it is allowed", () => {
    expect(
      guard({ DATABASE_URL: REMOTE_POOLED, SEED_ALLOW_REMOTE: "ep-prod-name-a1b2c3", PROTECTED_DATABASE_ENDPOINTS: "ep-prod-name-a1b2c3" }),
    ).toThrow(/PROTECTED_DATABASE_ENDPOINTS/);
  });

  it("checks DIRECT_URL too", () => {
    expect(guard({ DATABASE_URL: LOCAL, DIRECT_URL: REMOTE_DIRECT })).toThrow(/DIRECT_URL/);
  });

  it("allows local databases and explicitly allowed dev endpoints", () => {
    expect(guard({ DATABASE_URL: LOCAL })()).toMatchObject({ local: true, database: "sv_dev" });
    expect(guard({ DATABASE_URL: DEV, SEED_ALLOW_REMOTE: "ep-dev-name-d4e5f6" })()).toMatchObject({ endpoint: "ep-dev-name-d4e5f6" });
  });
});
