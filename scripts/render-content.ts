import {access, mkdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';
import {resolveContent} from '../src/content/resolve-content';
import {runMediaQa} from './lib/media-qa';
import {serializeSrt} from './lib/srt.mjs';

const execFileAsync = promisify(execFile);
const args = process.argv.slice(2);
const flag = args.indexOf('--content');
const contentId = flag >= 0 ? args[flag + 1] : undefined;
const outDirFlag = args.indexOf('--out-dir');
const customOutDir = outDirFlag >= 0 ? args[outDirFlag + 1] : undefined;
const bitrateFlag = args.indexOf('--bitrate');
const customBitrate = bitrateFlag >= 0 ? args[bitrateFlag + 1] : undefined;
const crfFlag = args.indexOf('--crf');
const customCrf = crfFlag >= 0 ? Number(args[crfFlag + 1]) : undefined;
const overwrite = args.includes('--overwrite');
const previewMode = args.includes('--preview');

if (!contentId) {
  throw new Error(
    'Usage: pnpm run render -- --content <content-id> [--out-dir <dir>] [--bitrate <rate> | --crf <n>] [--preview] [--overwrite]',
  );
}
if (outDirFlag >= 0 && !customOutDir) throw new Error('--out-dir requires a directory path.');
if (bitrateFlag >= 0 && !customBitrate) throw new Error('--bitrate requires a rate string (e.g. 5M).');
if (crfFlag >= 0 && (!Number.isFinite(customCrf) || customCrf! < 1 || customCrf! > 51)) {
  throw new Error('--crf requires an integer from 1 to 51.');
}
if (customBitrate && customCrf !== undefined) throw new Error('Pass either --bitrate or --crf, not both.');

const resolvedCrf = previewMode && customCrf === undefined && !customBitrate ? 24 : customCrf;
const resolvedVideoBitrate = resolvedCrf === undefined ? (customBitrate ?? '5M') : undefined;

const root = process.cwd();
const config = resolveContent(contentId);
if (config.status !== 'approved') {
  console.warn(`WARNING: ${contentId} is ${config.status}. Rendering is allowed for review, not publication approval.`);
}

const outputDir = customOutDir ? path.resolve(root, customOutDir) : path.resolve(root, 'dist', contentId);
const outputLocation = path.join(outputDir, previewMode ? 'preview-video.mp4' : 'video.mp4');
const thumbnailLocation = path.join(outputDir, 'thumbnail.png');
await mkdir(outputDir, {recursive: true});

if (!previewMode) {
  try {
    await access(outputLocation);
    if (!overwrite) throw new Error(`Output already exists: ${outputLocation}. Use --overwrite to replace it.`);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
}

console.log('Bundling Remotion project…');
const serveUrl = await bundle({entryPoint: path.resolve(root, 'src/index.ts')});
const inputProps = {contentId};
console.log('Selecting composition…');
const composition = await selectComposition({serveUrl, id: 'BedahSKDReels', inputProps});
console.log(
  `Rendering ${contentId}${previewMode ? ' (preview)' : ''}: ${composition.durationInFrames} frames (${resolvedCrf !== undefined ? `CRF ${resolvedCrf}` : `videoBitrate ${resolvedVideoBitrate}`})…`,
);
await renderMedia({
  composition,
  serveUrl,
  codec: 'h264',
  pixelFormat: 'yuv420p',
  x264Preset: previewMode ? 'veryfast' : 'medium',
  ...(resolvedCrf !== undefined ? {crf: resolvedCrf} : {videoBitrate: resolvedVideoBitrate}),
  audioCodec: 'aac',
  audioBitrate: previewMode ? '192k' : '256k',
  outputLocation,
  inputProps,
  onProgress: ({progress}) => process.stdout.write(`\rRender progress: ${(progress * 100).toFixed(1)}%`),
});
process.stdout.write('\n');

if (previewMode) {
  const report = await runMediaQa({
    projectRoot: root,
    config,
    videoPath: outputLocation,
    expectedFrames: composition.durationInFrames,
  });
  for (const check of report.checks) {
    console.log(`${check.pass ? '[PASS]' : '[FAIL]'} ${check.name}`);
  }
  await writeFile(path.join(outputDir, 'preview-quality-report.json'), `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  console.log(`\nPREVIEW_VIDEO: ${outputLocation}`);
  process.exit(report.passed ? 0 : 1);
}

console.log('Generating thumbnail…');
await execFileAsync('ffmpeg', [
  '-y',
  '-ss',
  '1',
  '-i',
  outputLocation,
  '-frames:v',
  '1',
  '-vf',
  'scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2',
  thumbnailLocation,
]);

const cues = config.captions.cues ?? [];
await writeFile(path.join(outputDir, 'captions.srt'), cues.length ? serializeSrt(cues) : '', 'utf8');
const socialText = [config.social.caption.trim(), config.social.hashtags.join(' ')].filter(Boolean).join('\n\n') + '\n';
await writeFile(path.join(outputDir, 'social-caption.txt'), socialText, 'utf8');

console.log('Running FFprobe quality checks…');
const report = await runMediaQa({
  projectRoot: root,
  config,
  videoPath: outputLocation,
  expectedFrames: composition.durationInFrames,
  hasThumbnail: true,
});
for (const check of report.checks) {
  console.log(`${check.pass ? '[PASS]' : '[FAIL]'} ${check.name}`);
}

const manifest = {
  contentId: config.id,
  title: config.title,
  category: config.category,
  topic: config.topic,
  template: config.template,
  status: config.status,
  renderedAt: new Date().toISOString(),
  durationInFrames: composition.durationInFrames,
  fps: composition.fps,
  width: composition.width,
  height: composition.height,
  codec: 'h264',
  pixelFormat: 'yuv420p',
  targetVideoBitrate: resolvedCrf !== undefined ? `crf-${resolvedCrf}` : resolvedVideoBitrate,
  videoBitrateKbps: report.videoBitrateKbps,
  audioCodec: 'aac',
  audioSampleRateHz: report.streams.find((stream) => stream.codecType === 'audio')?.sampleRate
    ? Number(report.streams.find((stream) => stream.codecType === 'audio')?.sampleRate)
    : null,
  outputFiles: ['video.mp4', 'thumbnail.png', 'captions.srt', 'social-caption.txt', 'render-manifest.json', 'quality-report.json'],
  editorialNotes: config.editorialNotes,
};

await writeFile(path.join(outputDir, 'render-manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
await writeFile(path.join(outputDir, 'quality-report.json'), `${JSON.stringify(report, null, 2)}\n`, 'utf8');
if (!report.passed) {
  throw new Error(`Render completed but post-render QC failed. Inspect ${path.join(outputDir, 'quality-report.json')}.`);
}
console.log(`\nPRODUCTION PACKAGE COMPLETE: ${outputDir}`);
process.exit(0);
