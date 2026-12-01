import { existsSync } from 'node:fs';
import {
  access,
  copyFile,
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { bundle } from '@remotion/bundler';
import { openBrowser, renderStill, selectComposition } from '@remotion/renderer';
import { buildReelTimeline } from '../src/engine/timeline/reel';
import { optionLetters, ReelConfigSchema } from '../src/schemas/reel.schema';
import type { TryoutReelProps } from '../src/templates/TryoutReel';
import { makeReelAudio } from './lib/reel-audio';
import { assembleReel } from './lib/reel-video';

const { values } = parseArgs({
  options: {
    config: { type: 'string' },
    'audio-dir': { type: 'string' },
    tts: { type: 'string' },
    'scenes-only': { type: 'boolean' },
    overwrite: { type: 'boolean' },
  },
});
if (!values.config)
  throw new Error(
    'Gunakan pnpm render:reel --config reels/q32.json [--audio-dir <folder> | --tts windows | --tts gemini] [--scenes-only] [--overwrite].',
  );
const provider = values.tts;
if (provider !== undefined && provider !== 'windows' && provider !== 'gemini')
  throw new Error('--tts hanya menerima windows atau gemini.');
if (provider && values['audio-dir']) throw new Error('Pilih --tts atau --audio-dir.');
const source = ReelConfigSchema.parse(JSON.parse(await readFile(values.config, 'utf8')));
const root = process.cwd();
const out = path.join(root, 'out');
const output = path.join(out, `video-${source.id}.mp4`);
const publicScenes = path.join(root, 'public', `scenes-${source.id}`);
const publicAudio = path.join(root, 'public', 'audio', source.id);
const scenesOnly = values['scenes-only'];
await mkdir(out, { recursive: true });
if ((await realpath(out)) !== path.join(await realpath(root), 'out'))
  throw new Error('Folder out harus berada di dalam proyek.');

// Each reel has its own lock and private bundle so two renders cannot mix their assets.
const lock = path.join(out, `.${source.id}.lock`);
await mkdir(lock).catch((error: NodeJS.ErrnoException) => {
  if (error.code === 'EEXIST')
    throw new Error(`Reel ${source.id} sedang dirender. Folder lock: ${lock}`);
  throw error;
});

try {
  if (
    !scenesOnly &&
    !values.overwrite &&
    (await access(output).then(
      () => true,
      () => false,
    ))
  ) {
    throw new Error(
      `Video sudah ada: ${output}. Gunakan --overwrite untuk merender ulang.`,
    );
  }
  const work = await mkdtemp(path.join(lock, 'build-'));
  const stagedPublic = path.join(work, 'public');
  const audio = path.join(stagedPublic, 'audio', source.id);
  const mascot = 'brand/mascot/maskot-bedah.webp';
  await mkdir(path.join(stagedPublic, 'brand', 'mascot'), { recursive: true });
  await copyFile(path.join(root, 'public', mascot), path.join(stagedPublic, mascot));

  const prepared = scenesOnly
    ? { segments: buildReelTimeline([1, 1, 2, 2, 1, 7]), names: [] }
    : await makeReelAudio({
        source,
        directory: audio,
        audioDir: values['audio-dir'],
        root,
        provider,
      });
  const tryout: TryoutReelProps = { source, segments: prepared.segments };
  const serveUrl = await bundle({
    entryPoint: path.join(root, 'src/index.ts'),
    outDir: path.join(work, 'bundle'),
    publicDir: stagedPublic,
  });
  const installedChrome =
    process.platform === 'win32'
      ? [
          process.env.ProgramFiles,
          process.env['ProgramFiles(x86)'],
          process.env.LOCALAPPDATA,
        ]
          .filter((directory) => directory !== undefined)
          .map((directory) =>
            path.join(directory, 'Google', 'Chrome', 'Application', 'chrome.exe'),
          )
          .find(existsSync)
      : undefined;
  const browserExecutable =
    process.env.REMOTION_BROWSER_EXECUTABLE ?? installedChrome ?? null;
  const browser = await openBrowser('chrome', { browserExecutable });
  const scenes = new Map<ReelSlide, string>();
  const stagedVideo = path.join(work, 'video.mp4');

  try {
    const inputProps = { tryout: { ...tryout, still: 'slide' } };
    const composition = await selectComposition({
      serveUrl,
      id: 'BedahSKDReel',
      inputProps,
      puppeteerInstance: browser,
    });
    for (const segment of prepared.segments) {
      if (scenes.has(segment.slide)) continue;
      const name = `${String(scenes.size + 1).padStart(2, '0')}.png`;
      await renderStill({
        composition,
        inputProps,
        serveUrl,
        frame: segment.from,
        imageFormat: 'png',
        output: path.join(work, name),
        puppeteerInstance: browser,
      });
      scenes.set(segment.slide, name);
    }

    if (!scenesOnly) {
      const confettiProps = { tryout: { ...tryout, still: 'confetti' } };
      const confettiComposition = await selectComposition({
        serveUrl,
        id: 'BedahSKDReel',
        inputProps: confettiProps,
        puppeteerInstance: browser,
      });
      await renderStill({
        composition: confettiComposition,
        inputProps: confettiProps,
        serveUrl,
        frame: 0,
        imageFormat: 'png',
        output: path.join(work, 'confetti.png'),
        puppeteerInstance: browser,
      });
    }
  } finally {
    await browser.close(true, 'info', false);
  }

  if (!scenesOnly) {
    console.log(`Menyusun sembilan segmen ${source.id}…`);
    await assembleReel({
      work,
      output: stagedVideo,
      audio: path.join(audio, 'narration_mix.m4a'),
      scenes,
      segments: prepared.segments,
    });
  }
  await mkdir(publicScenes, { recursive: true });
  for (const name of scenes.values())
    await copyFile(path.join(work, name), path.join(publicScenes, name));
  if (!scenesOnly) {
    await mkdir(publicAudio, { recursive: true });
    for (const name of prepared.names)
      await copyFile(path.join(audio, name), path.join(publicAudio, name));
    const caption = `${source.label}\n\n${source.soal}\n\n${source.opsi.map((option, i) => `${optionLetters[i]}. ${option}`).join('\n')}\n\nCoba Tryout Gratis Bedah SKD.`;
    const campaign = String(source.kampanye ?? source.no_soal).padStart(2, '0');
    await writeFile(
      path.join(out, `instagram-${source.id}.txt`),
      `${caption} Link di bio.\n`,
      'utf8',
    );
    await writeFile(
      path.join(out, `threads-${source.id}.txt`),
      `${caption}\nhttps://bedahskd.online/?src=threads&camp=reels-${campaign}\n`,
      'utf8',
    );
    await copyFile(path.join(work, '01.png'), path.join(out, `cover-${source.id}.png`));
    await writeFile(
      path.join(out, `timeline-${source.id}.json`),
      `${JSON.stringify(prepared.segments, null, 2)}\n`,
      'utf8',
    );
    await rename(stagedVideo, output);
    console.log(`Video selesai: ${output}`);
  } else {
    console.log(`Enam scene selesai: ${publicScenes}`);
  }
} finally {
  if ((await realpath(lock)) === path.join(await realpath(out), path.basename(lock))) {
    await rm(lock, { recursive: true, force: true });
  }
}

type ReelSlide = TryoutReelProps['segments'][number]['slide'];
