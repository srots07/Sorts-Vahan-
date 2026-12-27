# Sorts Vahan

An Indian portal for new cars and bikes: models, prices, comparisons, news, videos, dealers and leads, with an admin
panel for the team. The website and its backend (API routes, admin, scheduled jobs) are one Next.js 16 project.

This file lists every outside service the application uses, what each one is for, which settings it needs, and what is
still left to connect. Step-by-step deployment: [docs/DEPLOY.md](docs/DEPLOY.md). Database rules and backups:
[docs/DATABASE.md](docs/DATABASE.md).

## Services at a glance

| #   | Service              | What it does in this app                                            | Needed?                  | Status (1 Dec 2026)                                                          |
| --- | -------------------- | ------------------------------------------------------------------- | ------------------------ | ---------------------------------------------------------------------------- |
| 1   | **Neon** (Postgres)  | Main database: users, models, prices, leads, admin, audit logs      | Required                 | ✅ Connected (`dev` branch on laptop, `production` branch for the live site) |
| 2   | **Supabase Storage** | Stores uploaded images and videos (admin uploads, profile pictures) | Required in production   | ✅ Connected (buckets `media-dev` and `media`)                               |
| 3   | **Upstash Redis**    | Rate limits (login, OTP, forms) and shared cache across servers     | Strongly recommended     | ✅ Connected                                                                 |
| 4   | **Domain**           | The site's address, e.g. `sortsvahan.in`                            | Required to go live      | ⏳ Not done                                                                  |
| 5   | **Resend**           | Sends emails: login codes, contact-form copies, launch alerts       | Required for email login | ⏳ Needs the domain first                                                    |
| 6   | **Vercel**           | Hosts the website + backend, runs the 4 scheduled jobs              | Required to go live      | ⏳ Not done                                                                  |
| 7   | **Google OAuth**     | "Sign in with Google" button                                        | Optional                 | ⏳ Not done                                                                  |
| 8   | **data.gov.in**      | Monthly refresh of the India Post PIN code list                     | Optional                 | ✅ Key set                                                                   |

Check them all at any time with:

```
npm run check:services
```

It tests each connection, never prints a secret, and ends with `N failed, N warning(s)`. Fix every **FAIL**; **WARN**
lines are advice.

## Where settings go

| File / place                              | Used for                                                                           | In git?      |
| ----------------------------------------- | ---------------------------------------------------------------------------------- | ------------ |
| `.env`                                    | Your laptop. Points at the Neon **dev** branch, never production.                  | No (ignored) |
| `.env.example`                            | Template listing every setting with placeholders. Copy it to `.env`.               | Yes          |
| `.env.production.local`                   | Production database URLs, kept on the laptop only for emergencies (commented out). | No (ignored) |
| Vercel → Settings → Environment Variables | The live site's settings.                                                          | No           |

**The GitHub repository is public. Keys, passwords and tokens go only into `.env` and Vercel, never into code, docs or
chat.** If a key is ever shared by mistake, create a new one in that service and delete the old one.

## 1. Neon (database) ✅

- **What:** Postgres 18, accessed through Prisma. Region: Singapore.
- **Branches:**
  - `production`: the live data. Only the live site and deliberate `npm run db:deploy` runs touch it.
  - `dev`: a copy for the laptop. Personal data is replaced with fake values (`npm run db:anonymize-dev`). Uses its
    own login `sv_dev`, which does not work on production.
- **Settings:**

  | Variable                       | Where to get it                                                           |
  | ------------------------------ | ------------------------------------------------------------------------- |
  | `DATABASE_URL`                 | Neon → branch → Connect → **Pooled** connection (host contains `-pooler`) |
  | `DIRECT_URL`                   | Same branch → **Direct** connection (used by migrations)                  |
  | `PROTECTED_DATABASE_ENDPOINTS` | Laptop only: production endpoint id. Scripts refuse to write to it.       |
  | `DEV_DATABASE_ENDPOINT`        | Laptop only: `dev` endpoint id (for the anonymiser)                       |
  | `SHADOW_DATABASE_URL`          | Laptop/CI only: an empty, throw-away database for `npm run db:check`      |
  | `SEED_ALLOW_REMOTE`            | Laptop only: endpoint id(s) `npm run db:seed` may write to                |

- **Rules:** schema changes only through migrations (`npx prisma migrate dev --name <change>` on dev, then
  `npm run db:deploy` on production). Never run `prisma db push` or `prisma migrate reset` against production.
- **Before going live:** Neon Launch plan; turn scale-to-zero **off** for production.

## 2. Supabase Storage (files) ✅

- **What:** only file storage. The database stays on Neon. Region: Tokyo (`ap-northeast-1`).
- **How uploads work:** the browser uploads straight to Supabase with a one-time signed link (so large videos skip
  Vercel's 4.5 MB request limit). The server then checks the file type, size and SVG safety and deletes anything bad.
- **Buckets:** `media` (live site) and `media-dev` (laptop). Public read, images and videos only.
  Create or fix a bucket with `npm run check:services -- --setup-bucket`.
- **Settings:**

  | Variable                    | Where to get it                                                                               |
  | --------------------------- | --------------------------------------------------------------------------------------------- |
  | `SUPABASE_URL`              | Supabase → Project Settings → API → Project URL (`https://<id>.supabase.co`)                  |
  | `SUPABASE_SERVICE_ROLE_KEY` | Settings → API Keys → **secret** key (`sb_secret_…`). Never the publishable key. Server only. |
  | `SUPABASE_STORAGE_BUCKET`   | `media-dev` on the laptop, `media` in Vercel                                                  |

- **Before going live:** Supabase Pro plan and Storage → Settings → upload size limit **100 MB** (the Free plan caps
  files at 50 MB).

## 3. Upstash Redis (rate limits + cache) ✅

- **What:** counts requests so attackers can't spam login codes or forms, and shares cached prices between all server
  copies. Region: AWS `ap-southeast-1` (Singapore). Eviction **on** (every key expires by itself).
- **Without it:** limits fall back to the database / per-server memory. Fine on a laptop, weak on a busy live site.
- **Settings:**

  | Variable                   | Where to get it                                                     |
  | -------------------------- | ------------------------------------------------------------------- |
  | `UPSTASH_REDIS_REST_URL`   | Upstash → database → REST API → `.env` tab (starts with `https://`) |
  | `UPSTASH_REDIS_REST_TOKEN` | Same place. Set both or neither.                                    |

- **Before going live:** switch to Pay-as-you-go (the Free plan allows 500k commands a month).

## 4. Domain ⏳

- Buy the domain (or use the one you own). It is added to Vercel after the first deploy; HTTPS is automatic.
- Emails are sent from `no-reply@sortsvahan.in` (`src/lib/mailer.ts`, `src/lib/email-otp.ts`). If the domain is
  different, change that address first.
- **Setting:** `NEXT_PUBLIC_SITE_URL="https://<your domain>"` (used in links, sitemap, emails). Redeploy after changing it.

## 5. Resend (emails) ⏳

- **What:** sends login codes, contact-form copies and launch alerts. Without it, email login does not work.
- **Steps:** Resend → Domains → add your domain → add the DNS records it shows (SPF, DKIM) at your domain registrar →
  wait for **Verified** → API Keys → create a key with _Sending access_.
- **Settings:**

  | Variable         | Value                                                                 |
  | ---------------- | --------------------------------------------------------------------- |
  | `RESEND_API_KEY` | from Resend (`re_…`)                                                  |
  | `SUPPORT_EMAIL`  | optional: team inbox that gets a copy of contact messages |

- Test: `npm run check:services -- --email you@example.com` sends one real email.

## 6. Vercel (hosting) ⏳

- **What:** runs the website and backend. Region Singapore (`sin1`) and the 4 scheduled jobs are set in `vercel.json`:

  | Job                              | When                                                                                              |
  | -------------------------------- | ------------------------------------------------------------------------------------------------- |
  | `/api/v1/jobs/launch-alerts`     | daily, 09:00 IST (Hobby plan limit; on Pro change it to every hour: `0 * * * *` in `vercel.json`) |
  | `/api/v1/jobs/privacy-deletions` | daily, 02:00 IST (also deletes unchecked uploads left in `staging/`)                              |
  | `/api/v1/jobs/news-import`       | daily, 06:30 IST (saves new feed stories as drafts to review)                                     |
  | `/api/v1/jobs/pincode-refresh`   | monthly, 2nd at 02:30 IST                                                                         |

- **Steps:** sign up with the GitHub account that owns the repository, choose **Pro**, Add New → Project → import this
  repository, add the variables below, Deploy. (Hobby is fine while developing; Pro before real users.) Then Settings → Git → Production Branch = `integration/all`, and
  Settings → Build → Node.js 24. Full guide: [docs/DEPLOY.md](docs/DEPLOY.md).
- **Variables to add in Vercel (Production):**

  | Variable                                             | Value                                                                                                 |
  | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
  | `DATABASE_URL`, `DIRECT_URL`                         | Neon **production** branch (pooled / direct)                                                          |
  | `AUTH_SECRET`                                        | **copy from your laptop `.env`**: admin 2FA recovery codes depend on it                               |
  | `ENCRYPTION_KEY`                                     | **copy from your laptop `.env`**: it unlocks the admins' 2FA. Back it up; losing it locks admins out. |
  | `NEXT_PUBLIC_SITE_URL`                               | `https://<your domain>`                                                                               |
  | `ADMIN_EMAILS`                                       | staff emails allowed into `/admin`, comma-separated                                                   |
  | `CRON_SECRET`                                        | **copy from your laptop `.env`** (Vercel sends it to the jobs)                                        |
  | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | from Upstash                                                                                          |
  | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`          | from Supabase                                                                                         |
  | `SUPABASE_STORAGE_BUCKET`                            | `media`                                                                                               |
  | `RESEND_API_KEY`                                     | from Resend                                                                                           |
  | `DATA_GOV_IN_API_KEY`                                | copy from your laptop `.env`                                                                          |
  | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`           | optional, see below                                                                                   |
  | `SUPPORT_EMAIL`                                      | optional                                                                                              |

  **Never** set these in Vercel: `OTP_STUB_ENABLED`, `PROTECTED_DATABASE_ENDPOINTS`, `DEV_DATABASE_ENDPOINT`,
  `SEED_ALLOW_REMOTE`, `SHADOW_DATABASE_URL`.

  Make a random secret: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`

- Check the production values before pasting them into Vercel: put them in a temporary `.env.vercel` file, run
  `npm run check:services -- --production --env .env.vercel`, then delete the file.

## 7. Google sign-in (optional) ⏳

- Google Cloud Console → APIs & Services → Credentials → OAuth client ID (Web application).
- Authorised redirect URIs: `https://<your domain>/api/auth/google/callback` and
  `http://localhost:3000/api/auth/google/callback`.
- Settings: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`. Without them the Google button shows an error.

## 8. data.gov.in (optional) ✅

- `DATA_GOV_IN_API_KEY`: data.gov.in → My account → API key. Used by the monthly PIN code refresh.
  `PINCODE_CSV_URL` is an optional CSV fallback.

## Other app settings

| Variable           | Notes                                                                                                                                                                            |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AUTH_SECRET`      | Signs sessions, at least 32 characters. Keep the same value everywhere (see Vercel table).                                                                                       |
| `OTP_SECRET`       | Optional; falls back to `AUTH_SECRET`.                                                                                                                                           |
| `ENCRYPTION_KEY`   | AES-256 key for admin 2FA secrets. Back it up.                                                                                                                                   |
| `OTP_STUB_ENABLED` | `true` on the laptop only (accepts code `1234`). Ignored in production.                                                                                                          |
| `OTP_PROVIDER`     | Phone (SMS) login codes. Only `console` exists today: codes are written to the server log, not sent. A real SMS provider (e.g. MSG91) still has to be added in `src/lib/otp.ts`. |
| `JOB_SECRET`       | Optional: run a job by hand or from another scheduler (`Authorization: Bearer <JOB_SECRET>`).                                                                                    |

All settings are checked when the app starts (`src/lib/env.ts`); a wrong value stops it with a clear message.

## What still needs to be added

Work through these in order. Each item says who does it, the steps, and the settings it adds. Tick the box when done.
`npm run check:services` shows the progress: every item removes a WARN line.

### A. Security clean-up (you, 5 min)

- [ ] **New Supabase secret key.** Supabase → Project Settings → API Keys → create a new **secret** key → put it in
      `.env` as `SUPABASE_SERVICE_ROLE_KEY` → delete the old key.
- [ ] **New Upstash token.** Upstash → database `sorts-vahan` → Settings → **Reset Password** → copy the new
      `UPSTASH_REDIS_REST_TOKEN` into `.env`.
- [ ] **Back up `AUTH_SECRET` and `ENCRYPTION_KEY`** from `.env` into a password manager. Losing `ENCRYPTION_KEY` locks
      every admin out of 2FA.
- [ ] **MongoDB Atlas** (created by mistake, not used): terminate the cluster and delete its database user.

### B. Code on GitHub (you, 2 min)

- [ ] Give a laptop GitHub account write access (repo → Settings → Collaborators → add it), or push as the repository
      owner: `git push origin integration/all`. Vercel can only deploy what is on GitHub.

### C. Domain (you)

- [ ] Buy the domain (or confirm the one you own), e.g. `sortsvahan.in`, at any registrar (GoDaddy, Hostinger, …).
- [ ] If it is **not** `sortsvahan.in`, change the sender address in `src/lib/mailer.ts` and `src/lib/email-otp.ts`.
- Adds: `NEXT_PUBLIC_SITE_URL="https://<your domain>"` (in Vercel; keep `http://localhost:3000` on the laptop).

### D. Resend, emails (you, 15 min + DNS wait)

- [ ] resend.com → sign up → Domains → **Add domain** → copy the DNS records (SPF, DKIM, optional DMARC) into your
      registrar's DNS settings → wait for **Verified**.
- [ ] API Keys → **Create** → _Sending access_ for that domain.
- [ ] Put it in `.env` as `RESEND_API_KEY`, then test: `npm run check:services -- --email you@example.com`.
- Adds: `RESEND_API_KEY`, optional `SUPPORT_EMAIL` (team inbox for contact-form copies).

### E. Admin access list (you, 1 min)

- [ ] Write the staff emails allowed into `/admin`, comma-separated:
      `ADMIN_EMAILS="owner@example.com,editor@example.com"`. Empty means any account with an admin role can enter.

### F. Scheduled jobs secret ✅ done on the laptop

- [x] `CRON_SECRET` is in `.env`. Copy the same value into Vercel (step H); Vercel Cron sends it to the 4 jobs.
- Optional: `JOB_SECRET` only if another scheduler or a person runs the jobs by hand.

### G. Phone login, SMS (needs code, not built yet)

- Phone login codes are only written to the server log today (`OTP_PROVIDER="console"`); no SMS is sent.
- [ ] Choose one:
  - **Add an SMS service**: sign up with an Indian SMS provider (e.g. MSG91), complete DLT registration (required in
    India for SMS templates), then a provider is added in `src/lib/otp.ts` with its keys as new settings; or
  - **Hide phone login** until then, so users sign in with email codes or Google only.

### H. Vercel, go live (you, 20 min)

- [ ] vercel.com → **Sign up with GitHub** (the account that owns the repository). **Hobby** (free) while developing;
      **Pro** before real users (see J).
- [ ] Add New → Project → import the repository. **Before Deploy**, open Environment Variables and add every row of the
      Vercel table in section 6 (production database URLs, the same `AUTH_SECRET` / `ENCRYPTION_KEY` / `CRON_SECRET` as
      `.env`, `SUPABASE_STORAGE_BUCKET=media`, …).
- [ ] Check the values first: put them in a temporary `.env.vercel`, run
      `npm run check:services -- --production --env .env.vercel`, fix any FAIL, delete the file.
- [ ] Deploy. Then Settings → Git → Production Branch = `integration/all`; Settings → Build → Node.js 24.
- [ ] Settings → Domains → add the domain → add the DNS records Vercel shows. HTTPS is automatic.
- [ ] Settings → Cron Jobs: 4 jobs listed. Settings → Billing: set a spend alert.

### I. Google sign-in (optional, you, 10 min)

- [ ] Google Cloud Console → APIs & Services → OAuth consent screen (app name, support email) → Credentials →
      **OAuth client ID** (Web application).
- [ ] Redirect URIs: `https://<your domain>/api/auth/google/callback` and `http://localhost:3000/api/auth/google/callback`.
- Adds: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (in `.env` and Vercel). Without them, hide or ignore the Google button.

### J. Upgrade plans before real traffic (you)

| Service  | Plan                                     | Why                                                                                                                                                                      |
| -------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Vercel   | Pro                                      | commercial use is not allowed on Hobby; Hobby runs scheduled jobs only once a day. After upgrading, set launch-alerts back to every hour in `vercel.json` (`0 * * * *`). |
| Neon     | Launch, production scale-to-zero **off** | no cold starts, backups / restore window                                                                                                                                 |
| Supabase | Pro, upload limit 100 MB                 | Free caps files at 50 MB and pauses idle projects                                                                                                                        |
| Upstash  | Pay-as-you-go                            | Free stops at 500k commands a month                                                                                                                                      |

### K. After the first deploy (you + Claude)

- [ ] `npm run check:services -- --production --env .env.vercel`: the Domain section passes.
- [ ] Sign in as an admin with 2FA → open `/admin` → upload an image and a video over 5 MB.
- [ ] Contact form → email arrives; email login → code arrives.
- [ ] Vercel → Cron Jobs → run `launch-alerts` by hand → `ok: true`.
- [ ] Open a model page on a phone on mobile data: it loads fast.

## Run it on your laptop

```
npm install            # also generates the Prisma client
cp .env.example .env   # then fill in the values (Neon dev branch)
npm run dev            # http://localhost:3000
```

| Command                                         | What it does                                                             |
| ----------------------------------------------- | ------------------------------------------------------------------------ |
| `npm run dev`                                   | Development server                                                       |
| `npm run build` / `npm start`                   | Production build / run it                                                |
| `npm run lint`, `npm run typecheck`, `npm test` | Code checks and unit tests                                               |
| `npm run ci`                                    | Full check including end-to-end tests (refuses the production database)  |
| `npm run check:services`                        | Tests every outside service listed above                                 |
| `npm run db:status`                             | Shows which migrations are applied                                       |
| `npm run db:migrate`                            | Creates a new migration (dev database only)                              |
| `npm run db:deploy`                             | Applies migrations (run on production on purpose, before deploying code) |
| `npm run db:check`                              | Fails if the migrations no longer match `prisma/schema.prisma`           |
| `npm run db:seed`                               | Creates the role and permission records only (refuses production)        |
| `npm run db:anonymize-dev`                      | Replaces personal data on the `dev` branch with fake values              |
| `npm run import:pincodes`                       | Imports the India Post PIN code list                                     |

All other data (models, prices, news, dealers) is added through the admin panel or the import scripts and lives only
in the database, not in the code.

## Team Roles & Login

For a lean team, Sorts Vahan uses **6 active roles** (all other `UserRole` enum values remain in the schema for future expansion):

| Role            | Who it is for    | What it can do                                                                                                                                    |
| --------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SUPER_ADMIN`   | Platform owner   | Full unrestricted access, including system settings, `users.manage`, and creating other `SUPER_ADMIN` accounts                                    |
| `ADMIN`         | Operations lead  | Full module access (catalog, pricing, RTOs, insurance, dealers, leads, staff creation) except granting `SUPER_ADMIN`                              |
| `DATA_ENTRY`    | Maker            | Creates draft vehicles, variants, specs, and draft road-tax/pricing rules (`vehicles.edit`, `pricing.rule.edit`)                                  |
| `DATA_REVIEWER` | Checker          | Reviews and approves/publishes vehicles, RTOs, and tax rules under the two-person rule (`vehicles.publish`, `pricing.rule.approve`, `rto.verify`) |
| `DEALER`        | Showroom partner | Manages dealer quotes and buyer leads (no `/admin` staff permissions)                                                                             |
| `USER`          | Public buyer     | Saved searches, price calculations, and launch alerts (no admin permissions)                                                                      |

- **How everyone logs in:** Sign in at `/login` with **email + password** (or **Email OTP** when `RESEND_API_KEY` is configured). TOTP 2FA is disabled by default (`REQUIRE_ADMIN_2FA=false`) and can be re-enabled later by setting `REQUIRE_ADMIN_2FA=true`.
- **Creating staff users:** Sign in as `SUPER_ADMIN` or `ADMIN`, open **`/admin` → Users & Roles**, and create a user with their role (`ADMIN`, `DATA_ENTRY`, `DATA_REVIEWER`, or `SUPER_ADMIN` if you are `SUPER_ADMIN`).
