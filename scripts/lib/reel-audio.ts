import { execFile } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { resolveGeminiApiKey, synthesizeSegment } from '../generate-voice-candidate.mjs';
import { buildReelTimeline, REEL_FPS } from '../../src/engine/timeline/reel';
import type { ReelConfig } from '../../src/schemas/reel.schema';

const run = promisify(execFile);
const style =
  'Tutor Indonesia yang hangat, natural, jelas, dan sedikit energik. Baca persis naskah yang diberikan.';

export async function makeReelAudio({
  source,
  directory,
  audioDir,
  root,
  provider,
}: {
  source: ReelConfig;
  directory: string;
  audioDir?: string;
  root: string;
  provider?: 'windows' | 'gemini';
}) {
  await mkdir(directory, { recursive: true });
  let apiKey: string | undefined;
  if (!audioDir) {
    if (provider === 'gemini') {
      apiKey = await resolveGeminiApiKey(root);
      if (!apiKey) throw new Error('Atur GEMINI_API_KEY untuk --tts gemini.');
    } else {
      if (process.platform !== 'win32')
        throw new Error('Gunakan --audio-dir atau --tts gemini di luar Windows.');
      const configPath = path.join(directory, 'source.json');
      await writeFile(configPath, JSON.stringify(source), 'utf8');
      const { stdout } = await run('powershell.exe', [
        '-NoProfile',
        '-NonInteractive',
        '-File',
        path.join(root, 'scripts/lib/synthesize-windows.ps1'),
        '-ConfigPath',
        configPath,
        '-OutputPath',
        directory,
      ]);
      console.log(stdout.trim());
    }
  }
  const names = source.narasi.map((_, index) => `line${index + 1}.wav`);
  const durations: number[] = [];
  for (const [index, name] of names.entries()) {
    const normalized = path.join(directory, name);
    const raw = audioDir
      ? path.resolve(audioDir, name)
      : path.join(directory, `raw-${name}`);
    if (apiKey) {
      console.log(`Membuat narasi ${index + 1}/6 untuk ${source.id}…`);
      const wav = await synthesizeSegment(apiKey, {
        id: `${source.id}-${name}`,
        ttsText: source.narasi[index],
        style,
      });
      await writeFile(raw, wav);
    }
    await run('ffmpeg', [
      '-v',
      'error',
      '-i',
      raw,
      '-map',
      '0:a:0',
      '-ar',
      '48000',
      '-ac',
      '2',
      '-c:a',
      'pcm_s16le',
      normalized,
    ]);
    const { stdout } = await run('ffprobe', [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'default=nw=1:nk=1',
      normalized,
    ]);
    durations.push(Number(stdout.trim()));
  }

  const segments = buildReelTimeline(durations);
  const last = segments.at(-1)!;
  const runtime = (last.from + last.duration) / REEL_FPS;
  const music = path.join(
    root,
    'public/content/tiu-deret-angka-001/audio/background-music.wav',
  );
  await run('ffmpeg', [
    '-v',
    'error',
    ...names.flatMap((name) => ['-i', path.join(directory, name)]),
    '-stream_loop',
    '-1',
    '-i',
    music,
    '-filter_complex',
    `[0:a][1:a][2:a][3:a][4:a][5:a]concat=n=6:v=0:a=1,volume=0.88,apad[voice];[6:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=0.12,afade=t=in:d=0.4,afade=t=out:st=${runtime - 0.6}:d=0.6[music];[voice][music]amix=inputs=2:normalize=0[mix]`,
    '-map',
    '[mix]',
    '-t',
    String(runtime),
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    path.join(directory, 'narration_mix.m4a'),
  ]);
  return { segments, names: [...names, 'narration_mix.m4a'] };
}
