import {access, copyFile, mkdir, mkdtemp, readFile, realpath, rename, rm, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {parseArgs} from 'node:util';
import {bundle} from '@remotion/bundler';
import {renderMedia, renderStill, selectComposition} from '@remotion/renderer';
import {buildV2ReelConfig} from '../src/content/reel-to-v2';
import {ReelConfigSchema} from '../src/schemas/reel.schema';
import {runMediaQa} from './lib/media-qa';
import {createVoiceAReelAudio} from './lib/v2-reel-audio';

const {values} = parseArgs({options: {config: {type: 'string'}, overwrite: {type: 'boolean'}}});
if (!values.config) throw new Error('Gunakan pnpm render:reel-v2 --config reels/q34.json --overwrite.');
const root = process.cwd();
const source = ReelConfigSchema.parse(JSON.parse(await readFile(values.config, 'utf8')));
const out = path.join(root, 'out');
const output = path.join(out, `video-${source.id}.mp4`);
const voiceCache = path.join(out, `voice-a-${source.id}`);
await mkdir(out, {recursive: true});
if ((await realpath(out)) !== path.join(await realpath(root), 'out')) throw new Error('Folder output harus berada di proyek.');
if (!values.overwrite && await access(output).then(() => true, () => false)) throw new Error(`Video sudah ada: ${output}. Gunakan --overwrite.`);

const work = await mkdtemp(path.join(out, `.v2-${source.id}-`));
const stagedPublic = path.join(work, 'public');
const stagedAudio = path.join(stagedPublic, 'audio', source.id);
const stagedMusic = path.join(stagedPublic, 'content', 'tiu-deret-angka-001', 'audio');
const stagedOutput = path.join(work, 'video.mp4');
try {
  await mkdir(stagedAudio, {recursive: true});
  await mkdir(path.join(stagedPublic, 'brand', 'mascot'), {recursive: true});
  await mkdir(stagedMusic, {recursive: true});
  await copyFile(path.join(root, 'public', 'brand', 'mascot', 'maskot-bedah.webp'), path.join(stagedPublic, 'brand', 'mascot', 'maskot-bedah.webp'));
  await copyFile(path.join(root, 'public', 'content', 'tiu-deret-angka-001', 'audio', 'background-music.wav'), path.join(stagedMusic, 'background-music.wav'));

  const voiceoverCache = path.join(voiceCache, 'voiceover.wav');
  const voice = await createVoiceAReelAudio({source, directory: voiceCache, root});
  await copyFile(voiceoverCache, path.join(stagedAudio, 'voiceover.wav'));
  const config = buildV2ReelConfig(source, {
    voiceover: `audio/${source.id}/voiceover.wav`,
    backgroundMusic: 'content/tiu-deret-angka-001/audio/background-music.wav',
    durations: voice.durations,
  });
  await writeFile(path.join(work, 'config.json'), `${JSON.stringify(config, null, 2)}\n`, 'utf8');

  const serveUrl = await bundle({entryPoint: path.join(root, 'src/index.ts'), outDir: path.join(work, 'bundle'), publicDir: stagedPublic});
  const inputProps = {config};
  const composition = await selectComposition({serveUrl, id: 'BedahSKDReel', inputProps});
  await renderStill({composition, serveUrl, inputProps, frame: 0, imageFormat: 'png', output: path.join(work, 'cover.png')});
  console.log(`Merender ${source.id} dengan template V2.3: ${composition.durationInFrames} frame.`);
  let lastBucket = -1;
  await renderMedia({
    composition,
    serveUrl,
    inputProps,
    outputLocation: stagedOutput,
    codec: 'h264',
    pixelFormat: 'yuv420p',
    audioCodec: 'aac',
    audioBitrate: '256k',
    x264Preset: 'medium',
    onProgress: ({renderedFrames, progress}) => {
      const bucket = Math.floor(progress * 10);
      if (bucket > lastBucket) {
        lastBucket = bucket;
        console.log(`Frame ${renderedFrames}/${composition.durationInFrames} (${Math.round(progress * 100)}%)`);
      }
    },
  });
  if (values.overwrite) await rm(output, {force: true});
  await rename(stagedOutput, output);
  await copyFile(path.join(work, 'cover.png'), path.join(out, `cover-${source.id}.png`));
  await writeFile(path.join(out, `v2-config-${source.id}.json`), `${JSON.stringify(config, null, 2)}\n`, 'utf8');
  const qa = await runMediaQa({
    projectRoot: work,
    config,
    videoPath: output,
    expectedFrames: composition.durationInFrames,
  });
  for (const check of qa.checks) {
    console.log(`${check.pass ? '[PASS]' : '[FAIL]'} ${check.name}: ${check.detail}`);
  }
  await writeFile(path.join(out, `qa-${source.id}.json`), `${JSON.stringify(qa, null, 2)}\n`, 'utf8');
  if (!qa.passed) throw new Error(`QA gagal untuk ${output}`);
  console.log(`Selesai: ${output}`);
} finally {
  await rm(work, {recursive: true, force: true});
}
process.exit(0);
