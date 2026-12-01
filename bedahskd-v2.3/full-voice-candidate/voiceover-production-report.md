# BedahSKD Remotion V2.3 — Full Voice-Over Candidate Production Report

**STATUS: CANDIDATE GENERATED — AWAITING USER APPROVAL**

> This report documents the isolated V2.3 Indonesian voice-over candidate generated under **VOICE IDENTITY: AB** for review. No existing V2.2 production audio, script, SRT, content JSON, V2.1 `dist/` output, or V2.2 `bedahskd-v2-refinement/` render was modified or overwritten.

---

## 1. Selected Voice Direction & Provider Configuration

- **Approved Direction:** `VOICE IDENTITY: AB`
- **Permanent Narrator Identity:** **Voice A — Warm Conversational Tutor** (`voiceId: "voice_z2srhkjnghjm"`) maintained strictly across all 6 scenes without mixing speaker identities.
- **Model & Endpoint:** `gemini-3.8-flash-tts` via Google Gemini Interactions API (`v1beta/interactions`), requesting `audio/wav` at `24,000 Hz` (`id-ID`, `male`).
- **Performance Direction Calibration (`speech_metadata.style`):**
  - **Scene 1 — Hook:** Voice B-inspired energetic Reels opening inside Voice A (`"energetic, curious, engaging Indonesian tutor, brisk upbeat hook with conversational warmth"`).
  - **Scene 2 — Question:** Clean conversational prompt (`"warm, clear, natural conversational Indonesian tutor"`).
  - **Scene 3 — Options:** Brisk, rhythmic multiple-choice delivery (`"clear, rhythmic, confident Indonesian tutor reading multiple choice options smoothly"`).
  - **Scene 4 — Explanation:** Voice C-inspired calm mathematical clarity inside Voice A (`"calm, patient, intelligent tutor, measured slower pace, clear emphasis on mathematical reasoning"`).
  - **Scene 5 — Answer Reveal:** Steady reveal and key takeaway (`"confident, warm, reassuring tutor with a satisfied reveal tone, steady teaching reminder"`).
  - **Scene 6 — CTA:** Genuine conversational invitation (`"warm, friendly, conversational Indonesian tutor extending a genuine invitation, never a hard-sell ad"`).

---

## 2. Scene-by-Scene Pacing & Timing Comparison (30 FPS)

The V2.3 candidate preserves natural un-rushed speech pacing across every scene rather than compressing narration into the legacy `60.100s` (`1803` frames) V2.2 timeline:

| Scene | V2.2 Frames (Overlap) | V2.3 Raw WAV | V2.3 Trimmed WAV | V2.3 Start Frame | V2.3 Frames (Overlap) | Speech Offset (Global) | Mastered Clip Size |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `01` Hook | `189` (`8`) | `4.650s` | `4.338s` | `0` | `146` (`8`) | `0.120s` | `832,918 B` |
| `02` Question | `183` (`8`) | `7.740s` | `7.410s` | `138` | `244` (`8`) | `4.920s` | `1,422,718 B` |
| `03` Options | `344` (`8`) | `12.100s` | `11.938s` | `374` | `383` (`8`) | `12.857s` | `2,292,078 B` |
| `04` Explanation | `459` (`8`) | `21.290s` | `21.071s` | `749` | `658` (`8`) | `25.377s` | `4,045,670 B` |
| `05` Answer Reveal | `277` (`9`) | `9.450s` | `9.347s` | `1399` | `306` (`9`) | `47.033s` | `1,794,758 B` |
| `06` CTA | `392` (`0`) | `12.620s` | `12.422s` | `1696` | `405` (`0`) | `56.953s` | `2,385,046 B` |
| **Total Timeline** | **`1803` (`60.100s`)** | — | — | — | **`2101` (`70.033s`)** | — | — |

### Script & Pacing Refinements Applied During Audit

- Verified verbatim match against `content/tiu/deret-angka-001/voiceover-script.txt`.
- First-pass listening and FFmpeg `silencedetect` caught excessive `0.8–1.05s` dead gaps in `scene-02-question.wav` (`9.44s` raw) and `scene-03-options.wav` (`13.90s` raw). Removing redundant `<short pause>` tags in `scripts/generate-voice-candidate.mjs` and regenerating those two segments tightened them cleanly to `7.74s` and `12.10s` while keeping every word natural.

---

## 3. Listening Evaluation & Pronunciation Verification

Direct listening review across all 6 individual scene WAVs, `voiceover-v2.3-candidate.wav`, and `audio-mix-preview.wav` confirmed:

- **Voice Continuity:** Consistent Voice A timbre, vocal warmth, and microphone intimacy across all 6 scenes (`hook` -> `cta`), with higher upbeat lift in `hook` and patient analytical phrasing in `explanation`.
- **Indonesian Numerals & Options:** Clean pronunciation on sequence numbers (`dua, lima, sepuluh, tujuh belas, dua puluh enam`), differences (`tiga, lima, tujuh, sembilan`, `sebelas`), calculations (`dua puluh enam tambah sebelas sama dengan tiga puluh tujuh`), all 5 options (`A, tiga puluh tiga` through `E, empat puluh satu`), and CTA numbers (`seratus sepuluh`, `seratus menit`).
- **Acronyms & Brand Terms:** Clear articulation on `Bedah SKD`, `TWK`, `TIU`, `TKP`, and `Tryout Gratis Bedah SKD`.
- **Cleanliness:** Zero metallic vocoder artifacts, no mid-word clipping at trimmed boundaries, and smooth music ducking transitions around every phrase.

---

## 4. Audio Mastering, Format & EBU R128 Quality Metrics

Gentle voice mastering pipeline (`scripts/build-voice-candidate.mjs`):
1. `highpass=f=75`, `-1.2 dB` cut at `220 Hz` (`q=1.2`), `+1.4 dB` presence boost at `3200 Hz` (`q=1.4`).
2. Gentle dynamic compression (`acompressor=threshold=-20dB:ratio=2.2:attack=15:release=140:makeup=1`).
3. Linear two-pass EBU R128 loudness normalization (`loudnorm=I=-16.0:TP=-1.5:LRA=6:linear=true`) with peak safety limiter (`alimiter=limit=0.841:level=disabled:attack=5:release=60`), resampled to `48,000 Hz` stereo PCM.
4. Candidate music bed (`tmp/music-extended-48k.wav`) created non-destructively from untouched `background-music.wav` (`60.100s`, `-28.6 LUFS`, `-14.6 dBFS` peak) using a `2.0s` triangular crossfade (`56.0s -> 16.0s..`) to span `70.033s`.
5. Ducked preview mix (`audio-mix-preview.wav`): base music gain `0.34`, ducked to `0.30` during speech cues with `140 ms` attack and `240 ms` release, `0.4s` fade-in, `0.6s` fade-out, and `alimiter=limit=0.841:level=disabled`.

| Asset | Format & Sample Rate | Duration | File Size | Integrated LUFS | LRA | True Peak |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `voiceover-v2.3-candidate-original.wav` | PCM s16le, `24,000 Hz` mono | `70.033s` | `3,361,676 B` | `-17.8 LUFS` | `4.2 LU` | `-1.0 dBFS` |
| `voiceover-v2.3-candidate.wav` | PCM s16le, `48,000 Hz` stereo | `70.033s` | `13,446,470 B` | `-16.0 LUFS` | `2.8 LU` | `-1.5 dBFS` |
| `audio-mix-preview.wav` | PCM s16le, `48,000 Hz` stereo | `70.033s` | `13,446,470 B` | `-16.0 LUFS` | `2.8 LU` | `-1.5 dBFS` |
| `preview/video-candidate.mp4` | H.264 `yuv420p` (`1080x1920`, `30 fps`) + AAC `48 kHz` stereo (`251.5 kbps`) | `70.033s` | `39,167,679 B` | `-16.0 LUFS` | `2.8 LU` | `-1.4 dBFS` |

*(Baseline comparison: existing untouched `public/content/tiu-deret-angka-001/audio/voiceover.wav` is `44,100 Hz` stereo PCM at `59.747s`, `10,539,514 B`; untouched V2.2 `bedahskd-v2-refinement/video.mp4` is `8,694,999 B`.)*

---

## 5. Candidate Captions & Visual Preview Verification

- **Candidate Subtitles (`captions-v2.3-candidate.srt`):** 18 sequential non-overlapping cues (`00:00:00,120` through `00:01:09,385`), computed from cumulative active speech timing aligned to detected pause boundaries.
- **Isolated Candidate Preview (`preview/video-candidate.mp4`):**
  - Rendered using an optional in-memory `props.config` override added to `src/app/Root.tsx` (`props.config ?? resolveContent(props.contentId)`), requiring zero edits to `content/tiu/deret-angka-001/content.json`, `captions.srt`, or `public/content/`.
  - Visual inspection of rendered preview frames across all 6 scenes (`1.8s`, `11.5s`, `19.2s`, `34.0s`, `43.5s`, `48.2s`, `63.5s`) and transition midpoints (`12.6s`, `25.1s`) confirmed:
    - Clean fade transitions with zero overlapping titles or dual captions.
    - `ExplanationScene` proportionally scales stage progress (`3 • TEMUKAN POLA`, `4 • HITUNG HASIL`) cleanly across the `658`-frame duration in sync with narration cues 8–11.
    - Lower-third caption pill typography, mascot placement, confetti reveal, and CTA badges match V2.2 visual standards.

---

## 6. Deliverable Locations

Inside `bedahskd-v2.3/full-voice-candidate/`:
- `voiceover-v2.3-candidate-original.wav` (`24 kHz` mono raw assembled voice track)
- `voiceover-v2.3-candidate.wav` (`48 kHz` stereo mastered voice track)
- `scene-01-hook.wav` .. `scene-06-cta.wav` (`48 kHz` stereo mastered scene clips)
- `captions-v2.3-candidate.srt` (18-cue synchronized candidate subtitles)
- `audio-mix-preview.wav` (`48 kHz` stereo ducked narration + extended music mix)
- `candidate-metadata.json` (frame timeline, cue timings, EBU R128 measurements)
- `preview/video-candidate.mp4` (full `1080x1920`, `30 fps`, `70.033s` review preview MP4)
- `voiceover-production-report.md` (this report)
- `raw/` and `tmp/` (supporting raw Gemini TTS outputs and intermediate mastering stems)

Helper scripts created cleanly for candidate synthesis/assembly:
- `scripts/generate-voice-candidate.mjs`
- `scripts/build-voice-candidate.mjs`

---

## 7. Preservation Confirmation & Next Actions

All existing production assets remain untouched (original sizes and timestamps verified intact):
- `public/content/tiu-deret-angka-001/audio/voiceover.wav` (`10,539,514 B`)
- `public/content/tiu-deret-angka-001/audio/background-music.wav` (`10,601,684 B`)
- `content/tiu/deret-angka-001/content.json`, `captions.srt`, `voiceover-script.txt`, `social-caption.txt`
- `bedahskd-v2-refinement/video.mp4` (`8,694,999 B`)

**Next Step Pending User Review:** Once the user approves this V2.3 full voice-over candidate (`preview/video-candidate.mp4` and `audio-mix-preview.wav`), promote the mastered `voiceover-v2.3-candidate.wav`, extended music stem, `captions-v2.3-candidate.srt`, and `2101`-frame timeline into production `content/tiu/deret-angka-001/` and run the final V2.3 render.
