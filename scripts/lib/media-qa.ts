import {execFile} from 'node:child_process';
import {existsSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {promisify} from 'node:util';
import type {VideoConfig} from '../../src/schemas/video.schema';
import type {FFprobeResult} from './ffprobe-types';
import {parseSrt} from './srt.mjs';

const execFileAsync = promisify(execFile);

export interface MediaQaCheck {
  name: string;
  pass: boolean;
  detail?: string;
}

export interface MediaQaReport {
  contentId: string;
  checkedAt: string;
  passed: boolean;
  checks: MediaQaCheck[];
  actualDuration: number;
  expectedDuration: number;
  videoBitrateKbps: number | null;
  audioPeakDb: number | null;
  subtitleCueCount: number;
  missingAssets: string[];
  format?: FFprobeResult['format'];
  streams: Array<{
    codecType?: string;
    codecName?: string;
    pixelFormat?: string;
    width?: number;
    height?: number;
    frameRate?: string;
    bitRate?: string;
    sampleRate?: string;
  }>;
}

/** Runs FFprobe, FFmpeg peak measurement, asset checks, and caption verification on a rendered MP4. */
export async function runMediaQa(params: {
  projectRoot: string;
  config: VideoConfig;
  videoPath: string;
  expectedFrames: number;
  hasThumbnail?: boolean;
}): Promise<MediaQaReport> {
  const {projectRoot, config, videoPath, expectedFrames, hasThumbnail} = params;
  const {stdout} = await execFileAsync('ffprobe', [
    '-v',
    'error',
    '-show_streams',
    '-show_format',
    '-of',
    'json',
    videoPath,
  ]);
  const probe = JSON.parse(stdout) as FFprobeResult;
  const video = probe.streams.find((stream) => stream.codec_type === 'video');
  const audio = probe.streams.find((stream) => stream.codec_type === 'audio');
  const actualDuration = Number(probe.format?.duration ?? 0);
  const expectedDuration = expectedFrames / config.video.fps;

  let audioPeakDb: number | null = null;
  if (audio) {
    const volumeResult = await execFileAsync('ffmpeg', [
      '-hide_banner',
      '-i',
      videoPath,
      '-af',
      'volumedetect',
      '-f',
      'null',
      '-',
    ]);
    const peakMatch = volumeResult.stderr.match(/max_volume:\s*(-?[0-9.]+|-inf) dB/);
    if (peakMatch) {
      audioPeakDb = peakMatch[1] === '-inf' ? Number.NEGATIVE_INFINITY : Number(peakMatch[1]);
    }
  }

  const configuredAssets = [
    ...(config.audio.voiceover ? [config.audio.voiceover] : []),
    ...(config.audio.backgroundMusic ? [config.audio.backgroundMusic] : []),
    ...(config.audio.referenceMix ? [config.audio.referenceMix] : []),
    ...config.audio.soundEffects.map((effect) => effect.src),
  ];
  const missingAssets = configuredAssets.filter(
    (asset) => !existsSync(path.resolve(projectRoot, 'public', asset)),
  );

  let subtitleValid = true;
  let subtitleCueCount = config.captions.cues.length;
  let subtitleDetail = `${subtitleCueCount} cue`;
  if (config.captions.source) {
    const captionAbs = path.resolve(projectRoot, config.captions.source);
    if (!existsSync(captionAbs)) {
      subtitleValid = false;
      subtitleDetail = `File SRT tidak ditemukan: ${config.captions.source}`;
    } else {
      try {
        const parsedCues = parseSrt(readFileSync(captionAbs, 'utf8'));
        subtitleCueCount = parsedCues.length;
        subtitleDetail = `${parsedCues.length} cue dari SRT`;
      } catch (error) {
        subtitleValid = false;
        subtitleDetail = error instanceof Error ? error.message : String(error);
      }
    }
  }

  const checks: MediaQaCheck[] = [
    {name: 'Video stream exists', pass: Boolean(video), detail: video?.codec_name ?? 'missing'},
    {name: 'H.264 codec', pass: video?.codec_name === 'h264', detail: video?.codec_name ?? 'missing'},
    {name: 'YUV420P pixel format', pass: video?.pix_fmt === 'yuv420p', detail: video?.pix_fmt ?? 'missing'},
    {
      name: 'Output dimensions',
      pass: video?.width === config.video.width && video?.height === config.video.height,
      detail: `${video?.width ?? '?'}x${video?.height ?? '?'}`,
    },
    {
      name: 'Frame rate',
      pass: video?.r_frame_rate === `${config.video.fps}/1`,
      detail: video?.r_frame_rate ?? 'missing',
    },
    {
      name: 'Duration within one frame',
      pass: expectedDuration > 0 && Math.abs(actualDuration - expectedDuration) <= 1 / config.video.fps + 0.02,
      detail: `${actualDuration.toFixed(3)}s vs ${expectedDuration.toFixed(3)}s`,
    },
    {
      name: 'Audio stream when audio configured',
      pass: Boolean(config.audio.voiceover || config.audio.backgroundMusic || config.audio.soundEffects.length)
        ? Boolean(audio)
        : true,
      detail: audio ? audio.codec_name : 'no audio configured',
    },
    {
      name: 'Audio sample rate 48 kHz',
      pass: !audio || audio?.sample_rate === '48000',
      detail: audio?.sample_rate ? `${audio.sample_rate} Hz` : 'n/a',
    },
    {
      name: 'Audio sample peak below clipping threshold',
      pass: !audio || (audioPeakDb !== null && audioPeakDb <= -0.1),
      detail: audioPeakDb !== null ? `${audioPeakDb} dBFS` : 'n/a',
    },
    {name: 'Subtitle & SRT validation', pass: subtitleValid, detail: subtitleDetail},
    {
      name: 'Configured assets present',
      pass: missingAssets.length === 0,
      detail: missingAssets.length === 0 ? `${configuredAssets.length} aset OK` : missingAssets.join(', '),
    },
    ...(hasThumbnail !== undefined ? [{name: 'Thumbnail exists', pass: hasThumbnail, detail: hasThumbnail ? 'OK' : 'missing'}] : []),
  ];

  const videoBitrateKbps = video?.bit_rate ? Math.round(Number(video.bit_rate) / 1000) : null;
  const passed = checks.every((check) => check.pass);

  return {
    contentId: config.id,
    checkedAt: new Date().toISOString(),
    passed,
    checks,
    actualDuration,
    expectedDuration,
    videoBitrateKbps,
    audioPeakDb,
    subtitleCueCount,
    missingAssets,
    format: probe.format,
    streams: probe.streams.map((stream) => ({
      codecType: stream.codec_type,
      codecName: stream.codec_name,
      pixelFormat: stream.pix_fmt,
      width: stream.width,
      height: stream.height,
      frameRate: stream.r_frame_rate,
      bitRate: stream.bit_rate,
      sampleRate: stream.sample_rate,
    })),
  };
}
