/**
 * Assemble, master, measure, and generate SRT captions + ducked music mix
 * for the BedahSKD V2.3 full voice candidate in `bedahskd-v2.3/full-voice-candidate/`.
 *
 * Strictly preserves all production V2.2 assets (`public/content/`, `content/`, `dist/`, `bedahskd-v2-refinement/`).
 */
import {execFile} from 'node:child_process';
import {mkdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {promisify} from 'node:util';
import {serializeSrt} from './lib/srt.mjs';

const execFileAsync = promisify(execFile);

const FPS = 30;
const ROOT = process.cwd();
const CANDIDATE_DIR = path.resolve(ROOT, 'bedahskd-v2.3', 'full-voice-candidate');
const RAW_DIR = path.join(CANDIDATE_DIR, 'raw');
const TMP_DIR = path.join(CANDIDATE_DIR, 'tmp');
const BG_MUSIC_PATH = path.resolve(ROOT, 'public', 'content', 'tiu-deret-angka-001', 'audio', 'background-music.wav');

const SCENES_SPEC = [
  {
    id: 'hook',
    fileName: 'scene-01-hook.wav',
    transitionToNextFrames: 8,
    leadSec: 0.12,
    tailAfterMidSec: 0.27,
    phrases: [
      'Deret ini terlihat mudah, tapi banyak yang keliru.',
      'Coba jawab sebelum pembahasan!',
    ],
  },
  {
    id: 'question',
    fileName: 'scene-02-question.wav',
    transitionToNextFrames: 8,
    leadSec: 0.32,
    tailAfterMidSec: 0.27,
    phrases: [
      'Dua, lima, sepuluh, tujuh belas, dua puluh enam.',
      'Berikutnya berapa?',
    ],
  },
  {
    id: 'options',
    fileName: 'scene-03-options.wav',
    transitionToNextFrames: 8,
    leadSec: 0.39,
    tailAfterMidSec: 0.29,
    phrases: [
      'A, tiga puluh tiga. B, tiga puluh lima.',
      'C, tiga puluh tujuh. D, tiga puluh sembilan.',
      'E, empat puluh satu. Pilih sekarang!',
    ],
  },
  {
    id: 'explanation',
    fileName: 'scene-04-explanation.wav',
    transitionToNextFrames: 8,
    leadSec: 0.41,
    tailAfterMidSec: 0.31,
    phrases: [
      'Cari selisihnya: tiga, lima, tujuh, sembilan.',
      'Selisih bertambah dua dan membentuk bilangan ganjil berurutan.',
      'Jadi selisih berikutnya sebelas.',
      'Dua puluh enam tambah sebelas sama dengan tiga puluh tujuh.',
    ],
  },
  {
    id: 'answer-reveal',
    fileName: 'scene-05-answer-reveal.wav',
    transitionToNextFrames: 9,
    leadSec: 0.4,
    tailAfterMidSec: 0.29,
    phrases: [
      'Jawabannya C, tiga puluh tujuh.',
      'Jangan terpancing pola yang hanya cocok di awal.',
      'Pola harus konsisten untuk semua angka.',
    ],
  },
  {
    id: 'cta',
    fileName: 'scene-06-cta.wav',
    transitionToNextFrames: 0,
    leadSec: 0.42,
    tailEndSec: 0.66,
    phrases: [
      'Mau latihan? Coba seratus sepuluh soal Tryout Gratis Bedah SKD.',
      'TWK, TIU, TKP dalam seratus menit.',
      'Dapatkan peta kelemahanmu.',
      'Link di bio, gratis!',
    ],
  },
];

async function runFfmpeg(args) {
  const {stdout, stderr} = await execFileAsync('ffmpeg', ['-hide_banner', '-y', ...args], {maxBuffer: 16 * 1024 * 1024});
  return {stdout, stderr};
}

async function probeDuration(filePath) {
  const {stdout} = await execFileAsync('ffprobe', [
    '-v',
    'error',
    '-show_entries',
    'format=duration',
    '-of',
    'default=nw=1:nk=1',
    filePath,
  ]);
  return Number(stdout.trim());
}

async function detectSilences(filePath, noiseDb = '-38dB', minSilenceDur = 0.16) {
  const {stderr} = await runFfmpeg([
    '-i',
    filePath,
    '-af',
    `silencedetect=n=${noiseDb}:d=${minSilenceDur}`,
    '-f',
    'null',
    '-',
  ]);
  const silences = [];
  let currentStart = null;
  for (const line of stderr.split(/\r?\n/)) {
    const startMatch = line.match(/silence_start:\s*([0-9.]+)/);
    if (startMatch) {
      currentStart = Number(startMatch[1]);
      continue;
    }
    const endMatch = line.match(/silence_end:\s*([0-9.]+)/);
    if (endMatch && currentStart !== null) {
      silences.push({start: currentStart, end: Number(endMatch[1])});
      currentStart = null;
    }
  }
  return silences;
}

async function measureEbur128(filePath) {
  const {stderr} = await runFfmpeg(['-i', filePath, '-af', 'ebur128=peak=true', '-f', 'null', '-']);
  const iMatch = stderr.match(/Integrated loudness:\s*[\r\n]+\s*I:\s*(-?[0-9.]+)\s*LUFS/);
  const lraMatch = stderr.match(/Loudness range:\s*[\r\n]+\s*LRA:\s*(-?[0-9.]+)\s*LU/);
  const peakMatch = stderr.match(/True peak:\s*[\r\n]+\s*Peak:\s*(-?[0-9.]+)\s*dBFS/);
  return {
    integratedLufs: iMatch ? Number(iMatch[1]) : null,
    lra: lraMatch ? Number(lraMatch[1]) : null,
    truePeakDbfs: peakMatch ? Number(peakMatch[1]) : null,
  };
}

async function trimRawClip(spec) {
  const rawPath = path.join(RAW_DIR, spec.fileName);
  const rawDuration = await probeDuration(rawPath);
  const silences = await detectSilences(rawPath, '-40dB', 0.15);

  let startTrim = 0;
  if (silences.length > 0 && silences[0].start < 0.05 && silences[0].end > 0.04) {
    startTrim = Math.max(0, silences[0].end - 0.03);
  }

  let endTrim = rawDuration;
  const lastSilence = silences.at(-1);
  if (lastSilence && Math.abs(lastSilence.end - rawDuration) < 0.06) {
    endTrim = Math.min(rawDuration, lastSilence.start + 0.08);
  }

  const trimmedPath = path.join(TMP_DIR, `trimmed-${spec.fileName}`);
  const fadeOutStart = Math.max(0, endTrim - startTrim - 0.03);
  await runFfmpeg([
    '-i',
    rawPath,
    '-ss',
    startTrim.toFixed(4),
    '-to',
    endTrim.toFixed(4),
    '-af',
    `afade=t=in:st=0:d=0.008,afade=t=out:st=${fadeOutStart.toFixed(4)}:d=0.03`,
    '-c:a',
    'pcm_s16le',
    trimmedPath,
  ]);
  const duration = await probeDuration(trimmedPath);
  return {rawDuration, startTrim, endTrim, duration, trimmedPath};
}

async function computePhraseIntervals(clipPath, phrases) {
  const dur = await probeDuration(clipPath);
  const silences = await detectSilences(clipPath, '-36dB', 0.16);
  const internalSilences = silences
    .filter((s) => s.start > 0.12 && s.end < dur - 0.12)
    .map((s) => ({start: s.start, end: s.end, gap: s.end - s.start}));

  const firstSpeech = silences.length > 0 && silences[0].start < 0.05 ? silences[0].end : 0;
  const lastSpeechEnd =
    silences.length > 0 && Math.abs(silences.at(-1).end - dur) < 0.06
      ? silences.at(-1).start
      : dur - 0.03;

  // Measure cumulative active spoken time up to each pause midpoint to align multi-phrase boundaries accurately.
  const activeSegments = [];
  let segCursor = firstSpeech;
  for (const s of internalSilences) {
    if (s.start > segCursor) activeSegments.push({start: segCursor, end: s.start});
    segCursor = Math.max(segCursor, s.end);
  }
  if (lastSpeechEnd > segCursor) activeSegments.push({start: segCursor, end: lastSpeechEnd});

  const totalSpokenSec = activeSegments.reduce((sum, seg) => sum + (seg.end - seg.start), 0);
  const spokenBeforePause = (pauseStart) => {
    let acc = 0;
    for (const seg of activeSegments) {
      if (seg.end <= pauseStart + 0.001) {
        acc += seg.end - seg.start;
      } else if (seg.start < pauseStart) {
        acc += pauseStart - seg.start;
      }
    }
    return acc;
  };

  const wordCounts = phrases.map((p) => p.trim().split(/\s+/).length);
  const totalWords = wordCounts.reduce((a, b) => a + b, 0);

  const splitPoints = [];
  let minPauseIdx = 0;
  let cumWords = 0;
  for (let i = 0; i < phrases.length - 1; i += 1) {
    cumWords += wordCounts[i];
    const targetSpokenSec = (cumWords / Math.max(1, totalWords)) * totalSpokenSec;
    const maxPauseIdx = internalSilences.length - (phrases.length - 1 - i);
    let bestIdx = minPauseIdx;
    let bestScore = Number.POSITIVE_INFINITY;
    for (let j = minPauseIdx; j <= maxPauseIdx; j += 1) {
      const p = internalSilences[j];
      const delta = Math.abs(spokenBeforePause(p.start) - targetSpokenSec);
      // Slight preference for clear breath pauses (>0.3s) when nearly tied.
      const bonus = p.gap >= 0.3 ? 0.15 : 0;
      const score = delta - bonus;
      if (score < bestScore) {
        bestScore = score;
        bestIdx = j;
      }
    }
    if (internalSilences[bestIdx]) {
      splitPoints.push(internalSilences[bestIdx]);
      minPauseIdx = bestIdx + 1;
    }
  }

  const boundaries = [];
  let cursor = firstSpeech;
  for (const sp of splitPoints) {
    boundaries.push({start: cursor, end: sp.start + 0.03});
    cursor = Math.max(sp.start + 0.04, sp.end - 0.02);
  }
  boundaries.push({start: cursor, end: lastSpeechEnd + 0.04});

  return phrases.map((text, idx) => ({
    text,
    localStartSec: boundaries[idx].start,
    localEndSec: Math.max(boundaries[idx].start + 0.25, boundaries[idx].end),
  }));
}

async function masterClip(inputPath, outputPath, targetGainDb = 0) {
  const filterChain = [
    'highpass=f=75',
    'equalizer=f=220:t=q:w=1.2:g=-1.2',
    'equalizer=f=3200:t=q:w=1.4:g=1.4',
    'acompressor=threshold=-20dB:ratio=2.2:attack=15:release=140:makeup=1',
    `volume=${targetGainDb.toFixed(2)}dB`,
    'alimiter=limit=0.841:level=disabled:attack=5:release=60',
    'aresample=48000',
  ].join(',');
  await runFfmpeg([
    '-i',
    inputPath,
    '-af',
    filterChain,
    '-ar',
    '48000',
    '-ac',
    '2',
    '-c:a',
    'pcm_s16le',
    outputPath,
  ]);
}

function buildLinearGainSamples(totalSamples, sampleRate, cues, baseGain, duckGain, attackSec, releaseSec, fadeInSec, fadeOutSec) {
  const buf = Buffer.alloc(totalSamples * 4); // stereo PCM? Actually generate a 1-channel envelope wav or apply via float math!
  void buf;
  void totalSamples;
  void sampleRate;
  void cues;
  void baseGain;
  void duckGain;
  void attackSec;
  void releaseSec;
  void fadeInSec;
  void fadeOutSec;
}
void buildLinearGainSamples;

function generateDuckingVolumeExpression(cues, baseMusicVol, duckMultiplier, attackSec, releaseSec, totalDurSec, fadeInSec, fadeOutSec) {
  const terms = cues.map((cue) => {
    const s = (cue.startMs / 1000).toFixed(3);
    const e = (cue.endMs / 1000).toFixed(3);
    const attS = Math.max(0, cue.startMs / 1000 - attackSec).toFixed(3);
    const relE = (cue.endMs / 1000 + releaseSec).toFixed(3);
    return (
      `if(between(t,${s},${e}),${duckMultiplier},` +
      `if(between(t,${attS},${s}),1-(1-${duckMultiplier})*((t-${attS})/${attackSec.toFixed(3)}),` +
      `if(between(t,${e},${relE}),${duckMultiplier}+(1-${duckMultiplier})*((t-${e})/${releaseSec.toFixed(3)}),1)))`
    );
  });

  // Combine per-cue ducking envelopes via chained min() so adjacent cues blend seamlessly.
  let duckExpr = '1';
  for (const term of terms) {
    duckExpr = duckExpr === '1' ? term : `min(${duckExpr},${term})`;
  }

  const edgeFade = `min(if(lt(t,${fadeInSec}),t/${fadeInSec},1),if(gt(t,${(totalDurSec - fadeOutSec).toFixed(3)}),max(0,(${totalDurSec.toFixed(3)}-t)/${fadeOutSec}),1))`;
  return `${baseMusicVol}*${edgeFade}*${duckExpr}`;
}

async function main() {
  await mkdir(TMP_DIR, {recursive: true});

  // 1. Trim raw clips & compute exact scene frame timeline
  const scenesTimeline = [];
  let cursorFrame = 0;

  for (let i = 0; i < SCENES_SPEC.length; i += 1) {
    const spec = SCENES_SPEC[i];
    const trim = await trimRawClip(spec);
    const clipStartGlobalSec = cursorFrame / FPS + spec.leadSec;

    let durationInFrames;
    if (i < SCENES_SPEC.length - 1) {
      const nextOverlap = spec.transitionToNextFrames;
      const speechEndGlobalSec = clipStartGlobalSec + trim.duration;
      const midpointGlobalSec = speechEndGlobalSec + spec.tailAfterMidSec;
      const nextStartFrame = Math.round(midpointGlobalSec * FPS) - Math.floor(nextOverlap / 2);
      const sceneEndFrame = nextStartFrame + nextOverlap;
      durationInFrames = sceneEndFrame - cursorFrame;
    } else {
      const speechEndGlobalSec = clipStartGlobalSec + trim.duration;
      const totalEndFrame = Math.round((speechEndGlobalSec + spec.tailEndSec) * FPS);
      durationInFrames = totalEndFrame - cursorFrame;
    }

    const phraseSpans = await computePhraseIntervals(trim.trimmedPath, spec.phrases);
    scenesTimeline.push({
      index: i,
      id: spec.id,
      fileName: spec.fileName,
      startFrame: cursorFrame,
      durationInFrames,
      transitionToNextFrames: spec.transitionToNextFrames,
      clipStartGlobalSec,
      trimmedPath: trim.trimmedPath,
      rawDuration: trim.rawDuration,
      trimmedDuration: trim.duration,
      phraseSpans,
    });

    cursorFrame += durationInFrames - spec.transitionToNextFrames;
  }

  const totalFrames = cursorFrame;
  const totalDurationSec = totalFrames / FPS;
  console.log(`Candidate timeline: ${totalFrames} frames (${totalDurationSec.toFixed(3)}s)`);

  // 2. Build voiceover-v2.3-candidate-original.wav (24 kHz mono, no EQ/compression)
  const delayArgsOriginal = [];
  const mixInputsOriginal = [];
  for (let i = 0; i < scenesTimeline.length; i += 1) {
    const sc = scenesTimeline[i];
    delayArgsOriginal.push('-i', sc.trimmedPath);
    const delayMs = Math.round(sc.clipStartGlobalSec * 1000);
    mixInputsOriginal.push(`[${i}:a]adelay=${delayMs}|${delayMs}[a${i}]`);
  }
  const amixOriginal = `${mixInputsOriginal.join(';')};${scenesTimeline.map((_, i) => `[a${i}]`).join('')}amix=inputs=${scenesTimeline.length}:normalize=0:duration=longest,apad=whole_dur=${totalDurationSec.toFixed(4)}[out]`;
  const origVoicePath = path.join(CANDIDATE_DIR, 'voiceover-v2.3-candidate-original.wav');
  await runFfmpeg([
    ...delayArgsOriginal,
    '-filter_complex',
    amixOriginal,
    '-map',
    '[out]',
    '-t',
    totalDurationSec.toFixed(4),
    '-ar',
    '24000',
    '-ac',
    '1',
    '-c:a',
    'pcm_s16le',
    origVoicePath,
  ]);

  // 3. Gently master voice track (measure linear loudnorm gain first so scene clips match)
  const voiceMasterFilterPre = [
    'highpass=f=75',
    'equalizer=f=220:t=q:w=1.2:g=-1.2',
    'equalizer=f=3200:t=q:w=1.4:g=1.4',
    'acompressor=threshold=-20dB:ratio=2.2:attack=15:release=140:makeup=1',
  ].join(',');
  const preEqVoice = path.join(TMP_DIR, 'voice-pre-eq.wav');
  await runFfmpeg(['-i', origVoicePath, '-af', voiceMasterFilterPre, '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', preEqVoice]);

  const {stderr: normAnalysisStderr} = await runFfmpeg([
    '-i',
    preEqVoice,
    '-af',
    'loudnorm=I=-16.0:TP=-1.5:LRA=6:print_format=json',
    '-f',
    'null',
    '-',
  ]);
  const jsonStart = normAnalysisStderr.lastIndexOf('{');
  const jsonEnd = normAnalysisStderr.lastIndexOf('}');
  const loudStats = JSON.parse(normAnalysisStderr.slice(jsonStart, jsonEnd + 1));
  const linearGainDb = Math.max(-4, Math.min(8, Number(loudStats.target_offset ?? 0)));

  // Master full voice track via 2-pass linear loudnorm at 48 kHz stereo
  const masteredVoicePath = path.join(CANDIDATE_DIR, 'voiceover-v2.3-candidate.wav');
  const twoPassNorm =
    `loudnorm=I=-16.0:TP=-1.5:LRA=6:measured_I=${loudStats.input_i}:measured_TP=${loudStats.input_tp}:measured_LRA=${loudStats.input_lra}:measured_thresh=${loudStats.input_thresh}:offset=${loudStats.target_offset}:linear=true`;
  await runFfmpeg([
    '-i',
    preEqVoice,
    '-af',
    twoPassNorm,
    '-ar',
    '48000',
    '-ac',
    '2',
    '-c:a',
    'pcm_s16le',
    masteredVoicePath,
  ]);

  // Master individual scene WAVs with identical gentle filter chain & aligned linear gain
  for (const sc of scenesTimeline) {
    const sceneOut = path.join(CANDIDATE_DIR, sc.fileName);
    await masterClip(sc.trimmedPath, sceneOut, linearGainDb);
  }

  // 4. Generate synchronized candidate SRT cues from actual scene phrase intervals
  const cues = [];
  let cueIndex = 1;
  for (const sc of scenesTimeline) {
    for (const phrase of sc.phraseSpans) {
      const startMs = Math.max(0, Math.round((sc.clipStartGlobalSec + phrase.localStartSec) * 1000));
      const endMs = Math.max(startMs + 250, Math.round((sc.clipStartGlobalSec + phrase.localEndSec) * 1000));
      cues.push({index: cueIndex, startMs, endMs, text: phrase.text});
      cueIndex += 1;
    }
  }
  const srtPath = path.join(CANDIDATE_DIR, 'captions-v2.3-candidate.srt');
  await writeFile(srtPath, serializeSrt(cues), 'utf8');

  // 5. Prepare seamlessly extended 48 kHz music bed (preserving original background-music.wav)
  const musicExtendedPath = path.join(TMP_DIR, 'music-extended-48k.wav');
  await runFfmpeg([
    '-i',
    BG_MUSIC_PATH,
    '-i',
    BG_MUSIC_PATH,
    '-filter_complex',
    `[0:a]atrim=0:56.0,asetpts=PTS-STARTPTS[m1];[1:a]atrim=16.0:${(16.0 + (totalDurationSec - 54.0)).toFixed(3)},asetpts=PTS-STARTPTS[m2];[m1][m2]acrossfade=d=2.0:c1=tri:c2=tri,aresample=48000[mout]`,
    '-map',
    '[mout]',
    '-t',
    totalDurationSec.toFixed(4),
    '-ar',
    '48000',
    '-ac',
    '2',
    '-c:a',
    'pcm_s16le',
    musicExtendedPath,
  ]);

  // 6. Generate audio-mix-preview.wav with smooth 140 ms attack / 240 ms release ducking and true-peak limiter (level=disabled)
  const duckVolumeExpr = generateDuckingVolumeExpression(cues, 0.34, 0.30, 0.14, 0.24, totalDurationSec, 0.4, 0.6);
  const mixPreviewPath = path.join(CANDIDATE_DIR, 'audio-mix-preview.wav');
  await runFfmpeg([
    '-i',
    masteredVoicePath,
    '-i',
    musicExtendedPath,
    '-filter_complex',
    `[1:a]volume='${duckVolumeExpr}':eval=frame[mduck];[0:a][mduck]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.841:level=disabled:attack=5:release=60[mixout]`,
    '-map',
    '[mixout]',
    '-ar',
    '48000',
    '-ac',
    '2',
    '-c:a',
    'pcm_s16le',
    mixPreviewPath,
  ]);

  // 7. Collect exact QA measurements for voiceover-production-report.md and preview rendering
  const voiceOrigMetrics = await measureEbur128(origVoicePath);
  const voiceMasterMetrics = await measureEbur128(masteredVoicePath);
  const mixMetrics = await measureEbur128(mixPreviewPath);

  const metadata = {
    totalFrames,
    fps: FPS,
    totalDurationSec,
    cues,
    scenes: scenesTimeline.map((sc) => ({
      id: sc.id,
      fileName: sc.fileName,
      startFrame: sc.startFrame,
      durationInFrames: sc.durationInFrames,
      transitionToNextFrames: sc.transitionToNextFrames,
      clipStartGlobalSec: Number(sc.clipStartGlobalSec.toFixed(3)),
      rawDurationSec: Number(sc.rawDuration.toFixed(3)),
      trimmedDurationSec: Number(sc.trimmedDuration.toFixed(3)),
      phrases: sc.phraseSpans,
    })),
    metrics: {
      originalVoice: voiceOrigMetrics,
      masteredVoice: voiceMasterMetrics,
      audioMixPreview: mixMetrics,
    },
  };
  await writeFile(path.join(CANDIDATE_DIR, 'candidate-metadata.json'), `${JSON.stringify(metadata, null, 2)}\n`, 'utf8');
  console.log('\nBuilt full V2.3 voice candidate assets and metrics:');
  console.log(JSON.stringify(metadata.metrics, null, 2));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
