/**
 * Pre-deploy check: is every service connected and every setting right? Prints OK / WARN / FAIL per item, never
 * prints a secret. Exit code 1 when anything FAILs.
 *
 *   npm run check:services                              checks what .env points at (your laptop: the dev branch)
 *   npm run check:services -- --production              stricter rules for the values you will put in Vercel
 *   npm run check:services -- --env .env.vercel         read the settings from another file (overrides .env)
 *   npm run check:services -- --setup-bucket            create/update the Supabase bucket (public, 100 MB, media types)
 *   npm run check:services -- --email you@example.com   also send one real test email through Resend
 *
 * Network calls: Neon (SELECT only), Upstash PING, Supabase bucket info + a tiny test upload that is deleted again,
 * Resend domain list (and one email only with --email), DNS + HTTPS of NEXT_PUBLIC_SITE_URL.
 */
import { createDecipheriv, randomUUID } from "node:crypto";
import { getServers, setServers } from "node:dns";
import { lookup } from "node:dns/promises";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { parseEnv } from "node:util";
import prismaPkg from "@prisma/client";
import { describeTarget, protectedReason } from "./db/targets.mjs";

const { PrismaClient } = prismaPkg;
const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const arg = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const production = flag("--production");

const envFile = arg("--env");
if (envFile) {
  if (!existsSync(envFile)) {
    console.error(`--env: ${envFile} not found`);
    process.exit(1);
  }
  Object.assign(process.env, parseEnv(readFileSync(envFile, "utf8")));
}
const E = process.env;
const val = (k) => (E[k] ?? "").trim();

const MEDIA_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/svg+xml", "video/mp4", "video/webm", "video/quicktime"];
const BUCKET_LIMIT = 100 * 1024 * 1024;
const TINY_PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64");

const results = [];
let section = "";
const add = (status, msg) => results.push({ section, status, msg });
const ok = (m) => add("OK", m);
const warn = (m) => add("WARN", m);
const fail = (m) => add("FAIL", m);
const strict = (m) => (production ? fail(m) : warn(m));
const info = (m) => add("INFO", m);

async function timed(promise, ms = 15000) {
  return Promise.race([promise, new Promise((_, rej) => setTimeout(() => rej(new Error(`timed out after ${ms / 1000}s`)), ms))]);
}

/* ── Settings (no network) ─────────────────────────────────────────────── */
function checkSettings() {
  section = "Settings";
  const auth = val("AUTH_SECRET");
  if (auth.length >= 32) ok("AUTH_SECRET set. Keep the SAME value in production: admin recovery codes are hashed with it.");
  else if (!auth) strict("AUTH_SECRET missing (required in production). Copy it from your local .env, don't make a new one.");
  else fail("AUTH_SECRET is shorter than 32 characters.");

  const key = val("ENCRYPTION_KEY");
  if (key && Buffer.from(key, "base64").length === 32) ok("ENCRYPTION_KEY set (32 bytes). Back it up: losing it disables admin 2FA.");
  else if (!key) strict("ENCRYPTION_KEY missing (required in production). Copy it from your local .env.");
  else fail("ENCRYPTION_KEY must decode to exactly 32 bytes.");

  const site = val("NEXT_PUBLIC_SITE_URL");
  if (/^https:\/\/(?!localhost)/.test(site)) ok(`NEXT_PUBLIC_SITE_URL = ${site}`);
  else strict(`NEXT_PUBLIC_SITE_URL is "${site || "(unset)"}": set https://<your domain> in Vercel (it is built into the pages).`);

  if (val("OTP_STUB_ENABLED") === "true") strict("OTP_STUB_ENABLED=true: test login codes are on. Never set it in production.");
  else ok("OTP_STUB_ENABLED off.");

  const admins = val("ADMIN_EMAILS").split(",").map((s) => s.trim()).filter(Boolean);
  if (admins.length) ok(`ADMIN_EMAILS: ${admins.length} staff email(s) allowed into /admin.`);
  else warn("ADMIN_EMAILS empty: any account with a staff role can open /admin. Recommended: list your staff emails.");

  const cron = val("CRON_SECRET");
  const job = val("JOB_SECRET");
  if (cron.length >= 16) ok("CRON_SECRET set: Vercel Cron can run the 3 scheduled jobs.");
  else if (cron) fail("CRON_SECRET must be at least 16 characters.");
  else strict("CRON_SECRET missing: launch-alert emails, DPDP deletions and the PIN refresh won't run on Vercel.");
  if (job && job.length < 16) fail("JOB_SECRET must be at least 16 characters.");

  const gid = val("GOOGLE_CLIENT_ID");
  const gsec = val("GOOGLE_CLIENT_SECRET");
  if (gid && gsec) {
    if (gid.endsWith(".apps.googleusercontent.com")) ok("Google sign-in keys set.");
    else fail("GOOGLE_CLIENT_ID doesn't look like a Google OAuth client id (…apps.googleusercontent.com).");
    if (/^https:\/\//.test(site)) info(`Google: add this exact redirect URI to the OAuth client: ${site.replace(/\/$/, "")}/api/auth/google/callback`);
  } else if (gid || gsec) fail("Set both GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET, or neither.");
  else warn("Google sign-in not configured: the Google button on /login will show an error.");

  if (val("SUPPORT_EMAIL")) ok("SUPPORT_EMAIL set (team copy of contact messages).");
  if (val("DATA_GOV_IN_API_KEY")) ok("DATA_GOV_IN_API_KEY set (monthly PIN refresh uses the official API).");
  else info("DATA_GOV_IN_API_KEY unset: the PIN refresh uses the public CSV mirror.");

  for (const k of ["PROTECTED_DATABASE_ENDPOINTS", "DEV_DATABASE_ENDPOINT", "SEED_ALLOW_REMOTE", "SHADOW_DATABASE_URL"]) {
    if (production && val(k)) warn(`${k} is a laptop-only setting; it isn't needed in Vercel.`);
  }
}

/* ── Neon ──────────────────────────────────────────────────────────────── */
function decrypts(payload, keyB64) {
  try {
    const body = payload.includes(":") ? payload.slice(payload.indexOf(":") + 1) : payload;
    const [iv, tag, data] = body.split(".");
    const d = createDecipheriv("aes-256-gcm", Buffer.from(keyB64, "base64"), Buffer.from(iv, "base64"));
    d.setAuthTag(Buffer.from(tag, "base64"));
    Buffer.concat([d.update(Buffer.from(data, "base64")), d.final()]);
    return true;
  } catch {
    return false;
  }
}

async function checkNeon() {
  section = "Neon (database)";
  const pooled = val("DATABASE_URL");
  const direct = val("DIRECT_URL");
  if (!pooled || !direct) return fail("DATABASE_URL and DIRECT_URL are both required.");
  const p = describeTarget(pooled);
  const d = describeTarget(direct);
  if (!p || !d) return fail("DATABASE_URL / DIRECT_URL could not be parsed.");
  if (p.endpoint !== d.endpoint || p.database !== d.database) fail(`DATABASE_URL (${p.endpoint}) and DIRECT_URL (${d.endpoint}) point at different databases.`);
  if (p.host.includes("-pooler")) ok("DATABASE_URL is the pooled connection (right for Vercel's many function copies).");
  else if (!p.local) strict("DATABASE_URL is not the pooled URL: use the one with -pooler in the host.");
  if (d.host.includes("-pooler")) fail("DIRECT_URL must be the direct URL (no -pooler) for migrations.");
  const prot = protectedReason(pooled);
  info(`Target: ${p.endpoint}/${p.database}${prot ? " (PRODUCTION: listed in PROTECTED_DATABASE_ENDPOINTS)" : ""}`);

  for (const [name, url] of [["DATABASE_URL", pooled], ["DIRECT_URL", direct]]) {
    const db = new PrismaClient({ datasourceUrl: url });
    try {
      const [row] = await timed(db.$queryRaw`SELECT current_user AS u, split_part(version(), ' ', 2) AS v`);
      ok(`${name}: connected as ${row.u} (Postgres ${row.v}).`);
      if (name === "DIRECT_URL") {
        const folders = readdirSync("prisma/migrations", { withFileTypes: true }).filter((e) => e.isDirectory()).length;
        const [m] = await db.$queryRaw`SELECT count(*)::int AS n FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL`;
        if (m.n === folders) ok(`Migrations: all ${folders} applied.`);
        else warn(`Migrations: ${m.n} of ${folders} applied. Run npm run db:deploy against this database before deploying the code.`);

        const [ext] = await db.$queryRaw`SELECT extversion AS v FROM pg_extension WHERE extname = 'vector'`;
        if (ext) ok(`pgvector ${ext.v} enabled.`);
        else warn("pgvector is not enabled: the database owner must run CREATE EXTENSION vector (docs/DATABASE.md).");

        const key = val("ENCRYPTION_KEY");
        const rows = await db.$queryRaw`SELECT totp_secret_encrypted AS s FROM "User" WHERE totp_secret_encrypted IS NOT NULL LIMIT 20`;
        if (rows.length && key) {
          const good = rows.filter((r) => decrypts(r.s, key)).length;
          if (good === rows.length) ok(`ENCRYPTION_KEY decrypts all ${rows.length} admin 2FA secret(s) in this database.`);
          else fail(`ENCRYPTION_KEY decrypts only ${good} of ${rows.length} admin 2FA secrets here: those admins would be locked out. Use the original key.`);
        } else if (rows.length) info(`${rows.length} admin 2FA secret(s) here need the original ENCRYPTION_KEY.`);
      }
    } catch (e) {
      fail(`${name}: ${e instanceof Error ? e.message.split("\n").filter(Boolean).pop() : e}`);
    } finally {
      await db.$disconnect();
    }
  }
}

/* ── Upstash ───────────────────────────────────────────────────────────── */
async function checkUpstash() {
  section = "Upstash Redis";
  const url = val("UPSTASH_REDIS_REST_URL");
  const token = val("UPSTASH_REDIS_REST_TOKEN");
  if (!url && !token) return strict("Not configured: rate limits and caches stay per server copy, which barely works on Vercel.");
  if (!url || !token) return fail("Set both UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN.");
  try {
    const res = await timed(fetch(`${url.replace(/\/$/, "")}/ping`, { headers: { Authorization: `Bearer ${token}` } }));
    const body = await res.json().catch(() => ({}));
    if (res.ok && body.result === "PONG") ok("Connected (PING → PONG).");
    else fail(`PING failed (${res.status}): ${body.error || "check the REST URL and token"}`);
  } catch (e) {
    fail(`Unreachable: ${e instanceof Error ? e.message : e}`);
  }
}

/* ── Elasticsearch (optional) ──────────────────────────────────────────── */
async function checkElasticsearch() {
  section = "Elasticsearch";
  const url = val("ELASTICSEARCH_URL");
  const key = val("ELASTICSEARCH_API_KEY");
  if (!url && !key) return info("Not configured (optional).");
  if (!url || !key) return fail("Set both ELASTICSEARCH_URL and ELASTICSEARCH_API_KEY.");
  try {
    const res = await timed(fetch(url, { headers: { Authorization: `ApiKey ${key}` } }));
    if (!res.ok) return fail(`Request failed (${res.status}): check the endpoint and API key.`);
    const body = await res.json();
    ok(`Connected (version ${body.version?.number ?? "unknown"}).`);
  } catch (e) {
    fail(`Unreachable: ${e instanceof Error ? e.message : e}`);
  }
}

/* ── Cassandra / Astra DB (optional) ───────────────────────────────────── */
async function checkCassandra() {
  section = "Cassandra (Astra DB)";
  const bundle = val("ASTRA_DB_SECURE_BUNDLE_PATH");
  const token = val("ASTRA_DB_APPLICATION_TOKEN");
  if (!bundle && !token) return info("Not configured (optional).");
  if (!bundle || !token) return fail("Set both ASTRA_DB_SECURE_BUNDLE_PATH and ASTRA_DB_APPLICATION_TOKEN.");
  if (!existsSync(bundle)) return fail("ASTRA_DB_SECURE_BUNDLE_PATH: file not found.");
  // Same DNS fallback as src/lib/cassandra.ts.
  if (getServers().every((s) => s === "127.0.0.1")) setServers(["1.1.1.1", "8.8.8.8"]);
  const { default: cassandra } = await import("cassandra-driver");
  const client = new cassandra.Client({ cloud: { secureConnectBundle: bundle }, credentials: { username: "token", password: token } });
  try {
    const res = await timed(client.execute("SELECT release_version FROM system.local"), 30000);
    ok(`Connected (Cassandra ${res.rows[0]?.release_version}).`);
  } catch (e) {
    fail(`Connection failed: ${e instanceof Error ? e.message : e}`);
  } finally {
    await client.shutdown().catch(() => {});
  }
}

/* ── Supabase Storage ──────────────────────────────────────────────────── */
async function checkSupabase() {
  section = "Supabase Storage";
  const url = val("SUPABASE_URL");
  const key = val("SUPABASE_SERVICE_ROLE_KEY");
  const bucket = val("SUPABASE_STORAGE_BUCKET");
  if (!url && !key && !bucket) return strict("Not configured: admin uploads and profile photos are refused in production.");
  if (!url || !key || !bucket) return fail("Set all three: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_STORAGE_BUCKET.");
  const base = `${url.replace(/\/$/, "")}/storage/v1`;
  const headers = { apikey: key, Authorization: `Bearer ${key}` };
  const wanted = { public: true, file_size_limit: BUCKET_LIMIT, allowed_mime_types: MEDIA_TYPES };

  try {
    let res = await timed(fetch(`${base}/bucket/${bucket}`, { headers }));
    if (res.status === 401 || res.status === 403) return fail("Key rejected: use the service_role / secret key (Settings → API Keys), not the anon/publishable key.");
    let b = res.ok ? await res.json() : null;

    if (flag("--setup-bucket")) {
      const save = (settings) =>
        timed(fetch(b ? `${base}/bucket/${bucket}` : `${base}/bucket`, {
          method: b ? "PUT" : "POST",
          headers: { ...headers, "Content-Type": "application/json" },
          body: JSON.stringify(b ? settings : { id: bucket, name: bucket, ...settings }),
        }));
      res = await save(wanted);
      let limited = false;
      if (!res.ok && /size|limit/i.test(await res.clone().text())) {
        // Free plan: the project-wide maximum is 50 MB, so a 100 MB bucket limit is refused. Use the project limit.
        res = await save({ ...wanted, file_size_limit: null });
        limited = true;
      }
      if (!res.ok) return fail(`--setup-bucket failed (${res.status}): ${(await res.text()).slice(0, 200)}`);
      ok(`Bucket "${bucket}" ${b ? "updated" : "created"}: public, image/video types only, ${limited ? "project file size limit (Free plan: 50 MB)" : "100 MB limit"}.`);
      b = await (await fetch(`${base}/bucket/${bucket}`, { headers })).json();
    }
    if (!b) return fail(`Bucket "${bucket}" not found. Create it, or run: npm run check:services -- --setup-bucket`);

    if (b.public) ok(`Bucket "${bucket}" exists and is public (uploaded files are linked with public URLs).`);
    else fail(`Bucket "${bucket}" is private: make it public (or run with --setup-bucket).`);
    const limit = b.file_size_limit ?? null;
    if (limit && limit >= BUCKET_LIMIT) ok(`File size limit ${Math.round(limit / 1048576)} MB.`);
    else warn(`File size limit is ${limit ? `${Math.round(limit / 1048576)} MB` : "the project default"}: videos up to 100 MB need 100 MB here and in Storage → Settings (run --setup-bucket).`);
    const types = b.allowed_mime_types ?? [];
    if (types.length && MEDIA_TYPES.every((t) => types.includes(t)) && types.every((t) => MEDIA_TYPES.includes(t))) ok("Only image/video types are accepted by the bucket.");
    else warn("Bucket accepts any file type: limit it to images/videos (run --setup-bucket).");

    // The real flow: signed URL → browser-style PUT (no key) → public read → delete.
    const path = `healthcheck/${randomUUID()}.png`;
    const sign = await timed(fetch(`${base}/object/upload/sign/${bucket}/${path}`, { method: "POST", headers }));
    const signed = await sign.json().catch(() => ({}));
    if (!sign.ok || !signed.url) return fail(`Signed upload URL failed (${sign.status}): ${signed.message || signed.error || ""}`);
    const put = await timed(fetch(`${base}${signed.url}`, { method: "PUT", headers: { "Content-Type": "image/png", "x-upsert": "false" }, body: TINY_PNG }));
    if (!put.ok) return fail(`Direct browser-style upload failed (${put.status}): ${(await put.text()).slice(0, 200)}`);
    const read = await timed(fetch(`${base}/object/public/${bucket}/${path}`));
    if (read.ok) ok("Direct upload works: signed upload → public URL → deleted again.");
    else fail(`Uploaded test file isn't publicly readable (${read.status}).`);
    await fetch(`${base}/object/${bucket}`, { method: "DELETE", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify({ prefixes: [path] }) });
  } catch (e) {
    fail(`Unreachable: ${e instanceof Error ? e.message : e}`);
  }
}

/* ── Resend ────────────────────────────────────────────────────────────── */
async function checkResend() {
  section = "Resend (email)";
  const key = val("RESEND_API_KEY");
  const from = /const FROM = "([^"]+)"/.exec(readFileSync("src/lib/mailer.ts", "utf8"))?.[1] ?? "";
  const domain = /@([^>]+)>?$/.exec(from)?.[1] ?? "";
  if (!key) return strict("RESEND_API_KEY missing: no login codes, lead emails or launch alerts are sent (codes only go to the server log).");
  try {
    const res = await timed(fetch("https://api.resend.com/domains", { headers: { Authorization: `Bearer ${key}` } }));
    const body = await res.json().catch(() => ({}));
    if (res.ok) {
      const d = (body.data ?? []).find((x) => x.name === domain);
      if (!d) fail(`Domain ${domain} is not added in Resend. Emails are sent from ${from}: add and verify ${domain}.`);
      else if (d.status === "verified") ok(`API key works; ${domain} is verified (sender ${from}).`);
      else fail(`${domain} is "${d.status}" in Resend: add the DNS records Resend shows, then verify.`);
    } else if (body.name === "restricted_api_key") {
      warn(`API key is send-only, so the domain can't be checked here. Make sure ${domain} is verified, or test with --email.`);
    } else {
      fail(`API key rejected (${res.status}): ${body.message || ""}`);
    }
    const to = arg("--email");
    if (to) {
      const send = await timed(fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from, to: [to], subject: "Sorts Vahan: test email", html: "<p>This is a test from npm run check:services. Email sending works.</p>" }),
      }));
      const sent = await send.json().catch(() => ({}));
      if (send.ok) ok(`Test email sent to ${to} (id ${sent.id}).`);
      else fail(`Test email failed (${send.status}): ${sent.message || ""}`);
    }
  } catch (e) {
    fail(`Unreachable: ${e instanceof Error ? e.message : e}`);
  }
}

/* ── Domain ────────────────────────────────────────────────────────────── */
async function checkDomain() {
  section = "Domain";
  const site = val("NEXT_PUBLIC_SITE_URL");
  if (!/^https:\/\/(?!localhost)/.test(site)) return info("Skipped: NEXT_PUBLIC_SITE_URL is not an https domain yet.");
  const host = new URL(site).hostname;
  try {
    await timed(lookup(host), 8000);
    ok(`${host} resolves in DNS.`);
  } catch {
    return warn(`${host} doesn't resolve yet: add the DNS records Vercel shows (Project → Settings → Domains).`);
  }
  try {
    const res = await timed(fetch(site, { method: "HEAD", redirect: "manual" }), 10000);
    if (res.status < 500) ok(`${site} answers over HTTPS (${res.status}).`);
    else warn(`${site} answers ${res.status}.`);
  } catch (e) {
    warn(`${site} not reachable over HTTPS yet (${e instanceof Error ? e.message : e}).`);
  }
}

/* ── Vercel config in the repo ─────────────────────────────────────────── */
function checkVercelConfig() {
  section = "Vercel config";
  if (!existsSync("vercel.json")) return fail("vercel.json missing (region + cron jobs).");
  const v = JSON.parse(readFileSync("vercel.json", "utf8"));
  if ((v.regions ?? []).includes("sin1")) ok("Functions run in Singapore (sin1), next to the database.");
  else warn(`Function region is ${JSON.stringify(v.regions ?? "default (US)")}: use sin1, next to the Neon database.`);
  ok(`${(v.crons ?? []).length} cron job(s) scheduled.`);
}

checkSettings();
checkVercelConfig();
await checkNeon();
await checkUpstash();
await checkElasticsearch();
await checkCassandra();
await checkSupabase();
await checkResend();
await checkDomain();

const mark = { OK: "✔", WARN: "!", FAIL: "✖", INFO: "·" };
console.log(`\nService check${production ? " (production rules)" : ""}${envFile ? ` using ${envFile}` : ""}\n`);
let last = "";
for (const r of results) {
  if (r.section !== last) console.log(`\n${r.section}`);
  last = r.section;
  console.log(`  ${mark[r.status]} ${r.status.padEnd(4)} ${r.msg}`);
}
const fails = results.filter((r) => r.status === "FAIL").length;
const warns = results.filter((r) => r.status === "WARN").length;
console.log(`\n${fails} failed, ${warns} warning(s).${fails ? " Fix the FAIL lines before deploying." : ""}`);
process.exit(fails ? 1 : 0);
