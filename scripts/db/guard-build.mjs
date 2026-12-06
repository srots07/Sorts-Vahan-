/**
 * Guard for `npm run build`: the build script runs `prisma migrate deploy`, so refuse to start
 * when the configured database is a protected (production) target.
 *
 * Matches Prisma's behaviour by loading `.env` for variables that are not already set, so a plain
 * `npm run build` on a workstation cannot migrate production just because `.env` points at it.
 * On the hosting provider there is no `.env`; the production URL comes from the environment and
 * `PROTECTED_DATABASE_ENDPOINTS` is intentionally not set there (see docs/DEPLOY.md).
 */
import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { findProtectedTarget } from "./targets.mjs";

if (existsSync(".env")) {
  try {
    for (const [key, value] of Object.entries(parseEnv(readFileSync(".env", "utf8")))) {
      if (process.env[key] === undefined) process.env[key] = value;
    }
  } catch {
    /* an unparseable .env is Prisma's problem to report; the guard still checks the environment */
  }
}

const target = findProtectedTarget(["DIRECT_URL", "DATABASE_URL"]);
if (target) {
  console.error(`\n✖ Build refused: ${target}.`);
  console.error("  npm run build runs `prisma migrate deploy`, so it will not touch a protected (production) database.");
  console.error("  Point .env at the dev branch (docs/DATABASE.md), or deploy production migrations on purpose with `npm run db:deploy`.\n");
  process.exit(1);
}
