# Architecture Decision Records (ADR)

## ADR-001: Removal of 3D / WebGL Experience
- **Date:** 2026-11-28
- **Status:** Accepted
- **Context:** Initial prototype included Three.js / React Three Fiber 3D hero and model configurator scenes.
- **Decision:** Remove all 3D dependencies (`three`, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`, `postprocessing`), `components/three/*`, and 3D viewer modes. Replace with responsive high-resolution vehicle imagery, colour-swatch photo switching, and a plain 360° photo frame spinner where frames exist.
- **Reasons:**
  1. **Performance:** Eliminating WebGL and post-processing bundles improves mobile LCP, lowers JS payload, and removes GPU/FPS variance.
  2. **Cost:** Avoids paid 3D asset generation, hosting, and texture/GLB pipeline overhead.
  3. **Data availability:** Indian vehicle catalogues lack consistent, commercially licensed GLB/USDZ models across all cars, bikes, and scooters, whereas official OEM photos and galleries scale cleanly.


## ADR-002: 3D removal completed — schema, assets, dependencies
- **Date:** 2026-11-28
- **Status:** Accepted (completes ADR-001)
- **Context:** ADR-001 removed the 3D libraries and viewers, but leftovers remained: `Model.glbUrl` / `usdzUrl` / `hotspots`, `MediaKind.DEPTH`, Draco/Basis decoders, an HDRI and an empty `public/models/`, 3D-rendered hero posters, the unused `HomeScrollStory` (with `gsap`/`lenis` installed but never imported), 3D marketing copy and 3D credits.
- **Decision:** Remove all of them. Schema changes ship as the migration `20261128000001_remove_3d` (rollback in `docs/ROLLBACK.md`) with a data backup/restore script. Replace the hard-coded hero with admin-managed `HeroSlide`s, and give the model gallery per-colour photos (`Media.colourId`), thumbnails and a fullscreen lightbox with zoom.
- **Reasons:** Same as ADR-001: performance, cost and data availability. Also: dead code and dead columns mislead whoever adds data later (Part B data import).
- **Kept:** the plain 360° photo spinner (`Model.spin360Frames`, `MediaKind.SPIN_360`). It swaps pre-shot photos and has no 3D dependency.

## ADR-003: CSS motion instead of Framer Motion
- **Date:** 2026-11-28
- **Status:** Accepted
- **Context:** The brief asked for light Framer Motion fades. `framer-motion` was installed but no longer imported, so it was tree-shaken out of the bundle. Using it for the hero and gallery fades added about 49 KB gzipped to the home and model pages.
- **Decision:** Do the fades in CSS: an opacity crossfade for hero slides, a keyed `.animate-fade-in` keyframe for gallery and lightbox swaps, and Tailwind hover lift. `framer-motion` is uninstalled. The look is the same at about +1–2 KB gzipped for the whole new gallery and hero.
- **Revisit if:** we need gesture physics or layout animations that CSS can't do. Then use `LazyMotion` + `domAnimation` for just that component.

## ADR-004: Reversible SQL migrations alongside `prisma db push`
- **Date:** 2026-11-28
- **Status:** Superseded by ADR-005
- **Context:** The project has no Prisma Migrate history (it uses `db push`), but removing 3D drops columns and an enum value. That needs a backup and a way back.
- **Decision:** Each structural change ships as `prisma/sql/<date>_<n>_<name>/{up,down}.sql`, applied with `prisma db execute` and checked with `prisma migrate diff` (it must print an empty migration). Data that is dropped is backed up first (`scripts/db/backup-3d.ts`).
- **Revisit:** baseline Prisma Migrate (`migrate diff --from-empty` → `0_init`, `migrate resolve --applied`) before Part B adds its many catalogue and import tables.

## ADR-005: Prisma Migrate on Neon
- **Date:** 2026-11-28
- **Status:** Accepted
- **Decision:** Use Prisma Migrate (`migrate dev` locally, `migrate deploy` in CI/production); `db push` is removed from the scripts. The baseline is the pre-Part-A schema, so the 3D removal and hero slides stay in the history as real migrations. A fresh database replaying the history matches `schema.prisma`, checked with `migrate diff --from-migrations` against a temporary shadow database. The dev database was marked applied with `migrate resolve`. The database stays on Neon; Supabase is used for Storage only.
