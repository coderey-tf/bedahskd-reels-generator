import {existsSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {contentRegistry, contentIds} from '../src/generated/content-registry';
import {VideoConfigSchema} from '../src/schemas/video.schema';
import {buildTimeline} from '../src/engine/timeline/timeline.mjs';
import {parseSrt} from './lib/srt.mjs';

const args = process.argv.slice(2);
const contentFlag = args.indexOf('--content');
const requestedId = contentFlag >= 0 ? args[contentFlag + 1] : undefined;
const root = process.cwd();
const entries = Object.entries(contentRegistry).filter(([id]) => !requestedId || id === requestedId);

if (requestedId && entries.length === 0) {
  console.error(`Unknown content ID: ${requestedId}. Available: ${contentIds.join(', ')}`);
  process.exit(1);
}

let failed = false;
for (const [id, raw] of entries) {
  console.log(`\nCONTENT VALIDATION: ${id}`);
  const parsed = VideoConfigSchema.safeParse(raw);
  if (!parsed.success) {
    failed = true;
    console.error('[FAIL] Schema');
    for (const issue of parsed.error.issues) console.error(`  - ${issue.path.join('.') || '(root)'}: ${issue.message}`);
    continue;
  }
  const config = parsed.data;
  console.log('[PASS] Schema');

  try {
    const timeline = buildTimeline(config.scenes);
    if (config.video.expectedDurationInFrames && timeline.totalDurationInFrames !== config.video.expectedDurationInFrames) {
      throw new Error(`Expected ${config.video.expectedDurationInFrames} frames; got ${timeline.totalDurationInFrames}.`);
    }
    console.log(`[PASS] Timeline (${timeline.totalDurationInFrames} frames)`);
  } catch (error) {
    failed = true;
    console.error(`[FAIL] Timeline: ${(error as Error).message}`);
  }

  const assetPaths = [
    ...(config.audio.voiceover ? [config.audio.voiceover] : []),
    ...(config.audio.backgroundMusic ? [config.audio.backgroundMusic] : []),
    ...(config.audio.referenceMix ? [config.audio.referenceMix] : []),
    ...config.audio.soundEffects.map((effect) => effect.src),
  ];
  for (const asset of assetPaths) {
    const absolute = path.resolve(root, 'public', asset);
    if (!existsSync(absolute)) {
      failed = true;
      console.error(`[FAIL] Missing public asset: ${asset}`);
    } else console.log(`[PASS] Asset: ${asset}`);
  }

  if (config.captions.source) {
    const captionPath = path.resolve(root, config.captions.source);
    if (!existsSync(captionPath)) {
      failed = true;
      console.error(`[FAIL] Missing caption source: ${config.captions.source}`);
    } else {
      try {
        const cues = parseSrt(readFileSync(captionPath, 'utf8'));
        if (config.captions.cues.length !== cues.length) throw new Error('Generated caption cue count differs from SRT source. Run pnpm run registry.');
        console.log(`[PASS] Captions (${cues.length} cues)`);
      } catch (error) {
        failed = true;
        console.error(`[FAIL] Captions: ${(error as Error).message}`);
      }
    }
  } else if (config.captions.enabled && config.captions.cues.length === 0) {
    console.log('[INFO] Captions enabled but no caption cues are configured.');
  } else console.log('[PASS] Caption configuration');

  if (config.status !== 'approved') console.log(`[WARN] Content is ${config.status} and requires editorial approval before publication.`);
}

if (failed) {
  console.error('\nRESULT: INVALID');
  process.exit(1);
}
console.log('\nRESULT: VALID');
