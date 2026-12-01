# BedahSKD Remotion V2 — Architecture

## Core boundaries

- `content/`: editorial data; never contains React components.
- `src/schemas/`: runtime validation and inferred TypeScript contracts.
- `src/generated/`: deterministic registry generated from content JSON and SRT.
- `src/engine/timeline/`: pure frame-based timing calculations.
- `src/templates/`: narrative structure and scene sequencing.
- `src/scenes/`: reusable educational scene components.
- `src/visualizers/`: independent visual representations of educational data.
- `src/systems/`: shared brand, motion, audio, captions, and layout behavior.
- `scripts/`: validation, bundling, rendering, export, and media QA.

## Rendering data flow

`content.json` → registry generation → Zod validation → timeline calculation → template → scene registry → scene components and visualizers → audio/caption overlays → Remotion render → FFprobe QC → delivery package.

## Timeline convention

All timing is expressed in integer frames. Scene end frames are exclusive. A transition after a scene overlaps the next scene by the configured number of frames. Total duration is the sum of scene durations minus the sum of transition overlaps.

For the V1 golden sample, scene start frames must remain `[0, 181, 356, 692, 1143, 1411]` and total duration must remain 1,803 frames at 30 FPS.

## Audio behavior

Voice-over and background music are independent Remotion audio tracks. Ducking is approximated using caption cue windows with a small lead/lag padding; it is not waveform-based voice activity detection. The original narration mix is retained for comparison and must not be played together with the separate stems.

## Caption behavior

SRT is parsed during registry generation and embedded as millisecond cue data. Captions are rendered as a separate composition layer. Sentence-level cues remain sentence-level; no word timing is inferred where none exists.

## Release safety

Draft content can be rendered for review, but rendering does not grant editorial approval. Existing MP4 outputs are not overwritten unless `--overwrite` is explicitly provided.
