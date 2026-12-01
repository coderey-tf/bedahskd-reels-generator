import {existsSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {buildTimeline} from '../../src/engine/timeline/timeline.mjs';
import {VideoConfigSchema, type VideoConfig} from '../../src/schemas/video.schema';
import {parseSrt} from './srt.mjs';

export interface StudioFieldIssue {
  path: string;
  message: string;
}

export interface StudioValidationResult {
  valid: boolean;
  issues: StudioFieldIssue[];
  warnings: string[];
  timeline: ReturnType<typeof buildTimeline> | null;
  missingAssets: string[];
}

/** Validates config schema, 30 FPS timeline, public assets, and optional inline or file SRT cues. */
export function validateProjectPayload(params: {
  projectRoot: string;
  rawConfig: unknown;
  inlineSrtText?: string;
}): StudioValidationResult {
  const {projectRoot, rawConfig, inlineSrtText} = params;
  const issues: StudioFieldIssue[] = [];
  const warnings: string[] = [];
  const missingAssets: string[] = [];

  const parsed = VideoConfigSchema.safeParse(rawConfig);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      issues.push({
        path: issue.path.join('.') || '(root)',
        message: issue.message,
      });
    }
  }

  let timeline: ReturnType<typeof buildTimeline> | null = null;
  const cfg = (parsed.success ? parsed.data : rawConfig) as Partial<VideoConfig>;
  if (Array.isArray(cfg?.scenes) && cfg.scenes.length > 0) {
    try {
      timeline = buildTimeline(cfg.scenes);
    } catch (error) {
      issues.push({
        path: 'scenes',
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }

  if (typeof inlineSrtText === 'string' && inlineSrtText.trim().length > 0) {
    try {
      parseSrt(inlineSrtText);
    } catch (error) {
      issues.push({
        path: 'captions.cues',
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }

  if (parsed.success) {
    const config = parsed.data;
    const assetPaths = [
      {pathKey: 'audio.voiceover', val: config.audio.voiceover},
      {pathKey: 'audio.backgroundMusic', val: config.audio.backgroundMusic},
      {pathKey: 'audio.referenceMix', val: config.audio.referenceMix},
      ...config.audio.soundEffects.map((effect, index) => ({
        pathKey: `audio.soundEffects.${index}.src`,
        val: effect.src,
      })),
    ];

    for (const asset of assetPaths) {
      if (!asset.val) continue;
      const abs = path.resolve(projectRoot, 'public', asset.val);
      if (!existsSync(abs)) {
        missingAssets.push(asset.val);
        issues.push({path: asset.pathKey, message: `Aset audio tidak ditemukan di public/: ${asset.val}`});
      }
    }

    if (!(typeof inlineSrtText === 'string' && inlineSrtText.trim().length > 0) && config.captions.source) {
      const captionAbs = path.resolve(projectRoot, config.captions.source);
      if (!existsSync(captionAbs)) {
        if (config.captions.cues.length === 0) {
          warnings.push(`File SRT sumber (${config.captions.source}) belum ada; akan dibuat saat disimpan jika cue diisi.`);
        }
      } else {
        try {
          parseSrt(readFileSync(captionAbs, 'utf8'));
        } catch (error) {
          issues.push({
            path: 'captions.source',
            message: error instanceof Error ? error.message : String(error),
          });
        }
      }
    }

    if (config.captions.style === 'word-highlight' && config.captions.cues.some((cue) => !cue.words?.length)) {
      warnings.push(
        'Mode word-highlight dipilih tetapi sumber SRT tidak memiliki timestamp kata; preview/render menggunakan tampilan per kalimat tanpa fabrikasi timestamp kata.',
      );
    }

    if (config.status !== 'approved') {
      warnings.push(`Status editorial masih "${config.status}". Render tetap diizinkan untuk review, bukan persetujuan publikasi.`);
    }
  }

  return {
    valid: issues.length === 0,
    issues,
    warnings,
    timeline,
    missingAssets,
  };
}
