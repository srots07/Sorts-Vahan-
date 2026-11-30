/**
 * Drift check: replays prisma/migrations into an empty shadow database and compares the result with
 * prisma/schema.prisma. Exit 0 = they match, 2 = drift (the SQL printed is what the migrations are missing), 1 = error.
 *
 *   npm run db:check
 *
 * Needs SHADOW_DATABASE_URL: an EMPTY, disposable Postgres database. Prisma drops everything in it on every run,
 * so it must never be the app database (this script refuses DATABASE_URL / DIRECT_URL and protected endpoints).
 * Runs on Windows too (npm runs scripts in cmd.exe there, which would not expand $SHADOW_DATABASE_URL).
 */
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describeTarget, protectedReason, sameDatabase } from "./targets.mjs";

const shadow = process.env.SHADOW_DATABASE_URL;
const fail = (msg) => {
  console.error(`db:check: ${msg}`);
  process.exit(1);
};

if (!shadow) fail("SHADOW_DATABASE_URL is not set. Point it at an empty, disposable database (see docs/DATABASE.md).");
const target = describeTarget(shadow);
if (!target) fail("SHADOW_DATABASE_URL could not be parsed.");
const reason = protectedReason(shadow);
if (reason) fail(`refusing to use ${target.endpoint}/${target.database} as the shadow database: ${reason}.`);
for (const name of ["DATABASE_URL", "DIRECT_URL"]) {
  if (process.env[name] && sameDatabase(shadow, process.env[name])) {
    fail(`SHADOW_DATABASE_URL is the same database as ${name}. Prisma would wipe it. Use a separate, empty database.`);
  }
}

const prismaCli = fileURLToPath(new URL("../../node_modules/prisma/build/index.js", import.meta.url));
const args = [
  "migrate", "diff",
  "--from-migrations", "prisma/migrations",
  "--to-schema-datamodel", "prisma/schema.prisma",
  "--shadow-database-url", shadow,
  "--script",
  "--exit-code",
];
console.log(`db:check: replaying prisma/migrations into ${target.endpoint}/${target.database} and comparing with prisma/schema.prisma`);
const r = spawnSync(process.execPath, [prismaCli, ...args], { stdio: "inherit" });

if (r.status === 0) {
  console.log("db:check: OK, prisma/migrations produce exactly prisma/schema.prisma.");
} else if (r.status === 2) {
  console.error(
    "db:check: DRIFT. prisma/schema.prisma has changes no migration creates (SQL above).\n" +
      "Create the migration with: npx prisma migrate dev --name <change>  (against a dev database, never production).",
  );
} else {
  console.error(`db:check: prisma migrate diff failed (exit ${r.status ?? r.signal}).`);
}
process.exit(r.status ?? 1);
