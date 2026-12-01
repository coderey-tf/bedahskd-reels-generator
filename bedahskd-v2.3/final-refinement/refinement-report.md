# BedahSKD Remotion V2.3 — Final Refinement Report

**STAGING STATUS: VISUALS & HOOK COMPLETE — CTA VOICE PENDING GEMINI FREE TIER QUOTA RESET**

> All refinements are staged strictly in `bedahskd-v2.3/final-refinement/`. No existing V2.3 candidate files (`bedahskd-v2.3/full-voice-candidate/`), legacy V2.2 renders (`bedahskd-v2-refinement/`), or production assets (`public/content/`, `content/`) were overwritten.

---

## 1. Summary of Scope & Blocker Transparency

### Completed
1. **Priority 0 — Hook Voice Acting (`hook-voice-candidate.wav` & `hook-comparison.wav`):** Synthesized with approved Voice A (`voice_z2srhkjnghjm`, `gemini-3.8-flash-tts`), refined pause phrasing without speeding speech, mastered to `-16.0 LUFS` / `-1.5 dBFS` (`48 kHz` stereo), and verified cleanly via direct listening and Hook-to-Question splice audit.
2. **Priority 1 — Mascot Magnifying Glass Interaction:** Replaced the coarse blurred square overlay in `BrandMascot.tsx` with a deterministic clipped SVG optical lens overlay aligned to exact pixel geometry (`cx=70.4%, cy=20.2%, rx=10.1%, ry=12.6%`) inside `public/brand/mascot/maskot-bedah.webp` (`579x781`), synchronized across Hook, Question, Explanation, Answer Reveal, and CTA.
3. **Priority 2B — CTA Visual Presentation & Staged Motion:** Re-choreographed `CTAScene.tsx` (`headline -> offer -> chips/benefit/links -> CTA button + specular sheen -> mascot lens guide tether -> ~9.8s static reading hold`) without redesigning layout or shifting colors.
4. **Isolated Visual & Audio Staging Build (`video-refinement-preview.mp4` & `audio-refinement-preview.wav`):** Rendered full `2101`-frame (`70.033s`, `1080x1920`, `30 fps`, H.264 `yuv420p` + AAC `48 kHz` stereo) preview and inspected key frames across all scenes.

### External API Blocker (Priority 2A — CTA Voice Acting)
- **Status:** `cta-voice-candidate.wav` is **NOT YET GENERATED** (`ctaAudioStatus: "pending_quota"`).
- **Exact Error:** `Gemini API error on cta (429): Rate limit exceeded for model gemini-3.8-flash-tts (limit: 10 requests per day on Free Tier). Please retry in 1h22m34s or upgrade your tier at https://ai.dev/rate-limit.` (observed at `2026-11-30 13:37+07:00`).
- **Action Taken:** Preserved Voice A identity (`voice_z2srhkjnghjm`) and `gemini-3.8-flash-tts` model constraint strictly rather than switching to a different model or voice. `audio-refinement-preview.wav` and `video-refinement-preview.mp4` cleanly retain the untouched V2.3 baseline CTA narration (`56.953s–69.385s`) as an interim placeholder paired with the new CTA visuals.
- **Resume Command After Quota Reset (~15:00 WIB) or Tier Upgrade:**
  1. `node scripts/generate-refinement-voices.mjs --only cta`
  2. `node scripts/build-final-refinement.mjs`
  3. Re-render `video-refinement-preview.mp4` cleanly once `cta-voice-candidate.wav` and `cta-comparison.wav` are generated.

---

## 2. Changes Made

### Code Modified (Visual & Staging Support Only)
- `src/components/shared/BrandMascot.tsx` — Added optional `lensAccent`, `lensScanWindow`, and `lensPulseFrames` props; replaced the `left: '61%', top: '10%'` blur div with a clipped `<clipPath>` SVG optical lens overlay locked to the flattened `maskot-bedah.webp` glass opening (`cx=70.4%, cy=20.2%`) inside the character transform container.
- `src/components/shared/FocusCue.tsx` — Added optional `opacityMultiplier` prop for clean settle fades.
- `src/scenes/HookScene.tsx` — Added cyan-to-gold lens investigation scan (`frames 14..48`), `"tapi BANYAK yang keliru"` highlight sheen + focus cue synced to refined Hook contrast (`frame 50..87`), curved dashed lens tether (`fromX=291, fromY=87`), and challenge reaction (`frame 96`).
- `src/visualizers/NumberSequence.tsx` — Settled the `?` pulse and magnifying `FocusCue` smoothly after emphasis (`targetRevealFinishFrame + 48..76`) and faded the Explanation result ring cleanly (`+48..+72`).
- `src/scenes/QuestionScene.tsx` — Added `lensScanWindow`, `lensPulseFrames`, and curved gold `FocusTether` connecting from the owl's lens (`844, 63`) up toward `?` (`846, -42`), then fading to calm rest.
- `src/visualizers/DifferencePattern.tsx` — Added brief `+2` ladder step emphasis pulses synchronized to second-order arrows, `ATURAN POLA` sweep sheen at `+11`, and sequential subtle focus borders across `26`, `11`, and `37`.
- `src/scenes/ExplanationScene.tsx` — Corrected `FocusTether` source origin to exact lens coordinates (`863, 102`), synchronized multi-stage path (`+3..+9` -> `+2` ladder -> `= +11` -> `26 + 11 = 37`), and triggered `lensPulseFrames` across every mathematical discovery beat.
- `src/scenes/AnswerRevealScene.tsx` — Added restrained gold lens glint sweep and focus pulse (`lensAccent="gold"`, `lensScanWindow={[6, 36]}`, `lensPulseFrames={[8]}`).
- `src/scenes/CTAScene.tsx` — Staged reveal choreography (`0..92`), added diagonal button specular sheen + outer glow (`frames 56..94`), gold magnifying-glass guide tether (`832, 71` -> `398, 156`, fading completely by `frame 108`), leaving ~`9.8s` calm final hold (`frames 110..405`).

### Scripts & Staging Deliverables Created (`bedahskd-v2.3/final-refinement/`)
- `scripts/generate-refinement-voices.mjs` — Targeted Voice A (`voice_z2srhkjnghjm`) refinement synthesizer for Hook & CTA only (`--only hook|cta`).
- `scripts/build-final-refinement.mjs` — Silence-trimmed Hook assembler, two-pass `-16.0 LUFS` mastering, matched-loudness comparison builder (`hook-comparison.wav`), lossless silence-boundary splicer onto `voiceover-v2.3-candidate.wav`, music extension/ducking mixer, and selective SRT updater.
- `bedahskd-v2.3/final-refinement/hook-voice-candidate.wav` (`48 kHz` stereo PCM, `4.338s`, `832,974 B`, `-16.0 LUFS`, `-1.5 dBFS`)
- `bedahskd-v2.3/final-refinement/hook-comparison.wav` (`48 kHz` stereo PCM, `1,819,414 B`, `-16.0 LUFS` matched Original V2.3 Hook vs Refined V2.3 Hook)
- `bedahskd-v2.3/final-refinement/audio-refinement-preview.wav` (`48 kHz` stereo PCM, `70.033s`, `13,446,470 B`, `-16.0 LUFS`, `LRA 2.8 LU`, Peak `-1.5 dBFS`)
- `bedahskd-v2.3/final-refinement/captions-v2.3-refinement.srt` (`18` cues; only Hook cues 1–2 adjusted, cues 3–18 bit-identical to V2.3 baseline)
- `bedahskd-v2.3/final-refinement/video-refinement-preview.mp4` (`1080x1920`, `30 fps`, H.264 `yuv420p` @ `4,322.6 kbps` + AAC `48 kHz` stereo @ `251.3 kbps`, `70.033s`, `40,065,330 B`, `-16.0 LUFS`, Peak `-1.4 dBFS`)
- `bedahskd-v2.3/final-refinement/refinement-metadata.json` & `raw/hook-raw.wav` (`264,028 B`)

---

## 3. Preservation Verification

Timestamp and byte-size checks confirmed **zero modifications** to preserved assets:
- **Question (`04.920s–12.189s`), Options (`12.857s–24.804s`), Explanation (`25.377s–46.314s`), Answer Reveal (`47.033s–56.391s`) audio:** Extracted untouched directly from baseline `voiceover-v2.3-candidate.wav` across pure digital-silence boundary `4.700s` (verified via listening `0..8.5s` splice clip: zero click, zero gain mismatch, identical Voice A timbre).
- **Approved V2.3 Baseline (`bedahskd-v2.3/full-voice-candidate/`):** Preserved untouched (`audio-mix-preview.wav` `13,446,470 B`, `voiceover-v2.3-candidate.wav` `13,446,470 B`, `captions-v2.3-candidate.srt` `1,344 B`, `preview/video-candidate.mp4` `39,167,679 B`).
- **Original Production Stems & V2.2 Video:** Preserved untouched (`public/content/tiu-deret-angka-001/audio/voiceover.wav` `10,539,514 B`, `background-music.wav` `10,601,684 B`, `content/tiu/deret-angka-001/content.json` `4,469 B`, `captions.srt` `1,344 B`, `bedahskd-v2-refinement/video.mp4` `8,694,999 B`).
- **Transitions, Caption Styling, Background Music, Dimensions/FPS:** Preserved `FadeThroughBackgroundPresentation`, lower-third `CaptionLayer` style, `background-music.wav` bed (`0.34` base, `0.30` duck, `140 ms / 240 ms`), and `1080x1920 @ 30 fps`.

---

## 4. Quality Assurance Results

| Area / Check | Status | Details & Metrics |
| :--- | :--- | :--- |
| Hook voice acting (`hook-voice-candidate.wav`) | **PASSED** | Conversational smile + clear contrast on `"tapi banyak yang keliru"` + inviting challenge; `-16.0 LUFS`, `-1.5 dBFS`, `4.338s` inside `146`-frame window |
| Hook comparison (`hook-comparison.wav`) | **PASSED** | Matched `-16.0 LUFS` A/B confirmed improved curiosity & contrast with consistent Voice A identity |
| Hook -> Question splice & mix (`audio-refinement-preview.wav`) | **PASSED** | Verified `0..8.5s` splice seamless; `70.033s`, `-16.0 LUFS`, `LRA 2.8 LU`, Peak `-1.5 dBFS` |
| Mascot magnifying-glass interactions | **PASSED** | Inspected rendered frames across Hook (`1.80s`, `3.50s`), Question (`7.10s`, `11.50s`), Explanation (`28.50s`, `33.20s`, `38.10s`, `43.20s`), Answer Reveal (`47.10s`), CTA (`58.90s`, `65.00s`); fixed faint full-width rule in Hook (`v2`) |
| CTA visual presentation & settle hold | **PASSED** | Specular button sheen + lens guide cue complete cleanly by `frame 108`; `9.8s` static hold keeps `bedahskd.online` and `@bedahskd.cpns` sharp |
| Render package (`video-refinement-preview.mp4`) | **PASSED** | `1080x1920`, `30 fps`, H.264 `yuv420p`, `70.033s`, `40,065,330 B`, AAC `48 kHz` stereo, `-16.0 LUFS`, `-1.4 dBFS` |
| Automated checks (`smoke`, `core`, `vitest`, `validate`, `eslint`) | **PASSED** | Smoke (`7/7`), Core (`5/5`), Unit (`13/13`), Content validation (`VALID`), ESLint (`0` errors) after final edit |
| TypeScript check (`tsc --noEmit`) | **PRE-EXISTING FAIL (0 NEW)** | `7` pre-existing Remotion/`@types/react`/schema errors (`Root.tsx` ×2, `BrandMascot.tsx` ×1 ImgProps, `video.schema.ts` ×1, `AudioEngine.tsx` ×3) |
| CTA voice regeneration (`cta-voice-candidate.wav`) | **BLOCKED (QUOTA)** | Google Gemini Free Tier `10 requests/day` RPD limit hit on `gemini-3.8-flash-tts` (`429`); existing V2.3 CTA retained temporarily in preview |
| Final CTA loudness comparison (`cta-comparison.wav`) | **NOT TESTED** | Pending `cta-voice-candidate.wav` generation after API quota reset |
