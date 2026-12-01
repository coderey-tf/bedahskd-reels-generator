import {access, mkdir} from 'node:fs/promises';
import path from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';

const execFileAsync = promisify(execFile);
const args = process.argv.slice(2);
const flag = args.indexOf('--content');
const contentId = flag >= 0 ? args[flag + 1] : undefined;
const timeFlag = args.indexOf('--time');
const timeSeconds = timeFlag >= 0 ? Number(args[timeFlag + 1]) : 1;
if (!contentId) throw new Error('Usage: pnpm run thumbnail -- --content <content-id> [--time 1]');
if (!Number.isFinite(timeSeconds) || timeSeconds < 0) throw new Error('--time must be a non-negative number.');

const outputDir = path.resolve(process.cwd(), 'dist', contentId);
const videoPath = path.join(outputDir, 'video.mp4');
const thumbnailPath = path.join(outputDir, 'thumbnail.png');
await access(videoPath);
await mkdir(outputDir, {recursive: true});
await execFileAsync('ffmpeg', ['-y', '-ss', String(timeSeconds), '-i', videoPath, '-frames:v', '1', '-vf', 'scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2', thumbnailPath]);
console.log(`Generated ${thumbnailPath}`);
