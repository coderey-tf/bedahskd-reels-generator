import {execFile} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {promisify} from 'node:util';
import {planV2ReelTiming} from '../../src/content/reel-to-v2';
import {resolveGeminiApiKey, synthesizeSegment} from '../generate-voice-candidate.mjs';
import type {ReelConfig} from '../../src/schemas/reel.schema';

const run = promisify(execFile);

const styles = [
  'energetic, curious, engaging Indonesian tutor, brisk upbeat hook with conversational warmth',
  'warm, clear, natural conversational Indonesian tutor',
  'clear, rhythmic, confident Indonesian tutor reading multiple choice options smoothly',
  'calm, patient, intelligent tutor, measured slower pace, clear emphasis on the reasoning',
  'confident, warm, reassuring tutor with a satisfied reveal tone, steady teaching reminder',
  'warm, friendly, conversational Indonesian tutor extending a genuine invitation, never a hard-sell ad',
];

async function probeDurationSec(file: string): Promise<number> {
  const {stdout} = await run('ffprobe', [
    '-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file,
  ]);
  return Number(stdout.trim());
}

export async function createVoiceAReelAudio({source, directory, root}: {source: ReelConfig; directory: string; root: string}) {
  await mkdir(directory, {recursive: true});
  const cachedLines = source.narasi.map((_, index) => path.join(directory, `line${index + 1}.wav`));
  const durations: number[] = [];

  if (cachedLines.every(existsSync)) {
    for (const file of cachedLines) {
      durations.push(await probeDurationSec(file));
    }
  } else {
    const apiKey = await resolveGeminiApiKey(root);
    if (!apiKey) throw new Error('GEMINI_API_KEY belum tersedia untuk menghasilkan Voice A.');
    for (const [index, text] of source.narasi.entries()) {
      const normalized = path.join(directory, `line${index + 1}.wav`);
      if (existsSync(normalized)) {
        durations.push(await probeDurationSec(normalized));
        continue;
      }
      const rawFile = path.join(directory, `scene-${String(index + 1).padStart(2, '0')}.wav`);
      const data = await synthesizeSegment(apiKey, {id: `${source.id}-${index + 1}`, ttsText: text, style: styles[index]});
      await writeFile(rawFile, data);
      await run('ffmpeg', ['-y', '-v', 'error', '-i', rawFile, '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', normalized]);
      durations.push(await probeDurationSec(normalized));
    }
  }

  const timing = planV2ReelTiming(durations);
  const totalSec = timing.totalDurationInFrames / 30;
  const voiceover = path.join(directory, 'voiceover.wav');
  const delayFilters = cachedLines
    .map((_, index) => {
      const delayMs = Math.round(timing.audioStartTimesSec[index] * 1000);
      return `[${index}:a]asetpts=PTS-STARTPTS,adelay=${delayMs}|${delayMs}[a${index}]`;
    })
    .join(';');
  const mixInputs = cachedLines.map((_, index) => `[a${index}]`).join('');
  await run('ffmpeg', [
    '-y',
    '-v', 'error',
    ...cachedLines.flatMap((file) => ['-i', file]),
    '-filter_complex',
    `${delayFilters};${mixInputs}amix=inputs=${cachedLines.length}:duration=longest:normalize=0,apad=whole_dur=${totalSec.toFixed(3)},atrim=0:${totalSec.toFixed(3)}[out]`,
    '-map', '[out]', '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', voiceover,
  ]);
  return {voiceover, durations, files: [...cachedLines, 'voiceover.wav']};
}
