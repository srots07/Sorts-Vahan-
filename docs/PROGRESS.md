# Progress

## 2026-11-28 — Part A: 3D removed (stopped for review)

**Done**
- Removed every 3D leftover. Files: `public/draco/`, `public/basis/`, `public/hdri/`, `public/models/`, `public/hero/` (posters rendered from the old 3D scene), `src/components/HomeScrollStory.tsx` (unused), a stale `node_modules/@react-three/`. Dependencies: `gsap`, `lenis` (never imported), `framer-motion` (ADR-003). Schema: `Model.glbUrl`, `usdzUrl`, `hotspots`, `MediaKind.DEPTH`. Code and copy: hotspot props, `glbUrl` in the admin vehicle API, “3D” in titles, meta, footer, about, i18n and credits, the `.glass-3d` CSS.
- Migration `prisma/sql/20261128_01_remove_3d` (up/down) plus `scripts/db/backup-3d.ts`. Backed up 60 `hotspots` rows (seed data, never rendered). Round trip tested on the dev DB: down + restore brought back 60/60 rows and `DEPTH`; up again leaves a schema diff of zero.
- Home hero: admin-managed `HeroSlide`s (migration `20261128_02_hero_slides`). Desktop/mobile image, optional video, headline, CTA + link, order, active dates, at `/admin/settings`, with APIs `/api/admin/hero-slides[/id]` (zod, admin-only, audit-logged). The CSS crossfade carousel pauses on hover/focus and stays still under reduced motion. The search card (Cars | Bikes, New | Used, filter chips) still overlaps it. With no live slide, the brand banner shows.
- Model gallery: category pills (Overview, Exterior, Interior, Dashboard, Seats, Boot; only those with photos), colour swatches that swap to that colour's photos (`Media.colourId`; falls back to `Colour.imageUrl`, then the general photos), thumbnail strip, swipe, and a fullscreen lightbox (swipe, pinch/wheel/double-click/button zoom, pan, Esc, focus return). The admin wizard can tag a photo with a colour.
- `/admin/settings` now also shows the existing social and budget settings, which had no screen before.
- Lint: 18 errors / 285 warnings → 0 / 0. Most came from the deleted decoder files. The rest were fixed, or suppressed with a reason where the fix belongs elsewhere (see Follow-ups).
- Tests: unit 34 → 43 (gallery logic, hero schedule + validation). New `npm run test:e2e:media`: 26/26.

**Follow-ups**
- `VehicleWizardModal` resets its state in effects (3 lint suppressions). Remount it with a `key` instead.
- Admin vehicle DELETE revalidates the listings but not the model page path or the `models` cache tag.

## 2026-11-28 — Prerequisites for Part B (steps 0–5)

- **0. State check:** code, schema and the Neon dev DB agree. The 3D columns are dropped, `MediaKind` has no `DEPTH`, `HeroSlide` and `Media.colourId` exist, the hero is `HomeHero` + `getHeroSlides()`, the package manager is npm, and the unit count was 43 + 1 skipped (34 was the count before Part A).
- **1. Git:** Part A committed (`chore: remove 3D (Part A)`). Work continues on `feature/data-integration`. `.env*` (except `.env.example`) and `backups/` are git-ignored.
- **2. Prisma Migrate:** `0000_baseline` (the pre-Part-A schema), then `20261128000001_remove_3d` and `20261128000002_hero_slides`. A shadow-DB replay matches both `schema.prisma` and the dev DB. The dev DB was marked applied with `migrate resolve` (no reset, no data loss). `db:push` is gone; the scripts are `db:migrate`, `db:deploy` and `db:status`. Rollback SQL is in `docs/ROLLBACK.md`.
- **3. Env:** `src/lib/env.ts` (zod, fails fast at boot via `src/instrumentation.ts`) and `.env.example`, including `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and `SUPABASE_STORAGE_BUCKET` (Storage only; the DB stays on Neon).
- **4. Deps:** `@types/node` is now `^24`, so `npm install` and `npm ci` work without `--legacy-peer-deps` (checked on a fresh clone).
- **5. Tests:** both e2e suites create and delete their own fixtures (pricing 31/31, media 27/27). `npm run ci` passes end to end.
  - Bug fixed along the way: `PATCH /api/admin/pricing/rtos` (link a PIN to an RTO) always failed because the `remove` flag was passed to Prisma `create`.

**Open**
- Steps 6–7 of the prerequisites brief were cut off and haven't been received.
- `npm audit`: 5 high (`xlsx` has no fixed release on npm; `effect` and `deepmerge-ts` come from Prisma's tooling). Not addressed yet.
- Insurance OD / third-party rates have no admin API (seed + e2e fixtures only).

## 2026-11-29 — Listings show published models without prices (branch feature/vehicle-data-pack)

- **Admin "Publish selected"** in Cars / Bikes (brand + status filters, select all, confirm), plus `npm run publish:models`. It needs `vehicles.publish` and a 2FA-verified session, and is audit-logged.
- **Unpriced published models on public pages:**
  - "Price coming soon", with a brand-logo tile instead of a stock photo.
  - Listed fuels drive the `/electric` and fuel filters.
  - Budget "Any" keeps them; a set budget excludes them. Price sort puts them last.
  - The model page shows "On-road price coming soon" with no breakup.
  - Home cards, `/search`, metadata and JSON-LD no longer show ₹0.
- **First batch published (12, all LAUNCHED, no prices yet):** Hero Splendor Plus, Honda Activa, Honda Shine 100, Bajaj Pulsar 150, Royal Enfield Classic 350, TVS Apache RTR 160, TVS Jupiter, Maruti Swift, Hyundai Creta, Tata Nexon, Tata Punch, Mahindra Scorpio N. The 60 sample models stay hidden (step 3 skipped by decision).
- **Fixes along the way:**
  - The `?budget=` deep link never applied (the regex lacked `\d`).
  - The RBAC seeder left SUPER_ADMIN with 4 of 26 permissions; nobody held `vehicles.publish`.
  - Deleting a brand or model didn't invalidate the cached catalogue (deleted models stayed listed for up to 5 min).
- **Tests:** unit 95 (+ pack-line parsing, budget/sort rules, unpriced card, publish plan). E2E pricing 31/31, media 27/27, new publish suite 19/19. The harness now does real 2FA logins.

**Open**
- **Security (pre-existing):** `/api/admin/*` routes don't check `twoFaVerified`, so a password-only admin session can call them; only `/admin` pages enforce 2FA. The new publish endpoint does check it.
- Hero, Bajaj, TVS and Royal Enfield still have generated text-avatar "logos" (the pack only had placeholders); upload real logos.
- `/electric` is empty until an EV is published.
- The default article cover image (an Unsplash photo) returns 404 upstream.

## 2026-11-30 — Audit fixes: admin ↔ customer ↔ site wiring

**Security**
- Passwordless sign-in (email code, magic link, Google) is refused for staff accounts, and `setup2fa` no longer replaces an enabled authenticator — together these allowed an admin takeover with only the email inbox. "Disable 2FA" is now "reset authenticator": it needs a current code and sends the session back to setup.
- Every session has a revocable `admin_sessions` row (customers too — password login for customers was broken because the row was missing). Wrong 2FA codes count toward the lockout; a lockout no longer ends existing sessions. Session cookies are `secure` in production.
- The email-OTP `devCode` is returned only with `OTP_STUB_ENABLED=true` outside production, and never for staff accounts.

**Admin permissions (RBAC is now the only source)**
- All `/api/admin/*` routes use `requirePermission` (`src/lib/rbac.ts`); the role enum grants nothing. Map: vehicles/brands/catalog/import → `vehicles.view|edit|publish` (status changes and deletes need `publish`); articles + hero slides → `content.manage`; ads → `ads.manage`; site settings → `settings.manage`; leads → `leads.manage`; reviews → `content.manage`; spec reports → `vehicles.edit`; customers → `customers.view` (+ `customer.pii.view` to unmask, `customer.privacy.manage` to suspend); dealers → `dealers.manage`; pricing rules → `pricing.rule.edit|approve`; RTOs → `rto.edit`; dealer quotes → `vehicles.price.approve`; offers → `pricing.rule.edit`; insurance → `insurance.manage`; accessories → `charges.manage`; cities → `rto.edit`.
- The dashboard shows only permitted tabs; lead phone numbers are masked without `customer.pii.view`. Approving an access request assigns the RBAC role. Errors come back as 400/401/403/404/409/500 (`src/lib/http-error.ts`) and show in red.

**Admin features**
- Fixed: Create Article / Create Ad always failed (relative image paths). Ads now have image, link, CTA, targeting and dates; articles have cover image and publish date.
- New tabs: Customers (search, suspend/reactivate, launch-alert subscribers) and Dealers (add/edit/delete). Pricing page: offers, insurance TP/OD rates, accessories, cities (`/api/admin/pricing/extras`). Staff can request a role from Account.
- Price edits (quick edit, bulk XLSX with server-side preview, wizard, Excel import) also write `ex_showroom_prices`, so on-road prices change. The wizard keeps variant ids (price history, leads, quotes survive an edit) and remounts fresh on each open. The Excel import no longer sets live models back to DRAFT and rejects a slug owned by another brand.
- Admin writes invalidate the cached catalogue (`revalidateCatalog`) so edits show at once.

**Customer account ↔ site**
- Reviews need a login (anonymous reviews were filed under a real customer) and use the stars the owner picks; "helpful" counts once per browser, approved reviews only.
- Launch alerts, saved price calculations ("Save this price" on the breakdown), saved comparisons ("Save comparison" on /compare) and recent searches (/search) are now saved to the account; account links fixed.
- DPDP: daily `POST /api/v1/jobs/privacy-deletions` (Bearer `JOB_SECRET`) erases accounts after the 30-day grace period; admin completion only for pending DELETE requests, never staff.

**Site**
- /compare presets only show models that are live; `/honda-bikes` shows Honda Two-Wheelers; DRAFT variants are not priced for the public; the header's Admin link is staff-only.

**Tests:** unit 109 (+10), e2e pricing 31/31, media 27/27, publish 19/19, admin-2fa 30/30, plus a 23-check smoke run of the fixed flows.

**Open**
- All 600 models are DRAFT after the 2026-11-30 19:56 IST data-pack re-import; publish them from Admin → Cars / Bikes.
- No model has variants or prices yet; add them with the wizard or the catalogue import.
- Set `JOB_SECRET` and schedule the daily privacy job; set `OTP_STUB_ENABLED=false` when not testing; the Super Admin account has no 2FA yet.

## 2026-11-30 (later) — Second pass: what was still missing

- **New:** Contact + Advertise forms → Admin → Inbox (migration `20261130150000_contact_messages`); dealer emails for leads and customer confirmations; launch-alert emails (job + migration `20261130150100_launch_alert_notified`); "Needs attention" counters on the admin overview; customers can change/set a password and sign out one device; pricing page shows only the tabs and buttons the person may use.
- **Security:** upload type from file bytes (no HTML/script disguised as images, safe SVG only, CSP on `/uploads`); `javascript:` links blocked in brochure, NCAP report, rule source, ad, hero and article video fields (zod `url()` allowed them) and at render time; JSON-LD escaped (`</script>` in a title could inject code); login `?next=` limited to site paths; per-IP rate limits on login, register, reset, email codes, leads, alerts, reviews, spec reports, contact and ad events; ad impressions/clicks deduplicated per visitor per hour; security headers + `robots.txt`.
- **Fixes:** draft and not-yet-due stories were readable by direct link; "Scheduled" stories never went live; sitemap listed future stories and empty brands; spec reports / ad events / leads with bad ids returned 500.
- **Tests:** unit 115, e2e 107/107 on a production build, 39 smoke checks.

## 2026-11-30 (late) — Migration history check, seed safety, drift guard

- **History is sound, no squash needed.** A brief reported that replaying migrations failed at `20261128161545` because nothing created `roles`. Its list missed `20261128150721_phase2_rbac_security_audit`, which creates `roles` and the other RBAC, session and analytics tables. Checked:
  - production `migrate status`: all 9 applied, up to date;
  - production vs `schema.prisma`: empty diff;
  - all 9 replayed into an empty Postgres: no errors, identical to `schema.prisma`;
  - full rebuild (migrate deploy → seed → PIN import → pricing seed): passes, diff exit 0.
  Production was not written to.
- **Backups:** Neon branch `pre-baseline-2026-11-30` and `backups/prisma_migrations-2026-11-30.csv`. No `pg_dump` file: the server is Postgres 18 and the only local `pg_dump` is 16.
- **Seed (`prisma/seed.ts`):**
  - refuses `NODE_ENV=production`, protected endpoints and any remote database not in `SEED_ALLOW_REMOTE` (`scripts/db/targets.mjs`);
  - clears user-linked tables before users;
  - seeds RBAC reference data plus a `USER` customer role (no permissions; hidden from the admin role editor, can't be given permissions);
  - gives each seeded user its role and sets status and 2FA explicitly.
  The role lists moved to `src/lib/rbac-catalog.ts`, which has no imports; `rbac.ts` re-exports them.
- **Drift guard:** `npm run db:check` (`scripts/db/check-drift.mjs`, needs `SHADOW_DATABASE_URL`), the `.github/workflows/db-check.yml` CI job (throwaway `postgres:18`), and an optional step in `npm run ci`. Docs: `docs/DATABASE.md` and a README note.

## 2026-12-01 — USER role on production, dev branch, ci guard

- Decisions: keep the 9-migration history (no squash). Production got one approved row: `roles` `role_user` / `USER` / Customer, with 0 permissions (`ON CONFLICT DO NOTHING`). After the insert: 15 roles, 26 permissions, 105 role-permission links, 5 user-role rows (only the new role was added). New customers now get this role at sign-up.
- Neon branch `dev` created from production: 9 migrations applied, no schema diff, has the `USER` role. Its URLs are in the git-ignored `.env.dev`. Local `.env` must point at `dev`, never at production (`.env.example`, `docs/DATABASE.md`, README).
- `PROTECTED_DATABASE_ENDPOINTS` (the production endpoint) is set in local `.env`. `npm run ci` now refuses `migrate deploy` (and so build + e2e) against a protected endpoint.

## 2026-12-01 (later) — dev branch hardening

- `public/brand-logos/` restored (76 files had been deleted in the working tree; never committed).
- Local `.env` now points at `dev`. The production URLs are in the git-ignored `.env.production.local`, commented out, because Next.js loads that file for `next build` / `next start`. Checked with `@next/env`: `next dev` and `next build`/`next start` both resolve to `dev`, and so does the Prisma CLI.
- `npm run db:anonymize-dev` (`scripts/db/anonymize-dev.mjs`) runs only against exactly `DEV_DATABASE_ENDPOINT` and never a protected endpoint. Run on `dev`: 1 customer anonymised (password removed), 35 `login_history` and 33 `admin_sessions` rows deleted. Production checked unchanged.
- Dev-only role `sv_dev`, created with SQL on `dev` (`scripts/db/dev-role.sql`). It owns all 60 tables and 24 enums there, and is used in `.env`. Its login is refused by production. `GRANT neondb_owner TO sv_dev` isn't possible on Postgres 16+ / Neon, hence the ownership transfer.
- The repository is public: the Neon project, endpoint and branch ids were replaced with placeholders in the docs. That change was folded into the unpushed commit, so the ids never reached GitHub.

## 2026-12-01 (later) — No sample data in code

- `prisma/seed.ts` no longer holds or loads sample data. Removed: 60 sample models, 35 brands, 32 articles, 6 ads, 20 dealers, 10 cities, sample pricing rules, reviews, a lead and four demo logins with public passwords. Its delete-everything step is gone too.
- It now only creates the RBAC reference data (26 permissions, 14 staff roles, `USER` role). It is additive and safe to re-run, and keeps the production/remote guard.
- The rebuild procedure (`docs/DATABASE.md`) now loads real data with the import scripts. The first Super Admin is created by promoting a registered account.

## 2026-12-01 (later) — Ready for Vercel

- `vercel.json`: functions in Singapore (`sin1`, next to Neon) plus 3 cron jobs: launch alerts hourly, privacy deletions daily at 02:00 IST, PIN refresh monthly. The jobs accept Vercel Cron (GET with `CRON_SECRET`) as well as `JOB_SECRET` (`src/lib/job-auth.ts`).
- Admin uploads go straight from the browser to Supabase through a one-time signed URL, then the server checks the stored bytes and deletes bad files. This is needed because Vercel caps a request at 4.5 MB, and uploads allow 10 MB images and 100 MB videos. Without Supabase (local dev) uploads still go through the server. Shared helpers: `src/lib/storage.ts` (server) and `src/lib/media-upload.ts` (browser).
- `postinstall: prisma generate` (Vercel caches `node_modules`). Supabase images are resized by Next.
- `npm run check:services` (`scripts/check-services.mjs`) tests settings, Neon (including whether `ENCRYPTION_KEY` decrypts the admin 2FA secrets), Upstash, Supabase (including a real signed-upload round trip), Resend and the domain. Guide: `docs/DEPLOY.md`.
- Finding: recovery codes are HMAC-hashed with `AUTH_SECRET`, so production must keep the current `AUTH_SECRET` and `ENCRYPTION_KEY`.

## 2026-12-06 — Review fixes

- Lint: fixed the `react-hooks/set-state-in-effect` error in `EmiCalculatorWidget`; the parent already remounts it by variant key, so the reset effect was unnecessary.
- CI: added `.github/workflows/ci.yml` (lint, typecheck, unit tests, and a production build against a throwaway Postgres). The schema-drift check stays in `db-check.yml`.
- `/api/views` is now rate-limited per IP and deduplicated per IP + model (one count per 30 minutes), closing the unauthenticated write/spam path. Google OAuth start/callback are rate-limited too.
- Rate limiting is unified: `src/modules/pricing/server/http.ts` now delegates to the shared Upstash/Postgres limiter in `src/lib/rate-limit.ts`.
- XLSX import (`/api/admin/catalog/import`) rejects files over 10 MB and sheets over 5,000 rows. `xlsx` is now SheetJS's patched 0.20.3 build (pinned tarball; the npm registry copy is frozen at 0.18.5). After the dependency refresh, `npm audit --omit=dev` is down to 4 high — all from Prisma's tooling (`effect`/`deepmerge-ts`), which needs a breaking Prisma 7 upgrade.
- `npm audit fix` (non-breaking) also cleared the `cross-spawn` critical advisory in the dev tree.
- Security headers: added HSTS; `script-src` no longer allows `'unsafe-eval'` in production (dev keeps it for HMR). `'unsafe-inline'` stays because Next injects inline bootstrap scripts without a nonce.
- `npm run build` now refuses to run when `.env`/the environment points at a `PROTECTED_DATABASE_ENDPOINTS` target, so a local build cannot migrate production.
- `vitest.config.mts` removes the ESM/CJS warning; `engines.node` documented; `test:e2e:admin-2fa` script added; DEPLOY route count corrected to 66.
- Closed the 2026-11-29 open item about `/api/admin/*` not checking 2FA: `src/proxy.ts` already enforces `isTwoFaValid` for those paths.

## Next — Part B: free-first vehicle data integration
Not started. Waiting for review of Part A.
