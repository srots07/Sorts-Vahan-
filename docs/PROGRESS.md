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

## Next — Part B: free-first vehicle data integration
Not started. Waiting for review of Part A.
