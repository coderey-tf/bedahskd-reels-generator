# BedahSKD Remotion V2 — Build Report

Date: 29 November 2026

## Delivery

This build contains the V2 source implementation and three draft content configurations. The original V1 ZIP, extracted source snapshot, mascot, cover, six scene reference images, audio stems, voice-over script, and SRT are preserved.

## Implemented source systems

- Project foundation and generated content registry.
- Zod schemas for Question Breakdown and Concept Explainer.
- Content validation CLI.
- Pure frame-based timeline calculator and overlap validation.
- Dynamic Remotion composition metadata.
- Reusable template timeline and scene registry.
- Question Breakdown and Concept Explainer templates.
- Nine reusable scene components.
- NumberSequence, Arithmetic, StepByStep, Comparison, Table, and Diagram visualizers.
- Brand tokens, background, mascot reactions, progress bar, information cards, and safe-area layout.
- Motion presets for fade-up, scale-pop, stagger, count-up, draw-line, highlight sweep, focus transition, and mascot reaction.
- Multi-track voice-over/music/SFX engine with caption-cue-based ducking approximation.
- SRT parser, generated caption cues, dynamic caption layer, optional word timing support, and SRT export.
- Programmatic Remotion bundling and MP4 render pipeline.
- Thumbnail generation, social caption export, render manifest, and FFprobe/FFmpeg post-render QA.
- Three draft content items: TIU Deret Angka, TIU Aritmetika, and TWK Concept Explainer.
- PRD, TIP, architecture, and content-authoring documentation.

## Checks performed

| Check | Result |
|---|---|
| Content registry generation | PASS — 3 content records |
| Dependency-free smoke test | PASS |
| Node native core tests | PASS — 5 tests |
| Golden sample answer consistency | PASS |
| Golden sample timeline | PASS — 1,803 frames |
| Golden sample scene starts | PASS — 0, 181, 356, 692, 1,143, 1,411 |
| Arithmetic sample structure/result | PASS |
| Concept sample structure | PASS |
| SRT parsing and round-trip | PASS — 6 cues |
| Asset and V1 archive presence | PASS |
| JavaScript syntax checks | PASS |
| TypeScript syntax transpilation | PASS — 55 files, no syntax diagnostics |
| Relative local import checks | PASS |
| Source JSON parsing | PASS — all 3 content files |

## Verification update (pnpm migration)

The project has been migrated to `pnpm@12.18.0` with `pnpm-lock.yaml` generated and verified via `pnpm install --frozen-lockfile`. Note that `@remotion/*` dependencies were bumped from `4.0.0` to `4.0.53` because `@remotion/transitions@4.0.0` does not exist on the npm registry.

Verified with `pnpm`:

- `pnpm install` / `pnpm install --frozen-lockfile` — PASS
- `pnpm run registry`, `pnpm run smoke`, `pnpm run test:core` — PASS
- `pnpm run validate -- --content tiu-deret-angka-001` (plus `tiu-aritmetika-001` and `twk-konsep-001`) — PASS
- `pnpm run lint` — PASS
- `pnpm run studio` — PASS (starts and serves HTTP 200)
- `pnpm run render -- --content tiu-deret-angka-001`, `pnpm run export`, `pnpm run thumbnail`, `pnpm run qa` — PASS

Remaining failures observed during verification:

- `pnpm run typecheck` (`tsc --noEmit`) — FAIL (7 TypeScript errors across `src/app/Root.tsx`, `src/schemas/video.schema.ts`, `src/components/shared/BrandMascot.tsx`, and `src/systems/audio/AudioEngine.tsx`)
- `pnpm test` (`vitest run`) — FAIL on `tests/core.test.mjs` (`node:test` file picked up by Vitest; all 10 tests in `tests/unit/*.test.ts` pass)

## Draft content warning

All three content items are marked `draft`. The TIU Deret Angka content is migrated from V1. The arithmetic and TWK concept examples are technical pilot content and require academic/editorial review. The V1 CTA claims also require confirmation before publication.

## Known product refinements

- Approve and bundle the final BedahSKD font; current code uses Arial/Helvetica fallback.
- Resolve the pre-existing `tsc --noEmit` errors and Vitest test discovery mismatch (`tests/core.test.mjs`).
- Review the first rendered frames and tune visual spacing, audio levels, and animation pacing.
- Approve the content and CTA before changing any content status to `approved`.
