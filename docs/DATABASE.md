# Database

How the Sorts Vahan database is set up, how to change it safely, and how to back it up, restore it or rebuild it from nothing.

## Where it lives

| | |
|---|---|
| Host | Neon, project `<project-id>` (Neon console → Settings), region `aws-ap-southeast-1` |
| Database / schema | `gaadihub` / `public` |
| Postgres | 18 |
| `DATABASE_URL` | pooled connection, used by the app at runtime |
| `DIRECT_URL` | direct connection, used by Prisma Migrate and `pg_dump` |

| Branch | Endpoint | Use |
|---|---|---|
| `production` (default) | `<production-endpoint-id>` | the live site only. Its URLs belong in the hosting provider's settings, never in a local `.env` |
| `dev` | `<dev-endpoint-id>` | local development, `npm run ci`, e2e tests. Copy of production taken 2026-12-01 |
| `pre-baseline-2026-11-30` | none (no compute) | backup snapshot of production, 2026-11-30 23:24 IST |

The repository is public, so the real project and endpoint ids are kept out of it. Find them in the Neon console or in your local `.env`.

The source of truth for the structure is `prisma/schema.prisma`. `prisma/migrations/` holds the SQL that builds it, in order.

**Local `.env` must point at `dev`, never at `production`.** Every Prisma command and script you run on your laptop (`migrate deploy`, `npm run ci`, e2e suites, import scripts) acts on whatever `.env` points at. Also keep these in every local `.env`:

- `PROTECTED_DATABASE_ENDPOINTS=<production-endpoint-id>`: the seed, the drift check, the anonymiser and `npm run ci` then refuse production, even if a production URL slips into `.env`;
- `DEV_DATABASE_ENDPOINT=<dev-endpoint-id>`: the only database `npm run db:anonymize-dev` will touch.

### Credentials

| File (all git-ignored) | Holds |
|---|---|
| `.env` | `dev` URLs for the dev-only role `sv_dev` |
| `.env.dev` | the same `dev` URLs, for reference |
| `.env.production.local` | the production URLs, **commented out** |

`sv_dev` was created with SQL on the `dev` branch (`scripts/db/dev-role.sql`) and owns every object in `public` there, so it can run the app, seeds and migrations. It does not exist on production, so its password can't open the production database. On `dev`, `neondb_owner` still has the production password: don't use it for daily work.

The production URLs in `.env.production.local` are commented out on purpose. Next.js loads that file automatically for `next build` and `next start`, so active values would point a local production-mode server at production. For a deliberate production task, set them in that one shell only, e.g. in PowerShell:

```
$env:DIRECT_URL = "<production direct URL>"; $env:DATABASE_URL = "<production pooled URL>"; npm run db:deploy
```

### Keeping `dev` safe and fresh

`dev` started as a full copy of production, including customer personal data. Anonymise it after every refresh:

```
npm run db:anonymize-dev -- --dry-run   # counts only
npm run db:anonymize-dev                # anonymise (one transaction; prints counts before and after)
```

It refuses unless `DATABASE_URL` and `DIRECT_URL` both point at exactly `DEV_DATABASE_ENDPOINT`, and never at a protected endpoint. It changes:

- customers (`USER`, `DEALER`): fake name, email (`user_<id>@example.test`) and phone; password hash, TOTP secret and recovery codes cleared. Staff accounts are kept;
- leads, contact messages and launch alerts: fake name, email and phone;
- deleted: `login_history`, `admin_sessions`, `email_otp_tokens`, `OtpChallenge`, `consent_logs`, `privacy_requests`, `rate_limits`.

Free text (contact message bodies, review text, lead notes) and avatars, saved searches and preferred locations are not changed.

To refresh `dev` from production (this discards everything done on `dev`):

```
neon branches reset dev --parent --project-id <project-id>
```

Then recreate `sv_dev` (the reset brings back production's roles and owners) and anonymise:

```
psql -1 -v ON_ERROR_STOP=1 -v password=<new random password> -f scripts/db/dev-role.sql "<dev neondb_owner direct URL>"
# put the new password in .env, then:
npm run db:anonymize-dev
```

## pgvector

The migrations need the `vector` extension. `sv_dev` may not create it, so after creating or resetting `dev`, run `CREATE EXTENSION IF NOT EXISTS vector;` once as `neondb_owner` (Neon console → SQL Editor, branch `dev`, database `gaadihub`) before migrating. A local or shadow Postgres needs pgvector installed.

## Rules

1. **Never run `prisma db push` against production.** It changes tables without writing a migration, so the history stops matching the database. Also never run `prisma migrate reset`, `db push --force-reset` or `migrate dev` against production: they can drop data.
2. **Every schema change is a migration.** Edit `schema.prisma`, then against a dev database run:
   ```
   npx prisma migrate dev --name <short_change_name>
   ```
   Commit the new `prisma/migrations/<timestamp>_<name>/` folder together with `schema.prisma`.
3. **Data-only changes** (backfills, reference rows) are migrations too: `npx prisma migrate dev --create-only --name <change>`, then write SQL that is safe to run twice (`ON CONFLICT DO NOTHING`, `WHERE NOT EXISTS`).
4. **Never edit a migration after it has been applied anywhere.** Write a new one.
5. **Deploy** with `npm run db:deploy` (`prisma migrate deploy`). It only applies migrations that are not applied yet. Try it on `dev` first; deploy to production on purpose, with production's `DIRECT_URL` set in that shell only.
6. **Check for drift** with `npm run db:check` before merging. CI runs it on every pull request.
7. **`npm run ci` never deploys to production.** Its `migrate deploy` step (and so build + e2e, which write test fixtures) is refused when `DIRECT_URL` or `DATABASE_URL` is listed in `PROTECTED_DATABASE_ENDPOINTS`.

## Drift check (`npm run db:check`)

It replays every migration into an empty *shadow* database and compares the result with `schema.prisma`.

- Exit 0: they match.
- Exit 2: drift. The SQL it prints is what the migrations are missing; create a migration for it (rule 2).
- Exit 1: an error, such as an unset `SHADOW_DATABASE_URL`.

`SHADOW_DATABASE_URL` must be a **separate, empty, disposable** database, because Prisma drops everything in it on every run. Good choices:

- a local Postgres database, e.g. `postgresql://postgres@127.0.0.1:5432/sv_shadow`;
- a Neon branch named `shadow` (use its direct URL).

The script refuses to run when the shadow URL is the same database as `DATABASE_URL` / `DIRECT_URL`, or an endpoint listed in `PROTECTED_DATABASE_ENDPOINTS`.

In CI (`.github/workflows/db-check.yml`) the shadow database is a throwaway `postgres:18` container inside the job, so CI needs no Neon credentials. `npm run ci` also runs the check when `SHADOW_DATABASE_URL` is set.

To see the difference between a live database and the schema (read-only):

```
npx prisma migrate diff --from-url "$DIRECT_URL" --to-schema-datamodel prisma/schema.prisma --script
```

`-- This is an empty migration.` means they match.

## Seeding

The code holds no sample data. Catalogue, prices, locations, content and users live only in the database. They are managed in Admin or loaded by the import scripts (see Rebuild from empty).

`npm run db:seed` (`prisma/seed.ts`) creates only the RBAC reference data the access checks rely on: 26 permissions, 14 staff roles with their default permissions, and the `USER` (customer) role. It never deletes anything, only adds what is missing, and never removes permissions an admin changed. It is safe to re-run.

It checks its target first (`scripts/db/targets.mjs`) and refuses:

- `NODE_ENV=production`;
- any endpoint in `PROTECTED_DATABASE_ENDPOINTS` (the production endpoint id, set in every local `.env`);
- any remote database not named in `SEED_ALLOW_REMOTE`.

Local databases (`localhost`, `127.0.0.1`) are always allowed. The endpoint id is the first part of the host without `-pooler`, e.g. `ep-cool-name-a1b2c3`. To seed a remote dev branch, set `SEED_ALLOW_REMOTE=<its endpoint id>` for that run. On production, `npm run rbac:seed` adds missing permissions and staff roles.

## Backups

Before any risky change (bulk import, manual SQL, migration surgery):

1. **Neon branch snapshot** (instant, no data copied):
   ```
   neon branches create --project-id <project-id> --name pre-<change>-<yyyy-mm-dd> --parent production --no-compute
   ```
   Existing snapshot: `pre-baseline-2026-11-30`, taken 2026-11-30 23:24 IST.
2. **`pg_dump` file** (an offline copy). It needs `pg_dump` **version 18 or newer**; version 16 refuses a Postgres 18 server. Pass the direct URL without Prisma-only parameters (`schema=`, `pgbouncer=`, `connection_limit=`):
   ```
   pg_dump "<DIRECT_URL>" -F c -f backups/<name>.dump
   ```
   `backups/` is git-ignored. Dumps contain customer personal data: keep them private and delete old ones.

Neon also keeps point-in-time history (the retention window depends on the plan), so you can restore to a timestamp without a snapshot.

## Restore

**Whole branch, from a snapshot or a point in time.** Neon keeps the current state under a new name, so this can itself be undone.

```
neon branches restore production pre-baseline-2026-11-30 --project-id <project-id> --preserve-under-name production-before-restore
neon branches restore production production@2026-11-30T17:50:00Z --project-id <project-id> --preserve-under-name production-before-restore
```

The connection strings stay the same. Check with `npx prisma migrate status`, then the `migrate diff` command above.

**From a `pg_dump` file**, into an EMPTY database (pg_restore 18 or newer):

```
pg_restore --no-owner --no-privileges -d "<empty database URL>" backups/<name>.dump
```

The dump includes `_prisma_migrations`, so `npx prisma migrate status` afterwards should report the schema as up to date.

**One migration** (undo a schema change): see `docs/ROLLBACK.md`.

## Rebuild from empty

For a new environment (dev, test, staging) built from the repository alone. To bring production back after data loss, **restore** instead (above): a rebuild contains no real data.

```
# DATABASE_URL and DIRECT_URL point at the new, empty database
npx prisma migrate deploy                                  # all migrations, in order
npm run db:seed                                            # roles + permissions (local / SEED_ALLOW_REMOTE only)
npx tsx --env-file=.env scripts/import-pincodes.ts         # India Post PIN directory (add --source url to use the CSV mirror)
npx tsx --env-file=.env prisma/seed-pricing.ts             # states, demo RTO codes, TCS rule
npm run import:data-pack -- --pack "<path to the vehicle data pack>" --apply   # brands + models (as DRAFT)
npx prisma migrate diff --from-url "<new database URL>" --to-schema-datamodel prisma/schema.prisma --exit-code   # must exit 0
```

Variables already set in your shell take precedence over `.env` (for Prisma and for `--env-file`), so you can point these commands at the new database without editing `.env`.

A rebuilt database has no users. To create the first Super Admin, sign up at `/register`, then promote that account (replace the email):

```sql
UPDATE "User" SET role = 'SUPER_ADMIN' WHERE email = 'you@example.com';
DELETE FROM user_roles WHERE user_id = (SELECT id FROM "User" WHERE email = 'you@example.com');
INSERT INTO user_roles (id, user_id, role_id, assigned_by)
SELECT 'ur_' || u.id, u.id, r.id, 'bootstrap' FROM "User" u, roles r
WHERE u.email = 'you@example.com' AND r.key = 'SUPER_ADMIN';
```

Then sign in: staff accounts are sent to `/admin/setup-2fa` first. If `ADMIN_EMAILS` is set, it must include that email. Everything else (prices, articles, ads, dealers, publishing) is entered in Admin.

## Migration history

As of 2026-11-30 there are 9 migrations, from `0000_baseline` to `20261130173248_admin_hardening_rate_limit_audit`. Checked that day:

- production `migrate status`: all 9 applied, "Database schema is up to date";
- production vs `schema.prisma`: no difference;
- replaying all 9 into an empty database: succeeds, and the result matches `schema.prisma` exactly (`npm run db:check`);
- full rebuild (the commands above) on an empty Postgres: succeeds.

`20261128150721_phase2_rbac_security_audit` creates the RBAC, session, login-history, access-request and analytics tables. `20261128161545_phase2_fixes_rbac_2fa_recovery` adds the first roles and permissions to them.

Data change made by hand on production (2026-12-01, approved). It is reference data, not schema, so there is no migration for it; `prisma/seed.ts` creates the same row on new databases:

```sql
INSERT INTO "roles" ("id", "key", "name", "description", "is_system")
VALUES ('role_user', 'USER', 'Customer', 'Customer account. Grants no admin permissions.', true)
ON CONFLICT ("key") DO NOTHING;
```

From then on, `assignUserRoleIfExists()` gives every new customer this role at sign-up. Customers who signed up before have none. The role grants no permissions, and customers can't reach admin APIs whatever their roles (`requireStaffSession`).
