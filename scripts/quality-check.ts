import {access, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {resolveContent} from '../src/content/resolve-content';
import {buildTimeline} from '../src/engine/timeline/timeline.mjs';
import {runMediaQa} from './lib/media-qa';

const args = process.argv.slice(2);
const flag = args.indexOf('--content');
const contentId = flag >= 0 ? args[flag + 1] : undefined;
const outDirFlag = args.indexOf('--out-dir');
const customOutDir = outDirFlag >= 0 ? args[outDirFlag + 1] : undefined;
if (!contentId) throw new Error('Usage: pnpm run qa -- --content <content-id> [--out-dir <dir>]');
if (outDirFlag >= 0 && !customOutDir) throw new Error('--out-dir requires a directory path.');

const root = process.cwd();
const config = resolveContent(contentId);
const timeline = buildTimeline(config.scenes);
const outputDir = customOutDir ? path.resolve(root, customOutDir) : path.resolve(root, 'dist', contentId);
const videoPath = path.join(outputDir, 'video.mp4');
await access(videoPath);

const report = await runMediaQa({
  projectRoot: root,
  config,
  videoPath,
  expectedFrames: config.video.expectedDurationInFrames ?? timeline.totalDurationInFrames,
});
for (const check of report.checks) {
  console.log(`${check.pass ? '[PASS]' : '[FAIL]'} ${check.name}${check.detail ? ` (${check.detail})` : ''}`);
}
await writeFile(path.join(outputDir, 'quality-report.json'), `${JSON.stringify(report, null, 2)}\n`, 'utf8');
if (!report.passed) process.exit(1);
console.log('QUALITY CHECK: PASSED');
