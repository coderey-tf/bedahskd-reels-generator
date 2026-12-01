/**
 * Assemble, master, measure, and build matched-loudness comparisons and staged preview mixes
 * in `bedahskd-v2.3/final-refinement/`.
 *
 * Strictly preserves:
 * - `bedahskd-v2.3/full-voice-candidate/` (approved V2.3 baseline)
 * - Questions, Options, Explanation, and Answer Reveal voice audio verbatim
 * - `public/content/`, `content/`, `dist/`, and `bedahskd-v2-refinement/`
 */
import {execFile} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdir, readFile, rm, stat, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {promisify} from 'node:util';
import {serializeSrt} from './lib/srt.mjs';

const execFileAsync = promisify(execFile);

const FPS = 30;
const ROOT = process.cwd();
const BASELINE_DIR = path.resolve(ROOT, 'bedahskd-v2.3', 'full-voice-candidate');
const STAGING_DIR = path.resolve(ROOT, 'bedahskd-v2.3', 'final-refinement');
const RAW_DIR = path.join(STAGING_DIR, 'raw');
const TMP_DIR = path.join(STAGING_DIR, 'tmp');
const BG_MUSIC_PATH = path.resolve(ROOT, 'public', 'content', 'tiu-deret-angka-001', 'audio', 'background-music.wav');

const PRE_MASTER_FILTER = [
  'highpass=f=75',
  'equalizer=f=220:t=q:w=1.2:g=-1.2',
  'equalizer=f=3200:t=q:w=1.4:g=1.4',
  'acompressor=threshold=-20dB:ratio=2.2:attack=15:release=140:makeup=1',
].join(',');

async function runFfmpeg(args) {
  const {stdout, stderr} = await execFileAsync('ffmpeg', ['-hide_banner', '-y', ...args], {
    maxBuffer: 16 * 1024 * 1024,
  });
  return {stdout, stderr};
}

async function probeAudio(filePath) {
  const {stdout} = await execFileAsync('ffprobe', [
    '-v',
    'error',
    '-show_entries',
    'stream=codec_name,sample_rate,channels,duration:format=duration,size',
    '-of',
    'json',
    filePath,
  ]);
  const parsed = JSON.parse(stdout);
  const stream = parsed.streams?.[0] ?? {};
  return {
    durationSec: Number(stream.duration ?? parsed.format?.duration ?? 0),
    sampleRate: Number(stream.sample_rate ?? 0),
    channels: Number(stream.channels ?? 0),
    codec: String(stream.codec_name ?? ''),
    sizeBytes: Number(parsed.format?.size ?? (await stat(filePath)).size),
  };
}

async function measureEbur128(filePath) {
  const {stderr} = await runFfmpeg(['-i', filePath, '-af', 'ebur128=peak=true', '-f', 'null', '-']);
  const summaryIdx = stderr.lastIndexOf('Summary:');
  const tail = summaryIdx >= 0 ? stderr.slice(summaryIdx) : stderr;
  const intMatch = tail.match(/Integrated loudness:\s*\r?\n\s*I:\s*(-?[0-9.]+)\s*LUFS/);
  const lraMatch = tail.match(/Loudness range:\s*\r?\n\s*LRA:\s*(-?[0-9.]+)\s*LU/);
  const peakMatch = tail.match(/True peak:\s*\r?\n\s*Peak:\s*(-?[0-9.]+)\s*dBFS/);
  return {
    integratedLufs: intMatch ? Number(intMatch[1]) : null,
    lra: lraMatch ? Number(lraMatch[1]) : null,
    truePeakDbfs: peakMatch ? Number(peakMatch[1]) : null,
  };
}

async function detectSilences(filePath, noiseDb = '-36dB', minDur = 0.12) {
  const {stderr} = await runFfmpeg(['-i', filePath, '-af', `silencedetect=noise=${noiseDb}:d=${minDur}`, '-f', 'null', '-']);
  const events = [];
  let currentStart = null;
  for (const line of stderr.split(/\r?\n/)) {
    const startMatch = line.match(/silence_start:\s*([0-9.]+)/);
    if (startMatch) currentStart = Number(startMatch[1]);
    const endMatch = line.match(/silence_end:\s*([0-9.]+)\s*\|\s*silence_duration:\s*([0-9.]+)/);
    if (endMatch) {
      events.push({
        start: currentStart ?? Number(endMatch[1]) - Number(endMatch[2]),
        end: Number(endMatch[1]),
        gap: Number(endMatch[2]),
      });
      currentStart = null;
    }
  }
  return events;
}

async function twoPassLoudnormMaster(inputPath, outputPath) {
  const prePath = path.join(TMP_DIR, `${path.basename(outputPath, '.wav')}-pre.wav`);
  await runFfmpeg([
    '-i',
    inputPath,
    '-af',
    PRE_MASTER_FILTER,
    '-ar',
    '48000',
    '-ac',
    '2',
    '-c:a',
    'pcm_s16le',
    prePath,
  ]);

  const {stderr: normStderr} = await runFfmpeg([
    '-i',
    prePath,
    '-af',
    'loudnorm=I=-16.0:TP=-1.5:LRA=6:print_format=json',
    '-f',
    'null',
    '-',
  ]);
  const jStart = normStderr.lastIndexOf('{');
  const jEnd = normStderr.lastIndexOf('}');
  const stats = JSON.parse(normStderr.slice(jStart, jEnd + 1));

  const filter = `loudnorm=I=-16.0:TP=-1.5:LRA=6:measured_I=${stats.input_i}:measured_TP=${stats.input_tp}:measured_LRA=${stats.input_lra}:measured_thresh=${stats.input_thresh}:offset=${stats.target_offset}:linear=true,alimiter=limit=0.841:level=disabled:attack=5:release=60`;
  await runFfmpeg(['-i', prePath, '-af', filter, '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', outputPath]);
  return outputPath;
}

async function normalizeToTarget48k(inputPath, outputPath) {
  const {stderr: normStderr} = await runFfmpeg([
    '-i',
    inputPath,
    '-af',
    'loudnorm=I=-16.0:TP=-1.5:LRA=6:print_format=json',
    '-f',
    'null',
    '-',
  ]);
  const jStart = normStderr.lastIndexOf('{');
  const jEnd = normStderr.lastIndexOf('}');
  const stats = JSON.parse(normStderr.slice(jStart, jEnd + 1));
  const filter = `loudnorm=I=-16.0:TP=-1.5:LRA=6:measured_I=${stats.input_i}:measured_TP=${stats.input_tp}:measured_LRA=${stats.input_lra}:measured_thresh=${stats.input_thresh}:offset=${stats.target_offset}:linear=true,alimiter=limit=0.841:level=disabled:attack=5:release=60`;
  await runFfmpeg(['-i', inputPath, '-af', filter, '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', outputPath]);
}

async function buildRefinedHook() {
  const rawHook = path.join(RAW_DIR, 'hook-raw.wav');
  if (!existsSync(rawHook)) {
    throw new Error(`Missing raw refined hook audio: ${rawHook}`);
  }
  const silences = await detectSilences(rawHook, '-40dB', 0.15);
  const rawInfo = await probeAudio(rawHook);
  // Expect two dead pauses separating Phrase 1, Phrase 2, Phrase 3.
  const internal = silences.filter((s) => s.start > 0.25 && s.end < rawInfo.durationSec - 0.15);
  const s1 = internal[0];
  const s2 = internal[1];
  const editedRawPath = path.join(TMP_DIR, 'hook-edited-raw.wav');

  if (s1 && s2) {
    // Tighten strictly the pure digital dead gaps (no speed/pitch change on any spoken syllable).
    const p1Start = 0;
    const p1End = Number((s1.start + 0.015).toFixed(3));
    const p2Start = Number(Math.max(s1.start + 0.02, s1.end - 0.015).toFixed(3));
    const p2End = Number((s2.start + 0.015).toFixed(3));
    const p3Start = Number(Math.max(s2.start + 0.02, s2.end - 0.015).toFixed(3));
    const p3End = Number((silences.at(-1)?.end > rawInfo.durationSec - 0.08 ? silences.at(-1).start + 0.035 : rawInfo.durationSec).toFixed(3));

    const gap1 = 0.18;
    const gap2 = 0.27;
    await runFfmpeg([
      '-i',
      rawHook,
      '-filter_complex',
      [
        `[0:a]atrim=${p1Start}:${p1End},asetpts=PTS-STARTPTS,afade=t=out:st=${Math.max(0, p1End - 0.015).toFixed(3)}:d=0.015[a1]`,
        `aevalsrc=0:s=24000:c=mono:d=${gap1}[g1]`,
        `[0:a]atrim=${p2Start}:${p2End},asetpts=PTS-STARTPTS,afade=t=in:st=0:d=0.012,afade=t=out:st=${Math.max(0, p2End - p2Start - 0.015).toFixed(3)}:d=0.015[a2]`,
        `aevalsrc=0:s=24000:c=mono:d=${gap2}[g2]`,
        `[0:a]atrim=${p3Start}:${p3End},asetpts=PTS-STARTPTS,afade=t=in:st=0:d=0.012,afade=t=out:st=${Math.max(0, p3End - p3Start - 0.02).toFixed(3)}:d=0.02[a3]`,
        `[a1][g1][a2][g2][a3]concat=n=5:v=0:a=1[out]`,
      ].join(';'),
      '-map',
      '[out]',
      '-ar',
      '24000',
      '-ac',
      '1',
      '-c:a',
      'pcm_s16le',
      editedRawPath,
    ]);
  } else {
    await runFfmpeg(['-i', rawHook, '-ar', '24000', '-ac', '1', '-c:a', 'pcm_s16le', editedRawPath]);
  }

  const outHook = path.join(STAGING_DIR, 'hook-voice-candidate.wav');
  await twoPassLoudnormMaster(editedRawPath, outHook);

  const info = await probeAudio(outHook);
  const ebu = await measureEbur128(outHook);
  const postSilences = await detectSilences(outHook, '-36dB', 0.14);
  const internalAfter = postSilences.filter((s) => s.start > 0.25 && s.end < info.durationSec - 0.2);

  // Determine exact phrase spans for Hook cues 1 & 2 and animation triggers.
  const phrase1Split = internalAfter.at(-1);
  const phrase2Break = internalAfter[0];
  const cue1LocalEnd = phrase1Split ? phrase1Split.start + 0.03 : 2.75;
  const cue2LocalStart = phrase1Split ? Math.max(phrase1Split.start + 0.04, phrase1Split.end - 0.015) : 3.1;
  const contrastLocalStart = phrase2Break ? Math.max(phrase2Break.start + 0.03, phrase2Break.end - 0.01) : 1.48;

  // Build matched-loudness side-by-side comparison: [Original V2.3 Hook @ -16 LUFS] + 0.8s gap + [Refined V2.3 Hook @ -16 LUFS].
  const origHookNorm = path.join(TMP_DIR, 'orig-hook-norm.wav');
  await normalizeToTarget48k(path.join(BASELINE_DIR, 'scene-01-hook.wav'), origHookNorm);
  const compPath = path.join(STAGING_DIR, 'hook-comparison.wav');
  await runFfmpeg([
    '-i',
    origHookNorm,
    '-i',
    outHook,
    '-filter_complex',
    'aevalsrc=0:s=48000:c=stereo:d=0.80[gap];[0:a][gap][1:a]concat=n=3:v=0:a=1[comp]',
    '-map',
    '[comp]',
    '-ar',
    '48000',
    '-ac',
    '2',
    '-c:a',
    'pcm_s16le',
    compPath,
  ]);

  return {
    file: outHook,
    comparisonFile: compPath,
    info,
    ebu,
    cue1LocalEndSec: Number(cue1LocalEnd.toFixed(3)),
    cue2LocalStartSec: Number(cue2LocalStart.toFixed(3)),
    contrastLocalStartSec: Number(contrastLocalStart.toFixed(3)),
  };
}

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

  let duckExpr = '1';
  for (const term of terms) {
    duckExpr = duckExpr === '1' ? term : `min(${duckExpr},${term})`;
  }
  const edgeFade = `min(if(lt(t,${fadeInSec}),t/${fadeInSec},1),if(gt(t,${(totalDurSec - fadeOutSec).toFixed(3)}),max(0,(${totalDurSec.toFixed(3)}-t)/${fadeOutSec}),1))`;
  return `${baseMusicVol}*${edgeFade}*${duckExpr}`;
}

async function buildCtaIfPresent() {
  const rawCta = path.join(RAW_DIR, 'cta-raw.wav');
  const baselineCta = path.join(BASELINE_DIR, 'scene-06-cta.wav');
  const outCta = path.join(STAGING_DIR, 'cta-voice-candidate.wav');

  if (!existsSync(rawCta)) {
    return {
      status: 'pending_quota',
      playbackFile: baselineCta,
      info: await probeAudio(baselineCta),
      ebu: await measureEbur128(baselineCta),
      comparisonFile: null,
    };
  }

  const silences = await detectSilences(rawCta, '-38dB', 0.16);
  const rawInfo = await probeAudio(rawCta);
  const startTrim = silences.length > 0 && silences[0].start < 0.05 ? Math.max(0, silences[0].end - 0.03) : 0;
  const endTrim =
    silences.length > 0 && Math.abs(silences.at(-1).end - rawInfo.durationSec) < 0.08
      ? Math.min(rawInfo.durationSec, silences.at(-1).start + 0.04)
      : rawInfo.durationSec;

  const trimmedCta = path.join(TMP_DIR, 'cta-trimmed-raw.wav');
  await runFfmpeg([
    '-i',
    rawCta,
    '-af',
    `atrim=start=${startTrim.toFixed(3)}:end=${endTrim.toFixed(3)},asetpts=PTS-STARTPTS`,
    '-ar',
    '24000',
    '-ac',
    '1',
    '-c:a',
    'pcm_s16le',
    trimmedCta,
  ]);
  await twoPassLoudnormMaster(trimmedCta, outCta);

  const origCtaNorm = path.join(TMP_DIR, 'orig-cta-norm.wav');
  await normalizeToTarget48k(baselineCta, origCtaNorm);
  const compCtaPath = path.join(STAGING_DIR, 'cta-comparison.wav');
  await runFfmpeg([
    '-i',
    origCtaNorm,
    '-i',
    outCta,
    '-filter_complex',
    'aevalsrc=0:s=48000:c=stereo:d=0.80[gap];[0:a][gap][1:a]concat=n=3:v=0:a=1[comp]',
    '-map',
    '[comp]',
    '-ar',
    '48000',
    '-ac',
    '2',
    '-c:a',
    'pcm_s16le',
    compCtaPath,
  ]);

  return {
    status: 'synthesized',
    playbackFile: outCta,
    info: await probeAudio(outCta),
    ebu: await measureEbur128(outCta),
    comparisonFile: compCtaPath,
  };
}

async function main() {
  await mkdir(TMP_DIR, {recursive: true});
  const baseMeta = JSON.parse(await readFile(path.join(BASELINE_DIR, 'candidate-metadata.json'), 'utf8'));

  const hook = await buildRefinedHook();
  const cta = await buildCtaIfPresent();

  // Reuse baseline scene clips verbatim for Scenes 2, 3, 4, and 5!
  const scenes = baseMeta.scenes.map((sc) => ({...sc}));
  const hookStartSec = scenes[0].clipStartGlobalSec; // 0.120s
  // Preserve Scene 2 start frame (138) so Questions, Options, Explanation, and Answer Reveal never shift.
  const hookEndSec = hookStartSec + hook.info.durationSec;
  const minHookFrames = Math.ceil((hookEndSec + 0.27) * FPS) + 4;
  if (minHookFrames > scenes[0].durationInFrames) {
    throw new Error(`Refined Hook (${hook.info.durationSec}s) exceeds 146-frame window.`);
  }

  // Update only Hook & (if updated) CTA cues; preserve cues 3..14 completely untouched.
  const cues = baseMeta.cues.map((c) => ({...c}));
  cues[0] = {
    ...cues[0],
    startMs: Math.round(hookStartSec * 1000),
    endMs: Math.round((hookStartSec + hook.cue1LocalEndSec) * 1000),
  };
  cues[1] = {
    ...cues[1],
    startMs: Math.round((hookStartSec + hook.cue2LocalStartSec) * 1000),
    endMs: Math.round((hookStartSec + hook.info.durationSec) * 1000),
  };

  if (cta.status === 'synthesized') {
    const ctaClipGlobalSec = scenes[5].clipStartGlobalSec;
    scenes[5].durationInFrames = Math.max(
      scenes[5].durationInFrames,
      Math.ceil((ctaClipGlobalSec + cta.info.durationSec + 1.0) * FPS) - scenes[5].startFrame,
    );
  }

  const totalFrames = scenes[5].startFrame + scenes[5].durationInFrames;
  const totalDurationSec = totalFrames / FPS;

  // Assemble full staged narration track by cleanly splicing at pure-silence boundaries (`4.700s` & `56.650s`)
  // so Questions, Options, Explanation, and Answer Reveal samples remain bit-identical to `voiceover-v2.3-candidate.wav`.
  const baselineVoicePath = path.join(BASELINE_DIR, 'voiceover-v2.3-candidate.wav');
  const hookSlotSec = 4.7;
  const ctaSpliceSec = 56.65;
  const ctaDelayAfterSpliceSec = Math.max(0, scenes[5].clipStartGlobalSec - ctaSpliceSec);
  const hookDelayMs = Math.round(hookStartSec * 1000);
  const ctaDelayAfterMs = Math.round(ctaDelayAfterSpliceSec * 1000);

  const stagedVoicePath = path.join(TMP_DIR, 'voice-refinement-full.wav');
  if (cta.status === 'synthesized') {
    await runFfmpeg([
      '-i',
      hook.file,
      '-i',
      baselineVoicePath,
      '-i',
      cta.playbackFile,
      '-filter_complex',
      [
        `[0:a]adelay=${hookDelayMs}|${hookDelayMs},apad=whole_dur=${hookSlotSec.toFixed(3)},atrim=0:${hookSlotSec.toFixed(3)},asetpts=PTS-STARTPTS[shook]`,
        `[1:a]atrim=${hookSlotSec.toFixed(3)}:${ctaSpliceSec.toFixed(3)},asetpts=PTS-STARTPTS[smid]`,
        `[2:a]adelay=${ctaDelayAfterMs}|${ctaDelayAfterMs}[scta]`,
        `[shook][smid][scta]concat=n=3:v=0:a=1,apad=whole_dur=${totalDurationSec.toFixed(4)}[vout]`,
      ].join(';'),
      '-map',
      '[vout]',
      '-t',
      totalDurationSec.toFixed(4),
      '-ar',
      '48000',
      '-ac',
      '2',
      '-c:a',
      'pcm_s16le',
      stagedVoicePath,
    ]);
  } else {
    await runFfmpeg([
      '-i',
      hook.file,
      '-i',
      baselineVoicePath,
      '-filter_complex',
      [
        `[0:a]adelay=${hookDelayMs}|${hookDelayMs},apad=whole_dur=${hookSlotSec.toFixed(3)},atrim=0:${hookSlotSec.toFixed(3)},asetpts=PTS-STARTPTS[shook]`,
        `[1:a]atrim=${hookSlotSec.toFixed(3)},asetpts=PTS-STARTPTS[srest]`,
        `[shook][srest]concat=n=2:v=0:a=1,apad=whole_dur=${totalDurationSec.toFixed(4)}[vout]`,
      ].join(';'),
      '-map',
      '[vout]',
      '-t',
      totalDurationSec.toFixed(4),
      '-ar',
      '48000',
      '-ac',
      '2',
      '-c:a',
      'pcm_s16le',
      stagedVoicePath,
    ]);
  }

  // Extend untouched background-music.wav non-destructively to match staged duration.
  const musicExtendedPath = path.join(TMP_DIR, 'music-extended-48k.wav');
  await runFfmpeg([
    '-i',
    BG_MUSIC_PATH,
    '-i',
    BG_MUSIC_PATH,
    '-filter_complex',
    `[0:a]atrim=0:56.0,asetpts=PTS-STARTPTS[m1];[1:a]atrim=16.0:${(16.0 + Math.max(8, totalDurationSec - 54.0)).toFixed(3)},asetpts=PTS-STARTPTS[m2];[m1][m2]acrossfade=d=2.0:c1=tri:c2=tri,aresample=48000[mout]`,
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

  const duckExpr = generateDuckingVolumeExpression(cues, 0.34, 0.30, 0.14, 0.24, totalDurationSec, 0.4, 0.6);
  const audioPreviewPath = path.join(STAGING_DIR, 'audio-refinement-preview.wav');
  await runFfmpeg([
    '-i',
    stagedVoicePath,
    '-i',
    musicExtendedPath,
    '-filter_complex',
    `[1:a]volume='${duckExpr}':eval=frame[mduck];[0:a][mduck]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.841:level=disabled:attack=5:release=60[mixout]`,
    '-map',
    '[mixout]',
    '-ar',
    '48000',
    '-ac',
    '2',
    '-c:a',
    'pcm_s16le',
    audioPreviewPath,
  ]);

  const srtPath = path.join(STAGING_DIR, 'captions-v2.3-refinement.srt');
  await writeFile(srtPath, serializeSrt(cues), 'utf8');

  const metaOut = {
    totalFrames,
    fps: FPS,
    totalDurationSec,
    hookTiming: {
      durationSec: hook.info.durationSec,
      contrastStartFrame: Math.round((hookStartSec + hook.contrastLocalStartSec) * FPS),
      cue1EndFrame: Math.round((hookStartSec + hook.cue1LocalEndSec) * FPS),
      cue2StartFrame: Math.round((hookStartSec + hook.cue2LocalStartSec) * FPS),
    },
    ctaAudioStatus: cta.status,
    cues,
    scenes,
    metrics: {
      hookVoiceCandidate: {...hook.ebu, ...hook.info},
      ctaVoiceStatus: cta.status,
      audioRefinementPreview: {...(await measureEbur128(audioPreviewPath)), ...(await probeAudio(audioPreviewPath))},
    },
  };
  await writeFile(path.join(STAGING_DIR, 'refinement-metadata.json'), `${JSON.stringify(metaOut, null, 2)}\n`, 'utf8');
  await rm(path.join(TMP_DIR, 'orig-hook-norm.wav'), {force: true});
  await rm(path.join(TMP_DIR, 'orig-cta-norm.wav'), {force: true});
  console.log(JSON.stringify(metaOut.metrics, null, 2));
  console.log('Hook timing frames:', JSON.stringify(metaOut.hookTiming));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
