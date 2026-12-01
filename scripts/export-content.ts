import {mkdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {resolveContent} from '../src/content/resolve-content';
import {serializeSrt} from './lib/srt.mjs';

const args = process.argv.slice(2);
const flag = args.indexOf('--content');
const contentId = flag >= 0 ? args[flag + 1] : undefined;
const outDirFlag = args.indexOf('--out-dir');
const customOutDir = outDirFlag >= 0 ? args[outDirFlag + 1] : undefined;
if (!contentId) throw new Error('Usage: pnpm run export -- --content <content-id> [--out-dir <dir>]');
if (outDirFlag >= 0 && !customOutDir) throw new Error('--out-dir requires a directory path.');

const config = resolveContent(contentId);
const outputDir = customOutDir ? path.resolve(process.cwd(), customOutDir) : path.resolve(process.cwd(), 'dist', contentId);
await mkdir(outputDir, {recursive: true});
const cues = config.captions.cues ?? [];
await writeFile(path.join(outputDir, 'captions.srt'), cues.length ? serializeSrt(cues) : '', 'utf8');
const hashtags = config.social.hashtags.join(' ');
const socialText = [config.social.caption.trim(), hashtags].filter(Boolean).join('\n\n') + '\n';
await writeFile(path.join(outputDir, 'social-caption.txt'), socialText, 'utf8');
console.log(`Exported captions.srt and social-caption.txt to dist/${contentId}/`);
