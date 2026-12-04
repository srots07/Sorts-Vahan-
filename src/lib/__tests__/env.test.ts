import { describe, expect, it } from "vitest";
import { parseEnv } from "../env";

const DB = "postgresql://u:p@ep-x-pooler.neon.tech/db?sslmode=require";
const base = { DATABASE_URL: DB, DIRECT_URL: DB };
const SECRET = "x".repeat(40);

describe("env", () => {
  it("accepts a minimal development env and fills safe defaults", () => {
    const e = parseEnv({ ...base, NODE_ENV: "development" });
    expect(e.OTP_PROVIDER).toBe("console");
    expect(e.NEXT_PUBLIC_SITE_URL).toBe("http://localhost:3000");
    expect(e.AUTH_SECRET.length).toBeGreaterThanOrEqual(32);
    expect(e.supabaseStorageEnabled).toBe(false);
    expect(e.upstashEnabled).toBe(false);
  });

  it("treats empty strings as unset (copied .env.example)", () => {
    const e = parseEnv({
      ...base,
      NEXT_PUBLIC_SITE_URL: "",
      JOB_SECRET: "",
      SUPABASE_URL: "",
      SUPABASE_SERVICE_ROLE_KEY: "",
      SUPABASE_STORAGE_BUCKET: "",
      PINCODE_CSV_URL: "",
    });
    expect(e.NEXT_PUBLIC_SITE_URL).toBe("http://localhost:3000");
    expect(e.JOB_SECRET).toBeUndefined();
    expect(e.supabaseStorageEnabled).toBe(false);
  });

  it("fails fast with every problem listed", () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL[\s\S]*DIRECT_URL/);
    expect(() => parseEnv({ ...base, DATABASE_URL: "mysql://x" })).toThrow(/postgres/);
    expect(() => parseEnv({ ...base, AUTH_SECRET: "short" })).toThrow(/AUTH_SECRET.*32/);
  });

  it("accepts quoted Postgres URLs, Neon psql snippets, and prisma+postgres URLs", () => {
    const quoted = parseEnv({ DATABASE_URL: `"${DB}"`, DIRECT_URL: `'${DB}'` });
    expect(quoted.DATABASE_URL).toBe(DB);
    expect(quoted.DIRECT_URL).toBe(DB);
    const psqlSnippet = parseEnv({ DATABASE_URL: `psql '${DB}'`, DIRECT_URL: `DIRECT_URL="${DB}"` });
    expect(psqlSnippet.DATABASE_URL).toBe(DB);
    expect(psqlSnippet.DIRECT_URL).toBe(DB);
    const accel = parseEnv({ ...base, DATABASE_URL: "prisma+postgres://accelerate.prisma-data.net/?api_key=test" });
    expect(accel.DATABASE_URL).toMatch(/^prisma\+postgres:\/\//);
  });

  it("requires AUTH_SECRET and ENCRYPTION_KEY in production", () => {
    expect(() => parseEnv({ ...base, NODE_ENV: "production" })).toThrow(/AUTH_SECRET: required in production/);
    const ENC = "c29ydHMtdmFoYW4tZGV2LWVuY3J5cHRpb24ta2V5LTE=";
    expect(parseEnv({ ...base, NODE_ENV: "production", AUTH_SECRET: SECRET, ENCRYPTION_KEY: ENC }).AUTH_SECRET).toBe(SECRET);
  });

  it("OTP secret falls back to AUTH_SECRET", () => {
    expect(parseEnv({ ...base, AUTH_SECRET: SECRET }).OTP_SECRET).toBe(SECRET);
  });

  it("Supabase Storage and Upstash are all-or-nothing", () => {
    expect(() => parseEnv({ ...base, SUPABASE_URL: "https://abc.supabase.co" })).toThrow(/SUPABASE_SERVICE_ROLE_KEY[\s\S]*SUPABASE_STORAGE_BUCKET/);
    expect(() => parseEnv({ ...base, UPSTASH_REDIS_REST_URL: "https://x.upstash.io" })).toThrow(/UPSTASH_REDIS_REST_TOKEN/);
    const e = parseEnv({ ...base, SUPABASE_URL: "https://abc.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "srk", SUPABASE_STORAGE_BUCKET: "vehicle-media" });
    expect(e.supabaseStorageEnabled).toBe(true);
    expect(() => parseEnv({ ...base, SUPABASE_URL: "https://abc.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "srk", SUPABASE_STORAGE_BUCKET: "Bad Bucket" })).toThrow(/bucket/);
  });
});
