export const REEL_FPS = 30;
const CTA_FRAMES = 201;
const OUTRO_FRAMES = 98;

export function buildReelTimeline(seconds: number[]) {
  if (
    seconds.length !== 6 ||
    seconds.some((duration) => !Number.isFinite(duration) || duration <= 0)
  ) {
    throw new Error('Timing membutuhkan enam durasi audio positif.');
  }

  // Round cumulative boundaries so the video stays in sync with the concatenated WAVs.
  let elapsed = 0;
  const boundaries = [
    0,
    ...seconds.map((duration, index) => {
      elapsed += duration;
      const frames = elapsed * REEL_FPS;
      return index === seconds.length - 1 ? Math.ceil(frames) : Math.round(frames);
    }),
  ];
  const [hook, question, options, explanation, answer, cta] = boundaries
    .slice(1)
    .map((end, index) => end - boundaries[index]);
  if (Math.min(hook, question, answer) < 1 || Math.min(options, explanation) < 2) {
    throw new Error('Setidaknya satu baris narasi terlalu pendek untuk segmennya.');
  }

  const splitOptions = Math.max(1, Math.min(options - 1, Math.round(options * 0.55)));
  const splitExplanation = Math.max(
    1,
    Math.min(explanation - 1, Math.round(explanation * 0.73)),
  );
  const durations = [
    hook,
    question,
    splitOptions,
    options - splitOptions,
    splitExplanation,
    explanation - splitExplanation,
    answer,
    CTA_FRAMES,
    Math.max(OUTRO_FRAMES, cta - CTA_FRAMES),
  ];
  const slides = [
    'hook',
    'question',
    'options',
    'question',
    'explanation',
    'options',
    'answer',
    'cta',
    'answer',
  ] as const;

  let start = 0;
  return slides.map((slide, index) => {
    const segment = {
      slide,
      from: start,
      duration: durations[index],
      confetti: index === 6,
    };
    start += segment.duration;
    return segment;
  });
}

export type ReelSlide = ReturnType<typeof buildReelTimeline>[number]['slide'];
