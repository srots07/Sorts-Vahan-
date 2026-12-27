# Sorts Vahan — Architecture

Next.js 16 (App Router, Turbopack) · React 19 · Prisma 6 on Neon Postgres · Tailwind 4. Image-only media — no WebGL / 3D (ADR-001, ADR-002).

## Directory map

| Path | What lives there |
| --- | --- |
| `src/app/` | Routes. Pages are server components; `api/` holds route handlers. |
| `src/lib/catalog.ts` | **Cached read layer.** Every public page reads through these `unstable_cache` helpers (cities, on-road rules, brands, slim model catalogue, model detail, dealers, ads, articles). Values are JSON-safe (dates as ms/ISO). |
| `src/lib/queries.ts` | Per-request helpers on top of the cache: current city (cookie), on-road rules, `computeModelPriceRange`, `toVehicleCard`. |
| `src/lib/home-data.ts` | Home-page data: `HomeCard` shape, trending (views in the last 7 days), recommendations, search-card facets. |
| `src/modules/pricing/` | **Location-based on-road pricing engine** (see “On-road pricing” below). The single source of truth for every price on the site. |
| `src/lib/onroad.ts` | Legacy flat-percentage calculator — deprecated, kept only for its unit tests. |
| `src/lib/emi.ts` | EMI maths. |
| `src/lib/env.ts` | **Server env**, zod-validated; fails fast at boot (`src/instrumentation.ts`). Every variable is listed in `.env.example`. Never import it from client code. |
| `src/lib/settings.ts` | Admin-editable settings (`SiteSetting` table), zod-validated with safe defaults: budget/body groups, social links. |
| `src/lib/hero-slides.ts` | Home hero slides (`HeroSlide` table): zod input schema, date-window filter, cached read (tag `hero-slides`) with a brand-banner fallback. |
| `src/lib/otp.ts` | Phone OTP for lead forms (hashed codes, expiry, attempt and send limits, signed 15-minute token). |
| `src/components/shell/` | App-wide client providers and UI: city picker, ⌘K command palette, theme cookie helpers, `PageEnhancers` (delegated card tilt + broken-image guard). |
| `src/components/home/` | Home sections (`sections.tsx`, server) and their building blocks (rails, tabs, cards, hero, search card). |
| `src/components/model/` | Model page header (`ModelHeader`) and the photo gallery: `MediaViewer` (category pills, colour swatches, thumbnails, swipe, optional 360° photo frames), `Lightbox` (fullscreen, swipe, pinch/wheel/double-click zoom), `gallery.ts` (pure logic, unit-tested). |
| `src/components/admin/HeroSlidesManager.tsx` | `/admin/settings`: add / edit / reorder / schedule hero slides; social links and budget groups below it. |
| `prisma/schema.prisma` | Data model. |
| `prisma/migrations/` | Prisma Migrate history (see “Schema changes”); rollback SQL in `docs/ROLLBACK.md`. |

## Data flow

1. A page (server component) calls `src/lib/*` helpers. They read from the **data cache** (`unstable_cache`), not Prisma directly. Cold misses query Neon; warm reads are in-memory.
2. **Registration location** = `gh_city` cookie (city → state) + `gh_loc` cookie (PIN, RTO), also saved on the signed-in user. Changing it (`/api/v1/locations/select` + `router.refresh()`) re-prices everything on the page.
3. **Invalidation:** admin write routes call `revalidateCatalog(...tags)` / `revalidateTag("site-settings")`, so the next request reads fresh data. Otherwise entries refresh every 2–60 minutes.
4. **Personal data** (recently viewed, recommendations) is client-side: model ids in `localStorage` (`sv_recent`) → `/api/personal` returns cards priced for the visitor's city.
5. **Trending** = `ViewEvent` rows (one per model page per browser session, via `/api/views`) counted over 7 days. It falls back to the editorial `popularity` score when there's no traffic.

## Catalogue seed data

Page reads never write to the database. The built-in car and bike brands, trucks, autos (with their pricing rules) and starter news are loaded on purpose:

```
npm run seed:catalog                        # dry run: shows the database and the steps
npm run seed:catalog -- --apply             # all steps
npm run seed:catalog -- trucks news --apply # some steps
```

Run it on a new database, after `npm run rbac:seed` and creating an admin user (news needs an author), and again after changing a seed list or its logos. It only adds missing records and never changes or deletes existing ones, with these points to know:

- A brand missing a seeded vehicle type gets the type added.
- A truck or auto with no photo at all gets the seed photo. Soft-deleted models are left alone.
- Hard-deleted records count as missing, so they come back.
- Rates and rules are skipped when the slot already has any row, including a retired rule.
- News is added only while fewer than 5 articles are published.
- A change to an existing entry in a seed list (price, text) is not applied to the database; edit it in the admin.

 A database listed in `PROTECTED_DATABASE_ENDPOINTS` also needs `--allow-protected`.

## Database additions (additive)

- `ViewEvent` — model views (trending).
- `SiteSetting` — admin settings (JSON, validated).
- `OtpChallenge` — OTP codes (hash only).
- `MediaKind`: `SPIN_360` (plain 360° photo frames). `Article`: `durationSec`, `viewCount`. `Lead`: `otpVerified`.
- `HeroSlide` — home hero banners: desktop/mobile image, optional muted video, headline, sub-headline, CTA + link, order, active, `startsAt`/`endsAt`.
- `Media.colourId` → `Colour` (nullable, `ON DELETE SET NULL`): photos of one paint colour. The admin wizard links photos to a colour by name (colours are recreated on each save).
- Removed (20261128_01): `Model.glbUrl`, `Model.usdzUrl`, `Model.hotspots`, `MediaKind.DEPTH`.

## Schema changes (Prisma Migrate)

Migrations live in `prisma/migrations/`. `0000_baseline` is the schema as it was before Prisma Migrate was adopted (it still has the 3D columns); `20261128000001_remove_3d` and `20261128000002_hero_slides` follow it. The dev database on Neon was baselined with `migrate resolve --applied`, with no reset and no data loss.

```
npm run db:migrate -- --name <change>   # dev: prisma migrate dev (creates + applies a migration; uses a temporary shadow DB)
npm run db:deploy                       # CI / production: prisma migrate deploy
npm run db:status                       # prisma migrate status
```

- Never use `prisma db push` or `migrate reset` against Neon. Migrate uses `DIRECT_URL` (unpooled); the app uses the pooled `DATABASE_URL`.
- A migration that drops data needs a backup step first (see `scripts/db/backup-3d.ts`). Rollback SQL for every migration is in `docs/ROLLBACK.md`.

## Search

`/api/search` searches the cached catalogue (fuzzy). The command palette (`shell/CommandPalette.tsx` → `searchCatalogue`) and the home search card (`home/SearchAutocomplete.tsx`) are the only callers, so swapping in Meilisearch means changing those fetchers. The UI stays the same.

## Leads & OTP

`LeadModal` → `POST /api/otp {action:"send"}` → code via the SMS provider → `POST /api/otp {action:"verify"}` → token → `POST /api/leads {…, otpToken}`. The lead API rejects submissions without a valid token for the same phone number. The default provider is a **console stub** (`OTP_PROVIDER=console`); add a real one in `getProvider()` in `src/lib/otp.ts`. Set `OTP_SECRET` in production.

## Theme

Dark first. The server renders `<html class="dark">` unless the `gh_theme` cookie is `light` (no flash). Colours are CSS variables in `globals.css` (`--bg`, `--surface`, `--surface-2` = panel-raised, `--border`, `--ink`, `--ink-muted`, `--accent`). Links and active pills use `--accent`: cyan `#00C2F0` in dark mode, `#0077A3` in light mode for AA contrast.

## Performance rules

- Pages stream: each home panel is its own `<Suspense>` with a same-size skeleton (no layout shift).
- Cards and images are server-rendered. Tilt and broken-image handling are one delegated client listener (`PageEnhancers`), not per-card components.
- Tabbed rails pass **card data** to the client `CardRail` and mount panels on first open, which keeps the HTML/RSC payload small.
- Below-the-fold panels use `content-visibility: auto` (`.cv-auto`).
- No WebGL and no animation library. Motion is CSS only: hero slides crossfade by opacity, gallery/lightbox swaps use the `.animate-fade-in` keyframe, cards hover-lift; all of it is disabled under `prefers-reduced-motion`.
- The first hero slide's `<img>` (inside an art-directed `<picture>`) is the LCP element: `loading=eager`, `fetchPriority=high`. Later slides mount only when first shown; a slide's video plays only while it is the current slide, desktop only, and never under reduced motion.
- Images: `SmartImage` resizes known hosts through the Next optimizer and serves other hosts as-is.

## On-road pricing (`src/modules/pricing`)

```
types.ts            shared types; money = integer paise; rule JSON amounts are rupees
rules/calc.ts       calc types: percent, slab (WHOLE | MARGINAL), fixed, cc_slab, kw_slab, gvw_slab (₹ fixed + ₹ per weight step by GVW band), percent_of_component, exempt
rules/select.ts     rule matching (state/national, vehicle type, fuel, usage, conditions, effective dates) + conflict detection
rules/schema.ts     zod schemas for rule JSON (admin editor, XLSX import)
insurance.ts        insurer quote (InsuranceQuoteProvider) → else estimate (OD on IDV + TP table + add-ons + GST)
engine.ts           calculateOnRoad(): pure, no I/O
location-data.ts    states (registration codes, Telangana = TG), city → district mapping, demo RTO seeds
server/data.ts      cached dataset (tag "pricing"), ex-showroom resolution, offers, registration location
server/calculate.ts POST /api/v1/pricing/on-road/calculate: validation, insurance quote, dealer-confirmed override, snapshot, cache
server/http.ts      rate limit + cache store (memory; Upstash Redis REST when UPSTASH_REDIS_REST_URL/TOKEN are set)
server/pincode-import.ts  India Post PIN directory import (states, districts, PINs, district cities, PIN→RTO defaults)
server/admin.ts     admin auth (DATA_ENTRY drafts, ADMIN verifies), audit, cache busting
```

**Order:** ex-showroom → road tax (+cess, green tax) → registration / RC / HSRP / hypothecation → insurance → TCS → FASTag → other → accessories → offers. Each component is computed once.

**Rule selection:** ACTIVE rules in force on the date that match state (or national), vehicle type, fuel, usage and conditions. For each component the highest priority wins, and a state rule beats a national rule at equal priority. Two equally ranked matches are a **conflict**: the component is reported as missing, never guessed.

**INCOMPLETE:** if road tax, registration or insurance has no rule (or conflicts), the result is `INCOMPLETE` with `missing[]` and **no total**. Cards fall back to a labelled ex-showroom price.

**Versioning:** rules, ex-showroom prices and offers carry `effective_from/effective_to`. Active rules are never edited: “New version” creates a DRAFT, and verifying it (a second person, ADMIN/SUPER_ADMIN) ends the overlapping rule at the new start date.

**Sample data:** the legacy `OnRoadRule` rows were migrated as ACTIVE rules with `is_sample = true` (badge “Estimate · sample rates”). Replace them state by state with verified rules in `/admin/pricing`.

**Data loading:**

```
npm run import:pincodes   # India Post PIN directory → states, districts, pin_codes, district cities
                          # source: data.gov.in API (resource 5c2f62fe-…) when DATA_GOV_IN_API_KEY is set, else CSV
npm run seed:pricing      # RTO demo seeds, sample rules, TCS, ex-showroom rows (idempotent)
```

Monthly refresh: `POST /api/v1/jobs/pincode-refresh` with `Authorization: Bearer $JOB_SECRET`. Call it from Inngest, Vercel Cron or any scheduler.

Daily DPDP job: `POST /api/v1/jobs/privacy-deletions` (same header) erases customer accounts whose 30-day deletion grace period has ended (`src/lib/privacy.ts`).

Hourly launch-alert job: `POST /api/v1/jobs/launch-alerts` (same header) emails "notify me" subscribers once their model is LAUNCHED (`src/lib/launch-alerts.ts`, sent once per alert via `LaunchAlert.notifiedAt`).

Daily news import: `POST /api/v1/jobs/news-import` (same header), or "Import latest news" in Admin → News & Reviews. Reads the public feeds listed in `src/modules/news/feeds.ts` and saves up to 5 recent stories per feed as **drafts**: headline, short excerpt, source name and link (never the full article or its photos). `news_feed_items` remembers every imported link, so a deleted draft is not imported again.

**Email** (`src/lib/mailer.ts`): Resend when `RESEND_API_KEY` is set, otherwise printed to the server console (and reported as not delivered). Used for leads (dealer + customer confirmation; a lead becomes `SENT` only after the dealer email is delivered), launch alerts, and a copy of contact messages to `SUPPORT_EMAIL`.

**Contact & inbox:** `/contact` posts to `/api/contact` → `contact_messages` → Admin → Inbox (`/api/admin/inbox`; dealer and older advertising enquiries → `dealers.manage`, the rest → `customers.view`).

**Uploads:** `/api/admin/upload` decides the file type from the bytes (`src/lib/media-sniff.ts`), rejects unsafe SVGs, and stores in Supabase Storage (dev fallback: `public/uploads/`, served with a sandboxing CSP). **Links** typed by staff are checked with `httpUrl` / `imageRef` / `linkRef` / `videoRef` (`src/lib/validation.ts`) and rendered through `safeHref`. Security headers, `robots.txt` and per-IP rate limits (`rateLimit` in `src/modules/pricing/server/http.ts`) cover the public APIs.

**Admin access:** every `/api/admin/*` handler calls `requirePermission(key)` / `requireStaffSession()` from `src/lib/rbac.ts` (RBAC role assignments only; `User.role` is display-only) and returns errors through `errorResponse()` (`src/lib/http-error.ts`). The permission per area is listed in `docs/PROGRESS.md` (2026-11-30).

**APIs:** `/api/v1/locations/{states,cities,pincodes/:pin,rtos,nearest,select}`, `/api/v1/pricing/{on-road/calculate,variants/:id/ex-showroom,offers,history,rules}`, `/api/v1/insurance/quote`. Admin: `/api/admin/pricing/{rules,rtos,import,dealer-confirmed}`.

**Tests:** `npm test` runs the engine unit tests and the golden tests (`tests/fixtures/pricing`: Kadapa AP04, Hyderabad TG09, Bengaluru KA01, Mumbai MH01). Add admin-verified dealer quotes to `dealer-quotes.json` to pin the engine to real quotations.

## Publishing & models without prices

- Imported models (e.g. the data pack) start as DRAFT and are hidden from every public page. **Admin → Cars / Bikes → "Publish selected"** (filter by brand / status, tick rows or "select all", confirm) calls `POST /api/admin/vehicles/publish`. It needs the `vehicles.publish` permission and a 2FA-verified session. Each draft goes live with the status its data source listed (LAUNCHED, or UPCOMING when the pack said so); non-drafts are skipped. It writes one `MODEL_PUBLISH` audit row per model and invalidates the catalogue cache. The same logic (`src/modules/catalog/publish.ts`) backs `npm run publish:models -- --as <admin email> <brand/model>… [--apply]` (dry run by default).
- A published model with no variants and no expected price is **unpriced** (`priceBasis: "NONE"`):
  - Cards say "Price coming soon" and show the brand logo on a white tile when there is no photo (`ModelThumb`).
  - Fuel comes from the data-pack line (`pack-meta.ts`), so `/electric` and the fuel filter work.
  - Budgets: the listing budget filter at "Any" keeps unpriced models; any set budget (slider, `?budget=` range, `/cars-under-N-lakh`) excludes them. "Sort: Price" puts them last in both directions.
  - The model page shows "On-road price coming soon", with no breakup, no EMI calculator and no JSON-LD offer.
- RBAC: permissions come only from role assignments. `npm run rbac:seed` creates missing permissions and system roles and gives SUPER_ADMIN every permission (additive; admin edits to other roles are kept).

## Testing & CI

```
npm run ci                 # lint → typecheck → unit → prisma migrate deploy → next build → e2e (pricing, media, publish)
npm run ci -- --no-e2e     # first four steps only
npm run test:e2e:pricing [baseUrl]   # against a running server (default http://localhost:3000)
npm run test:e2e:media   [baseUrl]
npm run test:e2e:publish [baseUrl]
```

- E2E suites (`scripts/e2e/*.e2e.mjs`, harness in `lib.mjs`) drive headless Chrome over the DevTools protocol, with no extra dependencies. **They never use sample data:** each creates its own fixtures through the admin APIs (brand, car, RTOs, PIN links, pricing rules made by one admin and verified by another, hero slide), using Prisma only where no admin API exists (insurance rates), and removes them at the end, newest first.
- Fixtures are scoped so they can't affect real pricing: a unique body type with `body_types` rule conditions at priority 917, a 7777 cc engine for the insurance rates, and RTO codes `MH999`/`TG999`/`AP999` linked as non-default.
- They sign in as two fixed service accounts, `e2e-maker@e2e.invalid` and `e2e-checker@e2e.invalid` (ADMIN). Each run sets a random password and a fresh TOTP secret, assigns the ADMIN RBAC role, and signs in with a real 2FA code; the password is scrambled again at the end. The accounts are kept because audit-log rows reference them. The suites run under `tsx` (`node --import tsx`) so the harness can reuse the app's TOTP-secret encryption, and they need seeded roles (`npm run rbac:seed`).
- Reference data is required: India Post PIN codes and cities (`npm run import:pincodes`).
- Unit tests run with `SKIP_ENV_VALIDATION=1` (set in `vitest.config.mts`); `env.test.ts` tests the validation itself.

