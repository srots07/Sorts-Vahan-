/**
 * Server environment: validated once with zod, fails fast at boot (src/instrumentation.ts) and on first import.
 *
 * - Server-only. Never import this from a client component: secrets must not reach the browser.
 *   (Only NEXT_PUBLIC_* values are safe on the client, and they are read at build time by Next itself.)
 * - Every variable is listed in .env.example. Add new ones here first, then to .env.example.
 * - SKIP_ENV_VALIDATION=1 skips validation (e.g. lint/typecheck-only CI jobs or Docker image builds).
 */
import { z } from "zod";

const DEV_AUTH_SECRET = "sorts-vahan-dev-auth-secret-change-in-production-0000";
const DEV_OTP_SECRET = "sorts-vahan-dev-otp-secret-change-in-production-00000";
// 32-byte base64 dev key (only used outside production when ENCRYPTION_KEY is unset)
const DEV_ENCRYPTION_KEY = "c29ydHMtdmFoYW4tZGV2LWVuY3J5cHRpb24ta2V5LTE=";

const cleanDbUrl = (v: string) => {
  let s = v.trim();
  // Handle accidental copy-paste of "DATABASE_URL=..." / "DIRECT_URL=..." into hosting env dashboards
  s = s.replace(/^(DATABASE_URL|DIRECT_URL)\s*=\s*/i, "").trim();
  // Handle Neon's default copy snippet: "psql 'postgresql://...'"
  s = s.replace(/^psql\s+/i, "").trim();
  return s.replace(/^(['"])(.*)\1$/, "$2").trim();
};
const isValidPostgresUrl = (v: string) => /^(postgres(ql)?|prisma(\+postgres)?):\/\//i.test(v);

const optional = z
  .string()
  .trim()
  .optional()
  .transform((v) => v || undefined);
const optionalUrl = optional.pipe(z.string().url().optional());
const secret = (name: string) =>
  optional.pipe(
    z
      .string()
      .min(32, `${name} must be at least 32 characters (openssl rand -base64 48)`)
      .optional(),
  );
const postgresUrl = z
  .string()
  .transform(cleanDbUrl)
  .pipe(
    z
      .string()
      .min(1, "required")
      .refine(isValidPostgresUrl, "must be a postgres:// URL"),
  );

const EnvSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

    // Database: Neon Postgres. Pooled URL for the app, direct (unpooled) URL for Prisma Migrate.
    DATABASE_URL: postgresUrl,
    DIRECT_URL: postgresUrl,

    // Auth & OTP
    AUTH_SECRET: secret("AUTH_SECRET"),
    OTP_SECRET: secret("OTP_SECRET"),
    OTP_PROVIDER: z.enum(["console", "resend"]).default("console"),
    OTP_STUB_ENABLED: z
      .string()
      .optional()
      .transform((v) => v === "true"),
    // 32-byte base64 AES-256-GCM key — back up securely; losing it disables all admin 2FA.
    ENCRYPTION_KEY: optional.pipe(
      z
        .string()
        .refine((v) => Buffer.from(v, "base64").length === 32, "ENCRYPTION_KEY must decode to exactly 32 bytes (openssl rand -base64 32)")
        .optional()
    ),
    RESEND_API_KEY: optional,
    // Team inbox that gets a copy of every Contact / Advertise form message (optional).
    SUPPORT_EMAIL: optional.pipe(z.string().email("SUPPORT_EMAIL must be an email address").optional()),
    GOOGLE_CLIENT_ID: optional,
    GOOGLE_CLIENT_SECRET: optional,

    // Public site URL (sitemap, absolute links)
    // On Vercel an unset value falls back to the production domain, so the sitemap never lists localhost.
    NEXT_PUBLIC_SITE_URL: optionalUrl.transform(
      (v) => v ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
    ),

    // Google Search Console "HTML tag" verification token (the content="..." value only).
    GOOGLE_SITE_VERIFICATION: optional,

    // Admin allowlist (comma-separated emails). When set, only these emails can access /admin & /api/admin/*.
    ADMIN_EMAILS: optional,

    // Scheduled jobs (Authorization: Bearer <secret>). CRON_SECRET: Vercel Cron sends it automatically.
    // JOB_SECRET: any other scheduler or a manual run. Jobs are disabled when neither is set.
    JOB_SECRET: optional.pipe(z.string().min(16, "JOB_SECRET must be at least 16 characters").optional()),
    CRON_SECRET: optional.pipe(z.string().min(16, "CRON_SECRET must be at least 16 characters").optional()),

    // data.gov.in (India Post PIN directory import)
    DATA_GOV_IN_API_KEY: optional,
    PINCODE_CSV_URL: optionalUrl,

    // Upstash Redis REST (rate limit + cache); in-memory fallback when unset
    UPSTASH_REDIS_REST_URL: optionalUrl,
    UPSTASH_REDIS_REST_TOKEN: optional,

    // Elasticsearch (optional)
    ELASTICSEARCH_URL: optionalUrl,
    ELASTICSEARCH_API_KEY: optional,

    // Cassandra on DataStax Astra DB (optional). Bundle = path to the downloaded secure connect .zip.
    ASTRA_DB_SECURE_BUNDLE_PATH: optional,
    ASTRA_DB_APPLICATION_TOKEN: optional,
    ASTRA_DB_KEYSPACE: optional,

    // Supabase Storage only (images / brochures we have rights to store). The database stays on Neon.
    SUPABASE_URL: optionalUrl,
    SUPABASE_SERVICE_ROLE_KEY: optional,
    SUPABASE_STORAGE_BUCKET: optional.pipe(
      z
        .string()
        .regex(/^[a-z0-9][a-z0-9._-]{2,62}$/, "bucket names are 3-63 chars: a-z 0-9 . _ -")
        .optional(),
    ),
  })
  .superRefine((e, ctx) => {
    const together = (keys: Array<keyof typeof e>, label: string) => {
      const set = keys.filter((k) => e[k] !== undefined);
      if (set.length && set.length !== keys.length) {
        for (const k of keys.filter((k) => e[k] === undefined)) ctx.addIssue({ code: "custom", path: [k], message: `required when other ${label} variables are set` });
      }
    };
    together(["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"], "Upstash");
    together(["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_STORAGE_BUCKET"], "Supabase");
    together(["ELASTICSEARCH_URL", "ELASTICSEARCH_API_KEY"], "Elasticsearch");
    together(["ASTRA_DB_SECURE_BUNDLE_PATH", "ASTRA_DB_APPLICATION_TOKEN"], "Astra DB");
    if (e.NODE_ENV === "production" && !e.AUTH_SECRET) ctx.addIssue({ code: "custom", path: ["AUTH_SECRET"], message: "required in production" });
    if (e.NODE_ENV === "production" && !e.ENCRYPTION_KEY) ctx.addIssue({ code: "custom", path: ["ENCRYPTION_KEY"], message: "required in production (back up securely; losing it disables all admin 2FA)" });
  })
  .transform((e) => ({
    ...e,
    // Development-only fallbacks; production refuses to start without AUTH_SECRET / ENCRYPTION_KEY.
    AUTH_SECRET: e.AUTH_SECRET ?? DEV_AUTH_SECRET,
    OTP_SECRET: e.OTP_SECRET ?? e.AUTH_SECRET ?? DEV_OTP_SECRET,
    ENCRYPTION_KEY: e.ENCRYPTION_KEY ?? DEV_ENCRYPTION_KEY,
    ENCRYPTION_KEY_ID: "k1",
    adminEmails: (e.ADMIN_EMAILS ?? "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
    supabaseStorageEnabled: !!(e.SUPABASE_URL && e.SUPABASE_SERVICE_ROLE_KEY && e.SUPABASE_STORAGE_BUCKET),
    elasticsearchEnabled: !!(e.ELASTICSEARCH_URL && e.ELASTICSEARCH_API_KEY),
    cassandraEnabled: !!(e.ASTRA_DB_SECURE_BUNDLE_PATH && e.ASTRA_DB_APPLICATION_TOKEN),
    upstashEnabled: !!(e.UPSTASH_REDIS_REST_URL && e.UPSTASH_REDIS_REST_TOKEN),
  }));

export type Env = z.infer<typeof EnvSchema>;

/** Parses an env object; throws one readable error listing every problem. Exported for tests. */
export function parseEnv(source: Record<string, string | undefined>): Env {
  const parsed = EnvSchema.safeParse(source);
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `  - ${i.path.join(".") || "env"}: ${i.message}`);
    throw new Error(`Invalid environment variables (see .env.example):\n${lines.join("\n")}`);
  }
  return parsed.data;
}

function load(): Env {
  if (typeof window !== "undefined") throw new Error("src/lib/env.ts is server-only and was imported in the browser");
  if (process.env.SKIP_ENV_VALIDATION === "1" || process.env.NEXT_PHASE === "phase-production-build") {
    // Build-time page data collection & lint/typecheck-only runs: preserve valid env values,
    // and fall back to safe placeholders if unset or invalid during build phase.
    const placeholder = "postgresql://skip-env-validation@localhost/skip";
    const dbUrl = cleanDbUrl(process.env.DATABASE_URL ?? "");
    const directUrl = cleanDbUrl(process.env.DIRECT_URL ?? "");
    const candidate: Record<string, string | undefined> = {
      ...process.env,
      DATABASE_URL: isValidPostgresUrl(dbUrl) ? dbUrl : placeholder,
      DIRECT_URL: isValidPostgresUrl(directUrl) ? directUrl : placeholder,
      AUTH_SECRET: process.env.AUTH_SECRET?.trim() || DEV_AUTH_SECRET,
      ENCRYPTION_KEY: process.env.ENCRYPTION_KEY?.trim() || DEV_ENCRYPTION_KEY,
    };
    const parsed = EnvSchema.safeParse(candidate);
    if (parsed.success) return parsed.data;
    return EnvSchema.parse({
      NODE_ENV: process.env.NODE_ENV ?? "production",
      DATABASE_URL: placeholder,
      DIRECT_URL: placeholder,
      AUTH_SECRET: DEV_AUTH_SECRET,
      ENCRYPTION_KEY: DEV_ENCRYPTION_KEY,
    });
  }
  return parseEnv(process.env);
}

export const env = load();
