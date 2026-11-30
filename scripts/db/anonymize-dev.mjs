/**
 * Anonymises personal data on the Neon "dev" branch, which starts as a copy of production. DEV ONLY.
 *
 *   npm run db:anonymize-dev               anonymise, printing row counts before and after
 *   npm run db:anonymize-dev -- --dry-run  counts only
 *
 * Refuses unless DATABASE_URL (and DIRECT_URL) point at exactly DEV_DATABASE_ENDPOINT, set in .env (the repository is
 * public, so the endpoint id is not written here), and never at an endpoint in PROTECTED_DATABASE_ENDPOINTS.
 * One transaction: all or nothing. Safe to re-run: fake values are derived from each row's id.
 *
 * - Customers (role USER or DEALER): name, email (user_<id>@example.test) and phone replaced; password hash,
 *   TOTP secret and recovery codes cleared, 2FA off. Staff accounts are kept so the team can still sign in to dev.
 * - Lead, ContactMessage, LaunchAlert: name / email / phone replaced (LaunchAlert has no name).
 * - Deleted: login_history, admin_sessions, email_otp_tokens, OtpChallenge, consent_logs, privacy_requests, rate_limits.
 */
import prismaPkg from "@prisma/client";
import { assertExactTarget } from "./targets.mjs";

const { PrismaClient } = prismaPkg;
const CUSTOMER_ROLES = ["USER", "DEALER"];
const dryRun = process.argv.includes("--dry-run");

let target;
try {
  target = assertExactTarget("db:anonymize-dev", process.env.DEV_DATABASE_ENDPOINT);
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
}

const prisma = new PrismaClient({ datasourceUrl: target.url });
const fake = { not: { endsWith: "@example.test" } };

async function counts(db) {
  const customer = { role: { in: CUSTOMER_ROLES } };
  return {
    "customers (USER/DEALER)": await db.user.count({ where: customer }),
    "  with a real-looking email": await db.user.count({ where: { ...customer, email: fake } }),
    "  with a password hash": await db.user.count({ where: { ...customer, passwordHash: { not: null } } }),
    "  with a TOTP secret": await db.user.count({ where: { ...customer, totpSecretEncrypted: { not: null } } }),
    "  with recovery codes": await db.user.count({ where: { ...customer, NOT: { recoveryCodesHash: { isEmpty: true } } } }),
    "staff (kept as is)": await db.user.count({ where: { role: { notIn: CUSTOMER_ROLES } } }),
    "leads": await db.lead.count(),
    "  not anonymised": await db.lead.count({ where: { NOT: { name: { startsWith: "Lead " } } } }),
    "contact messages": await db.contactMessage.count(),
    "  not anonymised": await db.contactMessage.count({ where: { email: fake } }),
    "launch alerts": await db.launchAlert.count(),
    "  with a real-looking email": await db.launchAlert.count({ where: { email: fake } }),
    "login_history": await db.loginHistory.count(),
    "admin_sessions": await db.adminSession.count(),
    "email_otp_tokens": await db.emailOtpToken.count(),
    "OtpChallenge": await db.otpChallenge.count(),
    "consent_logs": await db.consentLog.count(),
    "privacy_requests": await db.privacyRequest.count(),
    "rate_limits": await db.rateLimit.count(),
  };
}

function printCounts(before, after) {
  const rows = Object.keys(before).map((k) => ({ table: k, before: before[k], ...(after ? { after: after[k] } : {}) }));
  // Duplicate labels ("  not anonymised") are fine for display: keep insertion order.
  for (const r of rows) console.log(`${r.table.padEnd(30)} ${String(r.before).padStart(8)}${after ? String(r.after).padStart(8) : ""}`);
}

async function anonymise(tx) {
  // A fake Indian mobile number derived from the row id: 10 digits starting with 9.
  await tx.$executeRaw`
    UPDATE "User" SET
      name = 'Customer ' || right(id, 6),
      email = 'user_' || id || '@example.test',
      phone = CASE WHEN phone IS NULL THEN NULL ELSE '9' || lpad((abs(hashtext(id)::bigint) % 1000000000)::text, 9, '0') END,
      "passwordHash" = NULL,
      totp_secret_encrypted = NULL,
      recovery_codes_hash = ARRAY[]::text[],
      "twoFaEnabled" = false
    WHERE role::text IN ('USER', 'DEALER')`;
  await tx.$executeRaw`
    UPDATE "Lead" SET
      name = 'Lead ' || right(id, 6),
      phone = '9' || lpad((abs(hashtext(id)::bigint) % 1000000000)::text, 9, '0'),
      email = CASE WHEN email IS NULL THEN NULL ELSE 'lead_' || id || '@example.test' END`;
  await tx.$executeRaw`
    UPDATE contact_messages SET
      name = 'Contact ' || right(id, 6),
      email = 'contact_' || id || '@example.test',
      phone = CASE WHEN phone IS NULL THEN NULL ELSE '9' || lpad((abs(hashtext(id)::bigint) % 1000000000)::text, 9, '0') END`;
  await tx.$executeRaw`
    UPDATE "LaunchAlert" SET
      email = CASE WHEN email IS NULL THEN NULL ELSE 'alert_' || id || '@example.test' END,
      phone = CASE WHEN phone IS NULL THEN NULL ELSE '9' || lpad((abs(hashtext(id)::bigint) % 1000000000)::text, 9, '0') END`;

  await tx.loginHistory.deleteMany();
  await tx.adminSession.deleteMany();
  await tx.emailOtpToken.deleteMany();
  await tx.otpChallenge.deleteMany();
  await tx.consentLog.deleteMany();
  await tx.privacyRequest.deleteMany();
  await tx.rateLimit.deleteMany();
}

try {
  console.log(`${dryRun ? "Counting" : "Anonymising"} dev database ${target.endpoint}/${target.database}\n`);
  const before = await counts(prisma);
  if (dryRun) {
    printCounts(before);
  } else {
    await prisma.$transaction(anonymise, { timeout: 120_000 });
    const after = await counts(prisma);
    console.log(`${"".padEnd(30)} ${"before".padStart(8)}${"after".padStart(8)}`);
    printCounts(before, after);
    console.log("\nDone. Staff accounts were not changed; all sessions on dev were ended (sign in again).");
  }
} catch (e) {
  console.error("db:anonymize-dev failed, nothing was changed:", e instanceof Error ? e.message : e);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
