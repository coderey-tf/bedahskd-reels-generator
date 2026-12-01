# BedahSKD Remotion V2

A data-driven educational Reels production system built with Remotion, React, TypeScript, and Zod.

**Current implementation:** V2 production architecture and source implementation are in place, dependencies are managed exclusively with `pnpm` (`pnpm-lock.yaml`), and Remotion Studio plus golden-sample MP4 rendering (`tiu-deret-angka-001`) have been verified.

## Product architecture

- Content configuration: `content/**/content.json`
- Schema and content contracts: `src/schemas/`
- Generated content registry: `src/generated/content-registry.ts`
- Timeline engine: `src/engine/timeline/`
- Templates: `src/templates/`
- Reusable scenes: `src/scenes/`
- Educational visualizers: `src/visualizers/`
- Brand, motion, audio, and captions: `src/systems/`
- Rendering/export scripts: `scripts/`

### Requirements

- Node.js `>=22.16.0 <23` (`22.16.0` in `.nvmrc`)
- `pnpm@12.18.0` (declared in `package.json` `packageManager`)
- FFmpeg and FFprobe available on `PATH` for rendering, thumbnail generation, and post-render QC
- Network access to the npm registry for first-time dependency installation

Direct dependencies are pinned to exact versions (`saveExact: true` in `pnpm-workspace.yaml` and `save-exact=true` in `.npmrc`), and `pnpm-lock.yaml` is the single lockfile for dependency resolution. `pnpm-workspace.yaml` also approves required `esbuild` build scripts via `allowBuilds`.

### Installation

```bash
nvm use
pnpm install
```

For reproducible CI or clean environments:

```bash
pnpm install --frozen-lockfile
```

### Development

```bash
# Generate the deterministic registry and parse SRT cue files
pnpm run registry

# Build and launch the internal desktop-first Studio app (http://127.0.0.1:4173)
pnpm run app

# Or run local API + Vite HMR dev server separately (API :4173, UI :4174)
pnpm run studio:api
pnpm run studio:web

# Build static UI bundle only (outputs to dist-studio/)
pnpm run build:ui

# Open Remotion Studio
pnpm run studio
```

### Internal Local Studio App

The internal BedahSKD Reels Studio (`pnpm run app`) runs strictly on `127.0.0.1` (`localhost`) for laptop editorial production without any cloud render or external data upload:

- **Project Library:** Search and filter Reels by category (`TIU`, `TWK`, `TKP`), template, editorial status (`Draft`, `Review`, `Approved`), render status, and archive state; duplicate sample `tiu-deret-angka-001` or create new `Question Breakdown` / `Concept Explainer` projects.
- **Schema Editor & 9:16 Preview:** Live `@remotion/player` preview reflecting unsaved editor state with scrubber, scene-jump pills, subtitle toggle, frame/duration readout (`30 FPS`), draggable/reorderable scene timeline, local audio/SFX/ducking controls, SRT cue editor (import/export), and CTA configurator (`bedahskd.online`).
- **Local Output & FFprobe QA:** Configurable local output directory (default `dist/<content-id>/`), explicit confirmation before overwriting existing source files or `video.mp4`, live render progress logs, and automated FFprobe/FFmpeg QA (`quality-report.json`).

### Validation

```bash
# Validate one content item using Zod and check assets
pnpm run validate -- --content tiu-deret-angka-001
```

### Testing

```bash
# Run dependency-free structural and timeline smoke checks
pnpm run smoke
pnpm run test:core

# Static checks and unit tests
pnpm run typecheck
pnpm run lint
pnpm test
```

### Rendering

#### Reel Tryout dari satu JSON

```powershell
pnpm render:reel --config reels/q32.json
pnpm render:reel --config reels/q34.json
```

Salin konfigurasi contoh di `reels/` untuk menambah soal. Isi soal, opsi A–E, kunci, dan pembahasan persis dari spreadsheet Tryout 1. Tulis lima baris narasi untuk hook, soal, opsi, pembahasan, dan jawaban. Gunakan baris keenam dari contoh sebagai CTA tetap. `kampanye` bisa diisi khusus untuk tracking Threads dan secara default mengikuti nomor soal.

Perintah menghasilkan MP4 1080×1920 pada 30 fps, cover dari scene pertama, timeline JSON, dan caption Instagram serta Threads di `out/`. Enam PNG dari Remotion tersimpan di `public/scenes-<id>/` dan audio di `public/audio/<id>/`. FFprobe mengukur durasi WAV untuk menyusun sembilan segmen. Remotion merender PNG satu per satu dan FFmpeg menyusun MP4 dengan satu thread encoder.

- Windows memakai TTS bahasa Indonesia yang terpasang. Verifikasi lokal memakai Microsoft Andika.
- `--audio-dir <folder>` memakai enam rekaman `line1.wav` sampai `line6.wav`.
- `--tts gemini` memakai konfigurasi Gemini proyek dan mengirim teks narasi ke layanan tersebut.
- `--scenes-only` menghasilkan enam PNG untuk memeriksa layout tanpa membuat audio atau MP4.
- `--overwrite` mengganti MP4 yang sudah ada. Jika Chrome terpasang dan Remotion perlu diarahkan ke sana, set `REMOTION_BROWSER_EXECUTABLE` ke lokasi `chrome.exe`.

Template Tryout punya layout khusus Analogi Verbal dan layout kartu teks untuk topik lain seperti Soal Cerita. Template Question Breakdown di `content/` menyediakan visual khusus deret angka dan aritmetika. Template Concept Explainer menyediakan alur materi dan contoh. Ketiganya dirender melalui composition `BedahSKDReel`.

#### Konten Studio V2

```bash
# Render a draft or approved content item
pnpm run render -- --content tiu-deret-angka-001

# Replace an existing render only with explicit permission
pnpm run render -- --content tiu-deret-angka-001 --overwrite

# Export SRT, social caption, and render manifest
pnpm run export -- --content tiu-deret-angka-001

# Generate a thumbnail from the rendered MP4
pnpm run thumbnail -- --content tiu-deret-angka-001 --time 1

# Inspect rendered MP4 metadata and write quality-report.json
pnpm run qa -- --content tiu-deret-angka-001
```

## Content items

Three draft examples are included:

1. `tiu-deret-angka-001` — migrated V1 golden sample; includes V1 narration, music, and sentence-level SRT.
2. `tiu-aritmetika-001` — arithmetic percentage example; no narration asset is assigned.
3. `twk-konsep-001` — concept explainer example about the function of a constitution; requires subject-matter review before publication.

All examples are marked `draft`. A successful render does not mean the educational content or product claims are approved for publication.

## Golden sample reference

- Sequence: 2, 5, 10, 17, 26
- Differences: 3, 5, 7, 9
- Next difference: 11
- Result: 37
- Correct option: C
- Original V1 duration: 1,803 frames at 30 FPS
- Original scene start frames: 0, 181, 356, 692, 1,143, 1,411

The six V1 scene PNGs are retained under `public/reference/v1-scenes/` for visual comparison only. They are not used as the main scene renderer.

## Audio and captions

Voice-over and background music are independent tracks. The narration mix is retained only as a reference asset and is not played together with the stems. Ducking uses configured caption cue windows as a practical approximation of speech activity; it is not waveform-based voice activity detection. The existing SRT has sentence-level timing only, so word-level highlighting is not fabricated.

## Rendering pipeline

The render script uses `@remotion/bundler` and `@remotion/renderer`. It refuses to overwrite an existing MP4 unless `--overwrite` is passed. After a successful MP4 render it generates the thumbnail, SRT, social caption, render manifest, and FFprobe/FFmpeg QA report as one delivery package.

## Output structure

```text
dist/<content-id>/
├── video.mp4
├── thumbnail.png
├── captions.srt
├── social-caption.txt
├── render-manifest.json
└── quality-report.json
```

## Important caveats

- `pnpm-lock.yaml` is committed/generated and verified with `pnpm install --frozen-lockfile`.
- Remotion Studio and golden-sample (`tiu-deret-angka-001`) bundling, MP4 rendering, thumbnail generation, export, and FFprobe QC have been verified; pilot items `tiu-aritmetika-001` and `twk-konsep-001` have passed content validation (`pnpm run validate`) and remain draft until rendered and reviewed.
- `pnpm run typecheck` currently reports pre-existing TypeScript errors (`src/app/Root.tsx`, `src/schemas/video.schema.ts`, and `remotion@4.0.53` vs `@types/react@18.3.18` prop types).
- `pnpm test` (`vitest run`) passes all 10 unit tests in `tests/unit/` but fails on `tests/core.test.mjs`, which uses `node:test` and is executed via `pnpm run test:core`.
- V1 CTA claims and visible copy require product-owner confirmation.
- Draft arithmetic and TWK examples require editorial review before publication.
- The font system currently uses an Arial/Helvetica fallback because the supplied V1 archive did not include a local font file. Approve and bundle the final brand font before production release.
