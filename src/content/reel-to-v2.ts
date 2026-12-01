import {buildTimeline} from '../engine/timeline/timeline.mjs';
import type {ReelConfig} from '../schemas/reel.schema';
import type {CaptionCue, SceneType, VideoConfig} from '../schemas/video.schema';

const FPS = 30;
const TRANSITION_FRAMES = 8;
const SCENE_IDS = ['hook', 'question', 'options', 'explanation', 'answer', 'cta'] as const;
const LEAD_FRAMES = [4, 9, 11, 11, 11, 11] as const;
const TAIL_FRAMES = [12, 12, 12, 12, 12, 20] as const;
const MIN_FRAMES = [120, 135, 180, 240, 165, 240] as const;

export interface V2ReelAudio {
  voiceover: string;
  backgroundMusic: string;
  durations: number[];
}

export interface V2ReelTimingPlan {
  durationsInFrames: number[];
  audioStartTimesSec: number[];
  totalDurationInFrames: number;
}

export function planV2ReelTiming(audioDurationsSec: number[]): V2ReelTimingPlan {
  if (audioDurationsSec.length !== SCENE_IDS.length) {
    throw new Error('Audio reel V2 harus memiliki enam durasi scene.');
  }
  const durationsInFrames = SCENE_IDS.map((_, index) =>
    Math.max(
      MIN_FRAMES[index],
      LEAD_FRAMES[index] + Math.ceil(audioDurationsSec[index] * FPS) + TAIL_FRAMES[index],
    ),
  );
  const scenes = SCENE_IDS.map((id, index) => ({
    id,
    type: (id === 'answer' ? 'answer-reveal' : id) as SceneType,
    durationInFrames: durationsInFrames[index],
    transitionToNextFrames: index === SCENE_IDS.length - 1 ? 0 : TRANSITION_FRAMES,
    transitionType: 'fade' as const,
    props: {},
  }));
  const timeline = buildTimeline(scenes);
  const audioStartTimesSec = timeline.scenes.map(
    (scene, index) => Number(((scene.startFrame + LEAD_FRAMES[index]) / FPS).toFixed(3)),
  );
  return {
    durationsInFrames,
    audioStartTimesSec,
    totalDurationInFrames: timeline.totalDurationInFrames,
  };
}

function splitCaptionPhrases(text: string): string[] {
  const normalized = text.replace(/\s+/g, ' ').trim();
  const sentences = normalized
    .split(/(?<=[.!?])\s+/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (sentences.length <= 1 && normalized.length <= 92) return [normalized];

  const phrases: string[] = [];
  for (const sentence of sentences) {
    if (sentence.length <= 92 || !sentence.includes(', ')) {
      if (phrases.length > 0 && phrases[phrases.length - 1].length + 1 + sentence.length <= 76) {
        phrases[phrases.length - 1] = `${phrases[phrases.length - 1]} ${sentence}`;
      } else {
        phrases.push(sentence);
      }
      continue;
    }
    const clauses = sentence.split(/,\s+/).map((part, idx, arr) => (idx < arr.length - 1 ? `${part},` : part));
    for (const clause of clauses) {
      if (phrases.length > 0 && phrases[phrases.length - 1].length + 1 + clause.length <= 76) {
        phrases[phrases.length - 1] = `${phrases[phrases.length - 1]} ${clause}`;
      } else {
        phrases.push(clause);
      }
    }
  }
  return phrases.length > 0 ? phrases : [normalized];
}

function buildAlignedCaptions(source: ReelConfig, durationsSec: number[], audioStartTimesSec: number[]): CaptionCue[] {
  const cues: CaptionCue[] = [];
  let cueIndex = 1;
  for (let sceneIndex = 0; sceneIndex < SCENE_IDS.length; sceneIndex += 1) {
    const startMs = Math.round(audioStartTimesSec[sceneIndex] * 1000);
    const totalMs = Math.max(300, Math.round(durationsSec[sceneIndex] * 1000));
    const phrases = splitCaptionPhrases(source.tampilan?.caption?.[sceneIndex] ?? source.narasi[sceneIndex]);
    const totalChars = Math.max(1, phrases.reduce((sum, phrase) => sum + phrase.length, 0));
    let cursorMs = startMs;
    phrases.forEach((phrase, phraseIndex) => {
      const share = phrase.length / totalChars;
      const chunkMs =
        phraseIndex === phrases.length - 1
          ? Math.max(200, startMs + totalMs - cursorMs)
          : Math.max(200, Math.round(totalMs * share));
      const endMs = cursorMs + chunkMs;
      cues.push({index: cueIndex, startMs: cursorMs, endMs, text: phrase});
      cueIndex += 1;
      cursorMs = endMs;
    });
  }
  return cues;
}

function conciseTakeaway(source: ReelConfig): string {
  if (source.tampilan?.catatanJawaban) return source.tampilan.catatanJawaban;
  const parts = source.pembahasan
    .split(/(?<=[.!?])\s+/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length <= 1) return source.pembahasan;
  return parts[0].length <= 125 ? parts[0] : parts[1] ?? parts[0];
}

function explanationSteps(source: ReelConfig): string[] {
  const parts = source.pembahasan
    .split(/(?<=[.!?])\s+/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length >= 2) return parts.slice(0, 3);
  return [
    `${source.pembahasan}`,
    `Jawaban yang sejajar adalah ${source.kunci_teks}.`,
  ];
}

export function buildV2ReelConfig(source: ReelConfig, audio: V2ReelAudio): VideoConfig {
  const timing = planV2ReelTiming(audio.durations);
  const scenes: VideoConfig['scenes'] = SCENE_IDS.map((id, index) => ({
    id,
    type: (id === 'answer' ? 'answer-reveal' : id) as SceneType,
    durationInFrames: timing.durationsInFrames[index],
    transitionToNextFrames: index === SCENE_IDS.length - 1 ? 0 : TRANSITION_FRAMES,
    transitionType: 'fade' as const,
    props: {
      ...(id === 'hook' ? {
        headline: source.tampilan?.judulHook?.[0] ?? `${source.topik.toUpperCase()} INI KELIHATAN MUDAH`,
        highlight: source.tampilan?.judulHook?.[1] ?? 'TAPI BANYAK YANG KELIRU',
        supportingText: 'Coba jawab sebelum pembahasan!',
      } : {}),
      ...(id === 'question' ? {prompt: source.soal, showThinkingIndicator: true} : {}),
      ...(id === 'options' ? {instruction: 'Pilih jawaban yang paling tepat.'} : {}),
      ...(id === 'answer' ? {showConfetti: true, showKeyTakeaway: true} : {}),
      ...(id === 'cta' ? {
        headline: 'Mau latihan?',
        offer: '110 soal Tryout Gratis BedahSKD',
        categories: ['TWK', 'TIU', 'TKP'],
        durationText: '100 menit',
        benefit: 'Dapatkan peta kelemahanmu.',
        ctaLabel: 'Link di bio, gratis!',
        website: 'bedahskd.online',
        instagram: '@bedahskd.cpns',
      } : {}),
    },
  }));
  const captions = buildAlignedCaptions(source, audio.durations, timing.audioStartTimesSec);

  return {
    schemaVersion: '1.0.0',
    id: source.id,
    status: 'review',
    archived: false,
    title: `Bedah Soal ${source.topik}`,
    category: source.subtes,
    topic: source.topik,
    template: 'question-breakdown',
    video: {width: 1080, height: 1920, fps: FPS, expectedDurationInFrames: timing.totalDurationInFrames},
    brand: {theme: 'bedahskd', mascot: true, progressBar: true},
    audio: {
      voiceover: audio.voiceover,
      backgroundMusic: audio.backgroundMusic,
      voiceoverVolume: 1,
      musicVolume: 0.34,
      ducking: true,
      duckingMultiplier: 0.3,
      duckingAttackMs: 140,
      duckingReleaseMs: 240,
      fadeInFrames: 12,
      fadeOutFrames: 18,
      soundEffects: [],
    },
    question: {
      type: 'analogy',
      text: source.soal,
      options: source.opsi.map((value, index) => ({label: String.fromCharCode(65 + index), value})),
      correctAnswer: source.kunci,
    },
    explanation: {
      type: 'analogy',
      steps: explanationSteps(source),
      keyTakeaway: conciseTakeaway(source),
    },
    scenes,
    captions: {style: 'sentence', cues: captions, enabled: true, position: 'lower'},
    social: {caption: '', hashtags: [], website: 'bedahskd.online', instagram: '@bedahskd.cpns'},
    editorialNotes: ['Konfigurasi V2 dibuat dari reels JSON.'],
  };
}
