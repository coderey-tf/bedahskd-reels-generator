# Implementation Status — BedahSKD Remotion V2

Last updated: 2026-11-29

## Implemented in source

### WP-01 — Project Foundation
- [x] Original V1 ZIP preserved.
- [x] Extracted V1 source snapshot preserved.
- [x] New V2 project directory created.
- [x] TypeScript and Remotion entry composition scaffolded.
- [x] Exact direct dependency versions declared.
- [x] Node.js version, pnpm config (`.npmrc`, `pnpm-workspace.yaml`), gitignore, ESLint, and Prettier configuration included.
- [x] `pnpm-lock.yaml` generated and verified with `pnpm install --frozen-lockfile`.
- [x] Zod validation, ESLint, Remotion Studio, and golden-sample rendering verified; pre-existing TypeScript semantic typecheck errors and Vitest `tests/core.test.mjs` discovery failure remain open.

### WP-02 — Content Configuration
- [x] Zod content schema for Question Breakdown and Concept Explainer.
- [x] Number-sequence and arithmetic question contracts.
- [x] Concept content contract.
- [x] Golden sample migrated from V1.
- [x] Arithmetic and concept draft pilot configurations added.
- [x] Deterministic content registry generator.
- [x] SRT parser and generated millisecond caption cues.
- [x] Content resolver and Zod validation CLI.

### EPIC 02 — Timeline and Composition
- [x] Pure frame-based timeline calculator.
- [x] Transition overlap validation.
- [x] Dynamic composition metadata using content ID.
- [x] Reusable scene registry and renderer.
- [x] Question Breakdown and Concept Explainer template shells.
- [x] TransitionSeries-based fade transitions.

### EPIC 03 — Brand System
- [x] Centralized brand tokens.
- [x] Background, mascot, progress bar, info card, and scene frame components.
- [x] Safe-area constants.
- [ ] Final brand font approval and local font asset — pending product-owner approval; current implementation uses Arial/Helvetica fallback.

### EPIC 04 — Scene and Visualizer Library
- [x] HookScene.
- [x] QuestionScene.
- [x] OptionsScene.
- [x] ExplanationScene.
- [x] AnswerRevealScene.
- [x] CTAScene.
- [x] ConceptScene.
- [x] ExampleScene.
- [x] KeyTakeawayScene.
- [x] NumberSequence visualizer.
- [x] Arithmetic visualizer.
- [x] StepByStep visualizer.
- [x] Comparison, Table, and Diagram visualizers.
- [x] Generic VisualizerRenderer for configured comparison, table, diagram, and step-by-step data.

### EPIC 05 — Motion System
- [x] FadeUp.
- [x] ScalePop.
- [x] StaggerReveal.
- [x] CountUp utility.
- [x] Confetti overlay.
- [x] DrawLine, HighlightSweep, FocusTransition, and MascotReaction presets implemented and integrated into scene components.

### EPIC 06 — Audio and Captions
- [x] Independent voice-over and music tracks.
- [x] Configurable track volume and fade.
- [x] Caption-cue-based music ducking approximation.
- [x] Optional scene-timed sound effects.
- [x] SRT parsing and generated caption cues.
- [x] Dynamic sentence caption layer.
- [x] SRT export.
- [ ] Waveform-based voice activity detection and word-level timestamps — out of MVP.

### EPIC 07 — Rendering and Export
- [x] Programmatic Remotion bundling and rendering script.
- [x] Explicit overwrite protection.
- [x] Thumbnail generation using FFmpeg.
- [x] Social caption export.
- [x] Render manifest.
- [x] FFprobe post-render quality checks.
- [x] Golden sample MP4 rendering and post-render FFprobe QC (`tiu-deret-angka-001`) — PASS; arithmetic and concept pilot renders remain pending.

### EPIC 08 — Quality Assurance
- [x] Dependency-free smoke checks for all three content configurations.
- [x] Node native test suite: five core tests pass.
- [x] Timeline and SRT parser unit test source files.
- [x] Golden sample assertions.
- [ ] Vitest execution (`pnpm test`) — `tests/unit/*.test.ts` (10 tests) pass, but Vitest fails on `tests/core.test.mjs` (`node:test`).
- [ ] Full TypeScript semantic typecheck (`pnpm run typecheck`) — fails with 7 pre-existing/type-mismatch errors (`src/app/Root.tsx`, `src/schemas/video.schema.ts`, and `remotion@4.0.53` vs `@types/react@18.3.18`).
- [ ] Visual regression and rendered-frame review — golden sample rendered; frame-by-frame editorial review pending.

### EPIC 09 — Pilot Content
- [x] TIU Deret Angka golden sample.
- [x] TIU Aritmetika draft sample.
- [x] TWK Konsep draft sample.
- [ ] Three pilot MP4 renders and editorial approval — golden sample rendered; arithmetic/concept renders and content-owner review pending.

## Executed checks

- `pnpm run registry` — PASS; three content records registered and six golden-sample SRT cues embedded.
- `pnpm run smoke` — PASS; golden sample, arithmetic pilot, concept pilot, frame timing, transition validation, assets, V1 archive, and SRT structure checked.
- `pnpm run test:core` — PASS; five Node native tests cover golden sample, arithmetic pilot, concept pilot, transition errors, and SRT round-trip.
- `pnpm run validate -- --content <id>` — PASS for `tiu-deret-angka-001`, `tiu-aritmetika-001`, and `twk-konsep-001`.
- `pnpm run lint` — PASS.
- `pnpm run studio` — PASS (starts and serves HTTP 200).
- `pnpm run render -- --content tiu-deret-angka-001`, `pnpm run export -- --content tiu-deret-angka-001`, `pnpm run thumbnail -- --content tiu-deret-angka-001 --time 1`, `pnpm run qa -- --content tiu-deret-angka-001` — PASS.

## Failing checks

- `pnpm test` (`vitest run`) — `tests/unit/*.test.ts` pass (10/10), fails on `tests/core.test.mjs` because it uses `node:test`.
- `pnpm run typecheck` (`tsc --noEmit`) — fails with 7 TypeScript errors (`src/app/Root.tsx`, `src/schemas/video.schema.ts`, `src/components/shared/BrandMascot.tsx`, `src/systems/audio/AudioEngine.tsx`).

## Product-owner review required

- Confirm BedahSKD's approved local font.
- Confirm current website, Instagram handle, and tryout claims in the V1 CTA.
- Review the arithmetic sample and TWK concept sample before changing their status from `draft` to `approved`.
- Approve any final wording differences between V1 voice-over and visual copy.
