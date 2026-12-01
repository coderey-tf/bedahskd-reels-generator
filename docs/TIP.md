# BedahSKD Remotion V2 — Technical Implementation Plan

**Version:** 1.0 · **Status:** Engineering execution reference · **Date:** 29 November 2026

## Architecture

`content JSON → generated registry/SRT cues → Zod validation → frame timeline → template → scene registry → reusable scenes/visualizers → audio and caption overlays → Remotion renderer → FFmpeg thumbnail → FFprobe QA → delivery package`.

## Project boundaries

- `content/`: editorial configuration.
- `src/schemas/`: runtime data contracts.
- `src/generated/`: generated content registry.
- `src/engine/timeline/`: pure frame arithmetic.
- `src/engine/rendering/`: scene registry and renderer.
- `src/templates/`: storytelling structures.
- `src/scenes/`: reusable scene components.
- `src/visualizers/`: educational visualizations.
- `src/systems/`: brand, motion, audio, captions, and layout.
- `scripts/`: registry, validation, render, export, thumbnail, and QA.
- `tests/`: unit and integration checks.
- `legacy/`: immutable V1 references.

## Implementation order

1. Foundation: preserve V1, initialize V2, pin dependencies, configure TypeScript and Remotion.
2. Content system: schema, golden sample, registry generator, resolver, validator.
3. Timeline: overlap calculator, transition rules, dynamic metadata, composition.
4. Brand system: tokens, typography fallback, mascot, background, safe area, reusable cards.
5. Scenes and visualizers: six core question scenes, concept scenes, and visualizer library.
6. Motion: entrance, stagger, scale, count, and scene emphasis utilities.
7. Audio/captions: independent tracks, SRT cue parsing, caption layer, export.
8. Production: Remotion bundling, MP4 rendering, thumbnail, manifest, FFprobe QA.
9. QA: schema, timeline, SRT, component, and integration tests.
10. Pilot release: TIU Deret Angka, TIU Aritmetika, and TWK Concept Explainer.

## Core technical rules

- All timing uses integer frames.
- Scene end frames are exclusive.
- Transition duration overlaps adjacent scenes once.
- Total duration = sum(scene durations) − sum(overlaps).
- The last scene has no outgoing transition.
- `cut` transitions have zero overlap; `fade` transitions use Remotion TransitionSeries.
- Reusable scenes never contain video-specific question or answer data.
- All asset paths are relative and validated.
- Draft content may be rendered for review but is not publication-approved.
- Existing output is never overwritten without explicit `--overwrite`.

## Commands

```bash
pnpm run registry
pnpm run smoke
pnpm run validate -- --content tiu-deret-angka-001
pnpm run studio
pnpm run render -- --content tiu-deret-angka-001
pnpm run export -- --content tiu-deret-angka-001
pnpm run thumbnail -- --content tiu-deret-angka-001
pnpm run qa -- --content tiu-deret-angka-001
pnpm test
pnpm run typecheck
pnpm run lint
```

## Release gates

- Foundation: project starts and V1 is preserved.
- Engine: schema, registry, resolver, timeline, and dynamic composition work.
- Visual: reusable templates, scenes, and visualizers work.
- Production: audio, captions, rendering, export, and QA work.
- Release: three pilot videos pass editorial and technical review.

## Current execution caveat

Dependencies are installed and locked with `pnpm-lock.yaml`, and registry generation, smoke checks, `pnpm run test:core`, content validation (`pnpm run validate`), ESLint (`pnpm run lint`), Remotion Studio, and golden-sample MP4 rendering + FFprobe QC (`tiu-deret-angka-001`) pass. Pre-existing `pnpm run typecheck` errors and Vitest (`pnpm test`) discovery of `tests/core.test.mjs` remain open, and pilot videos still require full editorial and technical review before marking production-ready.
