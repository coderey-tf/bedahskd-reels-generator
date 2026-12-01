# BedahSKD V2.3 — Voice Audition Report (Phase B Complete)

## 1. Production Status & Approval Gate

- **Phase A (Mascot Acting System + Previews):** Complete in source and rendered into `bedahskd-v2.3/previews/`.
- **Phase B (Three Indonesian Voice Auditions):** **COMPLETE** — Generated via Gemini API (`gemini-3.8-flash-tts` + Voice Design `POST /v1beta/voices` & Interactions TTS `POST /v1beta/interactions` using `language_code: "id-ID"`) and audited via listening + `ffprobe` / `ffmpeg ebur128`.
- **Approval Gate Status:** **AWAITING USER SELECTION** (Voice A, Voice B, or Voice C). Per V2.3 rules, `public/content/tiu-deret-angka-001/audio/voiceover.wav` has **not** been replaced, V2.2 (`bedahskd-v2-refinement/video.mp4`) remains intact, and no final V2.3 MP4 render has run yet.

---

## 2. Identical Audition Script (All Three Alternatives)

> "Deret ini terlihat mudah, tapi banyak yang keliru. Coba jawab sebelum pembahasan! Dua, lima, sepuluh, tujuh belas, dua puluh enam. Berikutnya berapa? Cari selisihnya: tiga, lima, tujuh, sembilan. Selisih bertambah dua dan membentuk bilangan ganjil berurutan."

---

## 3. Generated Audition Assets & Technical Measurements

All three WAVs were synthesized natively as `24,000 Hz`, mono, 16-bit signed little-endian PCM (`pcm_s16le`) cleanly inside `bedahskd-v2.3/auditions/`:

| Candidate | File & Voice ID | Persona / Model | Duration | Size | Integrated Loudness | LRA | True Peak |
|---|---|---|---|---|---|---|---|
| **Voice A (Recommended Default)** | `voice-a-warm-tutor.wav`<br>(`voice_z2srhkjnghjm`) | Male, Warm Conversational Tutor (`id-ID`)<br>Model: `gemini-3.8-flash-tts`<br>Style: `warm, conversational, friendly tutor` | `20.95s` | `1,013,308` B | `-19.6 LUFS` | `5.1 LU` | `-1.4 dBFS` |
| **Voice B** | `voice-b-energetic-host.wav`<br>(`voice_6b48vtf3burs`) | Female, Energetic Educational Host (`id-ID`)<br>Model: `gemini-3.8-flash-tts`<br>Style: `upbeat, expressive educational host` | `18.84s` | `912,028` B | `-16.7 LUFS` | `3.7 LU` | `-1.3 dBFS` |
| **Voice C** | `voice-c-calm-educator.wav`<br>(`voice_a5axjwwxfiy0`) | Male, Calm Intelligent Educator (`id-ID`)<br>Model: `gemini-3.8-flash-tts`<br>Style: `calm, measured, clear educator` | `26.25s` | `1,267,708` B | `-20.9 LUFS` | `7.4 LU` | `-1.8 dBFS` |

Metadata log (including Extended Voice Library `id-ID` prebuilt matches queried cleanly from `GET /v1beta/voices`): [audition-metadata.json](auditions/audition-metadata.json).

---

## 4. Listening Evaluation (Pronunciation, Pacing & Naturalness)

### Voice A — Warm Conversational Tutor (`voice_z2srhkjnghjm`, Recommended Default)
- **Delivery Characteristics:** Sounds like an approachable, intelligent Indonesian mentor (*Kakak pengajar*). Conversational inflection lifts naturally on *"tapi banyak yang keliru"* with welcoming warmth on *"Coba jawab sebelum pembahasan!"*.
- **Speaking Pace:** Balanced (`20.95s` for the audition passage — well aligned with educational Reels attention without sounding rushed).
- **Pronunciation Quality & Naturalness:** Very human Jakarta-neutral Standard Indonesian cadence. **Observed minor note:** *"dua puluh enam"* is slightly shortened/casual toward *"dua enam"*; in Phase C full synthesis, explicit syllable pacing will ensure *"dua puluh enam"* is articulated completely cleanly.
- **Strengths:** Highest relatability and tutor warmth; strong continuity from hook through mathematical explanation.
- **Weaknesses:** Casual compression on multi-word numbers needs light prompt care during full script generation.

### Voice B — Energetic Educational Host (`voice_6b48vtf3burs`)
- **Delivery Characteristics:** Youthful, crisp, forward female Reels creator voice. Opens aggressively on the hook without sounding like a noisy TV commercial; *"Berikutnya berapa?"* carries engaging upward curiosity.
- **Speaking Pace:** Brisk (`18.84s` — fastest of the three candidates).
- **Pronunciation Quality & Naturalness:** Pronounces *"dua puluh enam"* completely and articulates *"tiga, lima, tujuh, sembilan"* crisply. **Observed minor note:** Small audible breath intake just before *"Dua"* and brisk explanation tempo.
- **Strengths:** Strongest first-3-second hook energy and clean syllable clarity on all numbers.
- **Weaknesses:** Explanation sentences run slightly quick (~2 seconds faster than Voice A); Phase C would need explicit slow-down cues in the Explanation segment.

### Voice C — Calm Intelligent Educator (`voice_a5axjwwxfiy0`)
- **Delivery Characteristics:** Composed, warm lower-register male educator. Sounds authoritative, grounded, and unhurried throughout.
- **Speaking Pace:** Deliberate (`26.25s` — longest/most spacious, with wide `7.4 LU` dynamic range).
- **Pronunciation Quality & Naturalness:** Spotless Indonesian diction across every digit (*"dua, lima, sepuluh, tujuh belas, dua puluh enam"*) and math phrase (*"bilangan ganjil berurutan"*).
- **Strengths:** Zero rush; crisp pedagogical clarity on explanation logic and key mathematical transitions.
- **Weaknesses:** Lower initial hook urgency for short-form social feeds; raw level (`-20.9 LUFS`) requires +4–5 dB gain staging / gentle leveling to sit cleanly near `-16 LUFS` in final master.

---

## 5. Next Steps After Your Voice Selection (Phase C)

Once you confirm **Voice A**, **Voice B**, or **Voice C** (with any pacing/delivery tweaks):
1. Generate the full 6-part scene-directed BedahSKD narration with the approved `voice_...` ID.
2. Apply clean speech mastering (gentle high-pass, restrained compression, ~ `-16 LUFS` integrated / `<= -1.0 dBTP`) and enable smooth `AudioEngine.tsx` music ducking (`ducking: true`, `140 ms` attack / `240 ms` release, zero `narration_mix-reference.m4a` overlap).
3. Resynchronize `content/tiu/deret-angka-001/captions.srt` and scene/timeline durations cleanly from actual spoken timings in the new audio.
4. Render the final V2.3 `5 Mbps` H.264 / `48 kHz` AAC package to `bedahskd-v2.3/` (preserving `bedahskd-v2-refinement/` V2.2 untouched) and run full `pnpm` QC checks.
