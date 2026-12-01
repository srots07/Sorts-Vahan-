# Sorts Vahan

An Indian portal for new cars and bikes: models, prices, comparisons, news, videos, dealers and leads, with an admin
panel for the team. The website and its backend (API routes, admin, scheduled jobs) are one Next.js 16 project.

This file lists every outside service the application uses, what each one is for, which settings it needs, and what is
still left to connect. Step-by-step deployment: [docs/DEPLOY.md](docs/DEPLOY.md). Database rules and backups:
[docs/DATABASE.md](docs/DATABASE.md).

## Services at a glance

| # | Service | What it does in this app | Needed? | Status (1 Dec 2026) |
|---|---|---|---|---|
| 1 | **Neon** (Postgres) | Main database: users, models, prices, leads, admin, audit logs | Required | ✅ Connected (`dev` branch on laptop, `production` branch for the live site) |
| 2 | **Supabase Storage** | Stores uploaded images and videos (admin uploads, profile pictures) | Required in production | ✅ Connected (buckets `media-dev` and `media`) |
| 3 | **Upstash Redis** | Rate limits (login, OTP, forms) and shared cache across servers | Strongly recommended | ✅ Connected |
| 4 | **Domain** | The site's address, e.g. `sortsvahan.in` | Required to go live | ⏳ Not done |
| 5 | **Resend** | Sends emails: login codes, contact-form copies, launch alerts | Required for email login | ⏳ Needs the domain first |
| 6 | **Vercel** | Hosts the website + backend, runs the 3 scheduled jobs | Required to go live | ⏳ Not done |
| 7 | **Google OAuth** | "Sign in with Google" button | Optional | ⏳ Not done |
| 8 | **data.gov.in** | Monthly refresh of the India Post PIN code list | Optional | ✅ Key set |

Check them all at any time with:

```
npm run check:services
```

It tests each connection, never prints a secret, and ends with `N failed, N warning(s)`. Fix every **FAIL**; **WARN**
lines are advice.

## Where settings go

| File / place | Used for | In git? |
|---|---|---|
| `.env` | Your laptop. Points at the Neon **dev** branch, never production. | No (ignored) |
| `.env.example` | Template listing every setting with placeholders. Copy it to `.env`. | Yes |
| `.env.production.local` | Production database URLs, kept on the laptop only for emergencies (commented out). | No (ignored) |
| Vercel → Settings → Environment Variables | The live site's settings. | No |

**The GitHub repository is public. Keys, passwords and tokens go only into `.env` and Vercel, never into code, docs or
chat.** If a key is ever shared by mistake, create a new one in that service and delete the old one.

## 1. Neon (database) ✅

- **What:** Postgres 18, accessed through Prisma. Region: Singapore.
- **Branches:**
  - `production`: the live data. Only the live site and deliberate `npm run db:deploy` runs touch it.
  - `dev`: a copy for the laptop. Personal data is replaced with fake values (`npm run db:anonymize-dev`). Uses its
    own login `sv_dev`, which does not work on production.
- **Settings:**

  | Variable | Where to get it |
  |---|---|
  | `DATABASE_URL` | Neon → branch → Connect → **Pooled** connection (host contains `-pooler`) |
  | `DIRECT_URL` | Same branch → **Direct** connection (used by migrations) |
  | `PROTECTED_DATABASE_ENDPOINTS` | Laptop only: production endpoint id. Scripts refuse to write to it. |
  | `DEV_DATABASE_ENDPOINT` | Laptop only: `dev` endpoint id (for the anonymiser) |
  | `SHADOW_DATABASE_URL` | Laptop/CI only: an empty, throw-away database for `npm run db:check` |
  | `SEED_ALLOW_REMOTE` | Laptop only: endpoint id(s) `npm run db:seed` may write to |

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

  | Variable | Where to get it |
  |---|---|
  | `SUPABASE_URL` | Supabase → Project Settings → API → Project URL (`https://<id>.supabase.co`) |
  | `SUPABASE_SERVICE_ROLE_KEY` | Settings → API Keys → **secret** key (`sb_secret_…`). Never the publishable key. Server only. |
  | `SUPABASE_STORAGE_BUCKET` | `media-dev` on the laptop, `media` in Vercel |

- **Before going live:** Supabase Pro plan and Storage → Settings → upload size limit **100 MB** (the Free plan caps
  files at 50 MB).

## 3. Upstash Redis (rate limits + cache) ✅

- **What:** counts requests so attackers can't spam login codes or forms, and shares cached prices between all server
  copies. Region: AWS `ap-southeast-1` (Singapore). Eviction **on** (every key expires by itself).
- **Without it:** limits fall back to the database / per-server memory. Fine on a laptop, weak on a busy live site.
- **Settings:**

  | Variable | Where to get it |
  |---|---|
  | `UPSTASH_REDIS_REST_URL` | Upstash → database → REST API → `.env` tab (starts with `https://`) |
  | `UPSTASH_REDIS_REST_TOKEN` | Same place. Set both or neither. |

- **Before going live:** switch to Pay-as-you-go (the Free plan allows 500k commands a month).

## 4. Domain ⏳

- Buy the domain (or use the one you own). It is added to Vercel after the first deploy; HTTPS is automatic.
- Emails are sent from `no-reply@sortsvahan.in` (`src/lib/mailer.ts`, `src/lib/email-otp.ts`). If the domain is
  different, change that address first.
- **Setting:** `NEXT_PUBLIC_SITE_URL="https://<your domain>"` (used in links, sitemap, emails). Redeploy after changing it.

## 5. Resend (emails) ⏳

- **What:** sends login codes, contact-form copies and launch alerts. Without it, email login does not work.
- **Steps:** Resend → Domains → add your domain → add the DNS records it shows (SPF, DKIM) at your domain registrar →
  wait for **Verified** → API Keys → create a key with *Sending access*.
- **Settings:**

  | Variable | Value |
  |---|---|
  | `RESEND_API_KEY` | from Resend (`re_…`) |
  | `SUPPORT_EMAIL` | optional: team inbox that gets a copy of contact / advertise messages |

- Test: `npm run check:services -- --email you@example.com` sends one real email.

## 6. Vercel (hosting) ⏳

- **What:** runs the website and backend. Region Singapore (`sin1`) and the 3 scheduled jobs are set in `vercel.json`:

  | Job | When |
  |---|---|
  | `/api/v1/jobs/launch-alerts` | every hour |
  | `/api/v1/jobs/privacy-deletions` | daily, 02:00 IST |
  | `/api/v1/jobs/pincode-refresh` | monthly, 2nd at 02:30 IST |

- **Steps:** sign up with the GitHub account that owns the repository, choose **Pro**, Add New → Project → import this
  repository, add the variables below, Deploy. Then Settings → Git → Production Branch = `integration/all`, and
  Settings → Build → Node.js 24. Full guide: [docs/DEPLOY.md](docs/DEPLOY.md).
- **Variables to add in Vercel (Production):**

  | Variable | Value |
  |---|---|
  | `DATABASE_URL`, `DIRECT_URL` | Neon **production** branch (pooled / direct) |
  | `AUTH_SECRET` | **copy from your laptop `.env`**: admin 2FA recovery codes depend on it |
  | `ENCRYPTION_KEY` | **copy from your laptop `.env`**: it unlocks the admins' 2FA. Back it up; losing it locks admins out. |
  | `NEXT_PUBLIC_SITE_URL` | `https://<your domain>` |
  | `ADMIN_EMAILS` | staff emails allowed into `/admin`, comma-separated |
  | `CRON_SECRET` | new random secret, at least 16 characters (Vercel sends it to the jobs) |
  | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | from Upstash |
  | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | from Supabase |
  | `SUPABASE_STORAGE_BUCKET` | `media` |
  | `RESEND_API_KEY` | from Resend |
  | `DATA_GOV_IN_API_KEY` | copy from your laptop `.env` |
  | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | optional, see below |
  | `SUPPORT_EMAIL` | optional |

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

| Variable | Notes |
|---|---|
| `AUTH_SECRET` | Signs sessions, at least 32 characters. Keep the same value everywhere (see Vercel table). |
| `OTP_SECRET` | Optional; falls back to `AUTH_SECRET`. |
| `ENCRYPTION_KEY` | AES-256 key for admin 2FA secrets. Back it up. |
| `OTP_STUB_ENABLED` | `true` on the laptop only (accepts code `1234`). Ignored in production. |
| `OTP_PROVIDER` | Phone (SMS) login codes. Only `console` exists today: codes are written to the server log, not sent. A real SMS provider (e.g. MSG91) still has to be added in `src/lib/otp.ts`. |
| `JOB_SECRET` | Optional: run a job by hand or from another scheduler (`Authorization: Bearer <JOB_SECRET>`). |

All settings are checked when the app starts (`src/lib/env.ts`); a wrong value stops it with a clear message.

## What is left before going live

- [ ] Replace the Supabase secret key and the Upstash token that were shared in chat (new key in `.env`, delete the old one).
- [ ] Push the code to GitHub (needs an account with write access to the repository).
- [ ] Decide and buy/confirm the domain.
- [ ] Resend: verify the domain, add `RESEND_API_KEY`.
- [ ] Phone login: add a real SMS provider (none is built in yet), or hide phone login until then.
- [ ] Vercel: create the project, add the variables, deploy, add the domain.
- [ ] Upgrade plans: Vercel Pro, Neon Launch, Supabase Pro (100 MB files), Upstash Pay-as-you-go.
- [ ] After the first deploy, run the tests in [docs/DEPLOY.md](docs/DEPLOY.md) step 5.

## Run it on your laptop

```
npm install            # also generates the Prisma client
cp .env.example .env   # then fill in the values (Neon dev branch)
npm run dev            # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / run it |
| `npm run lint`, `npm run typecheck`, `npm test` | Code checks and unit tests |
| `npm run ci` | Full check including end-to-end tests (refuses the production database) |
| `npm run check:services` | Tests every outside service listed above |
| `npm run db:status` | Shows which migrations are applied |
| `npm run db:migrate` | Creates a new migration (dev database only) |
| `npm run db:deploy` | Applies migrations (run on production on purpose, before deploying code) |
| `npm run db:check` | Fails if the migrations no longer match `prisma/schema.prisma` |
| `npm run db:seed` | Creates the role and permission records only (refuses production) |
| `npm run db:anonymize-dev` | Replaces personal data on the `dev` branch with fake values |
| `npm run import:pincodes` | Imports the India Post PIN code list |

All other data (models, prices, news, dealers) is added through the admin panel or the import scripts and lives only
in the database, not in the code.
