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
- `npm run test:e2e:pricing` fails 8/12 on the current dev DB because all sample models (incl. `/tata-cars/nexon`) were soft-deleted on 2026-11-28 12:31 via “delete samples”. Not caused by Part A. The e2e needs its own fixture model, like `media.e2e.mjs`.
- Admin vehicle DELETE revalidates the listings but not the model page path or the `models` cache tag.
- `npm install` needs `--legacy-peer-deps` (`@types/node@^20` vs `vitest@5`, which wants ≥ 22). Bump `@types/node`.
- No `src/lib/env.ts` or `.env.example` exists, and there were no 3D env keys. Part B adds `lib/env.ts`.

## Next — Part B: free-first vehicle data integration
Not started. Waiting for review of Part A.
