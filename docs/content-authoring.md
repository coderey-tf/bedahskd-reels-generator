# Content Authoring Guide

## Add a new video

1. Create `content/<category>/<content-id>/content.json`.
2. Use a unique lowercase kebab-case ID.
3. Choose `question-breakdown` or `concept-explainer`.
4. Add the required template-specific data and ordered scene list.
5. Put audio assets under `public/content/<content-id>/audio/`.
6. Put an SRT file beside `content.json` and set `captions.source` to its project-relative path, or provide no captions and set `captions.enabled` to false.
7. Run `pnpm run registry`.
8. Run `pnpm run validate -- --content <content-id>`.
9. Preview with `pnpm run studio` and set the composition input `contentId` to the desired content item.
10. Render with `pnpm run render -- --content <content-id>`.

## Question Breakdown

Required question fields:
- `number-sequence`: `text`, `numbers`, `options`, `correctAnswer`.
- `arithmetic`: `text`, `expression`, `options`, `correctAnswer`, `expectedResult`.

Required explanation fields:
- `number-sequence`: `differences`, `nextDifference`, `result`, `steps`, `keyTakeaway`.
- `arithmetic`: `result`, `steps`, `keyTakeaway`.

Required scenes: `hook`, `question`, `options`, `explanation`, `answer-reveal`, `cta`.

## Concept Explainer

Required `concept` fields: `title`, `definition`, `keyPoints`; `example` is optional.

Required scenes: `hook`, `concept`, `example`, `key-takeaway`, `cta`.

## Scene timing

Use positive integer `durationInFrames`. `transitionToNextFrames` defines the overlap after the current scene. The last scene must have no outgoing overlap. `cut` transitions must have zero overlap; `fade` transitions use Remotion TransitionSeries.

## Publication status

All new content defaults to `draft`. A content owner must review academic accuracy, wording, voice-over, CTA claims, and brand fit before changing status to `approved`.
