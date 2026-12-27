# Deploying Sorts Vahan

Everything to connect before the site goes live on its domain, in order. The website and its backend (API routes,
admin, jobs) are one Next.js project and deploy together to Vercel.

| Part | Service | Region |
|---|---|---|
| Website + backend (66 API routes, admin, jobs) | Vercel Pro | functions in Singapore (`sin1`, set in `vercel.json`) |
| Database | Neon (branch `production`) | Singapore |
| Uploaded images / videos | Supabase Storage | Tokyo (ap-northeast-1) |
| Rate limits + shared cache | Upstash Redis | AWS ap-southeast-1 (Singapore) |
| Email (login codes, leads, alerts) | Resend | — |
| Google sign-in (optional) | Google Cloud OAuth | — |

## 1. Create the accounts and collect the keys

Generate a random secret with: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`

**Neon** (already exists)
- Upgrade to the Launch plan. Production compute: turn **scale-to-zero off**, autoscaling about 0.5–4 CU. Leave `dev` scaling to zero.
- Production `DATABASE_URL` (pooled, host has `-pooler`) and `DIRECT_URL` (direct) are in your local `.env.production.local`, commented out.

**Supabase Storage**
- New project, region Singapore or Tokyo (Pro plan). Storage → Settings: set the upload file size limit to at least 100 MB.
- Settings → API Keys: copy the **service_role / secret** key (never the anon/publishable key).
- Use two buckets: `media` (production) and `media-dev` (your laptop). Create each with the right settings:
  `npm run check:services -- --setup-bucket` (with `SUPABASE_STORAGE_BUCKET` set to that bucket's name).
  It makes the bucket public (uploads are linked with public URLs), 100 MB, image/video types only.

**Upstash Redis**
- Create a Redis database in AWS ap-southeast-1 (Singapore). Copy the REST URL and REST token.
- Optional on your laptop (without it, limits are kept in memory, which is fine for one dev server).

**Resend**
- Domains → add **sortsvahan.in** and add the DNS records it shows (SPF, DKIM) at your domain registrar. Emails are
  sent from `no-reply@sortsvahan.in` (`src/lib/mailer.ts`); if your domain is different, change that address first.
- API Keys → create a key with *Sending access* for that domain.

**Google sign-in** (optional; without it the Google button on /login shows an error)
- Google Cloud Console → APIs & Services → Credentials → OAuth client ID (Web application).
- Authorised redirect URIs: `https://<your domain>/api/auth/google/callback` and `http://localhost:3000/api/auth/google/callback`.

**Domain**
- Buy it (or use the one you own). You will add it to Vercel in step 4.

## 2. Production settings (Vercel → Project → Settings → Environment Variables → Production)

| Variable | Value |
|---|---|
| `DATABASE_URL` | Neon production **pooled** URL |
| `DIRECT_URL` | Neon production **direct** URL |
| `AUTH_SECRET` | **copy from your local `.env`, don't make a new one**: admin 2FA recovery codes are hashed with it |
| `ENCRYPTION_KEY` | **copy from your local `.env`**: it decrypts the admins' 2FA secrets (losing it locks them out). Back it up. |
| `NEXT_PUBLIC_SITE_URL` | `https://<your domain>` (built into the pages: redeploy after changing it) |
| `ADMIN_EMAILS` | staff emails allowed into /admin, comma-separated |
| `CRON_SECRET` | random secret (Vercel Cron sends it to the 4 scheduled jobs) |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | from Upstash |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET` | from Supabase; bucket `media` |
| `RESEND_API_KEY` | from Resend |
| `SUPPORT_EMAIL` | optional: team inbox for contact-form copies |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | optional: Google sign-in |
| `DATA_GOV_IN_API_KEY` | copy from your local `.env` (monthly PIN refresh) |

Never set `OTP_STUB_ENABLED` in production. `PROTECTED_DATABASE_ENDPOINTS`, `DEV_DATABASE_ENDPOINT`,
`SEED_ALLOW_REMOTE` and `SHADOW_DATABASE_URL` are laptop-only. The repository is public: keys go only into Vercel,
never into code.

## 3. Check everything before deploying

```
npm run check:services                                   # your laptop settings (.env → dev branch)
npm run check:services -- --production --env .env.vercel # the production values, before pasting them into Vercel
npm run check:services -- --email you@example.com        # also send one real test email
```

For the second line, put the production values from step 2 in a temporary file `.env.vercel` (git-ignored), run the
check, then delete the file. It connects to production read-only (version, migrations, can the key decrypt 2FA).
Fix every FAIL line; WARN lines are advice.

## 4. Deploy

1. Push the code to GitHub. Vercel → Add New → Project → import `Sorts-Vahan-`. Framework: Next.js (detected).
   Settings → Build → Node.js version 24.
2. Add the variables from step 2, then Deploy. `postinstall` regenerates the Prisma client on every build.
3. Settings → Domains → add your domain and set the DNS records Vercel shows; HTTPS is automatic.
4. Settings → Functions: confirm the region is Singapore. Settings → Cron Jobs: 4 jobs listed (daily news import, launch
   alerts, daily 02:00 IST privacy deletions, monthly PIN refresh).
5. Set spend alerts in Vercel (Settings → Billing) and Neon.

Schema changes later: deploy migrations to production on purpose first (`npm run db:deploy` with production's
`DIRECT_URL` in that shell only, see `docs/DATABASE.md`), then deploy the code.

`npm run build` runs `prisma migrate deploy` before `next build`, so it starts with
`scripts/db/guard-build.mjs`: locally it refuses to run when `.env` (or the shell) points at an endpoint listed in
`PROTECTED_DATABASE_ENDPOINTS`. Vercel does not set that variable, so the production build is unaffected.

Catalogue seed data is not loaded by the build or by page visits. On a new database, or after changing a seed list,
run `npm run seed:catalog` (dry run), then `npm run seed:catalog -- --apply`, with that database's URLs.

## 5. After the first deploy, test

- `npm run check:services -- --production --env .env.vercel` again: the Domain section should now pass.
- Sign in as an admin with 2FA; open /admin.
- Admin → upload an image and a video larger than 5 MB (goes straight to Supabase).
- Contact form → the email arrives; sign in with an email code → the code arrives.
- Open a model page and a listing page from a phone on mobile data: they should load fast (pages are cached).
- Vercel → Cron Jobs → run "launch-alerts" once by hand: it returns `ok: true`.
