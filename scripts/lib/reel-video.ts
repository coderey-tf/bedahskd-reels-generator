import { execFile } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import {
  REEL_FPS,
  type buildReelTimeline,
  type ReelSlide,
} from '../../src/engine/timeline/reel';

const run = promisify(execFile);

export async function assembleReel({
  work,
  output,
  audio,
  scenes,
  segments,
}: {
  work: string;
  output: string;
  audio: string;
  scenes: Map<ReelSlide, string>;
  segments: ReturnType<typeof buildReelTimeline>;
}) {
  const last = segments.at(-1)!;
  const totalFrames = last.from + last.duration;
  const reveal = segments.find((segment) => segment.confetti)!;
  const frames = segments.map(
    ({ slide, duration }) =>
      `file ${scenes.get(slide)}\noption framerate ${REEL_FPS}\nduration ${(duration / REEL_FPS).toFixed(9)}`,
  );
  // The concat demuxer needs a final timestamp to hold the last slide through its duration.
  frames.push(`file ${scenes.get(last.slide)}\noption framerate ${REEL_FPS}`);
  const list = path.join(work, 'slides.ffconcat');
  await writeFile(list, `ffconcat version 1.0\n${frames.join('\n')}\n`, 'utf8');

  const overlay = `[0:v]fps=${REEL_FPS}[slides];[slides][1:v]overlay=eof_action=repeat:y='(n-${reveal.from}-1)*3':enable='gte(t,${reveal.from / REEL_FPS})*lt(t,${(reveal.from + reveal.duration) / REEL_FPS})'[video]`;
  await run('ffmpeg', [
    '-v',
    'error',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    list,
    '-framerate',
    String(REEL_FPS),
    '-i',
    path.join(work, 'confetti.png'),
    '-i',
    audio,
    '-filter_complex_threads',
    '1',
    '-filter_complex',
    overlay,
    '-map',
    '[video]',
    '-map',
    '2:a:0',
    '-frames:v',
    String(totalFrames),
    '-c:v',
    'libx264',
    '-threads',
    '1',
    '-preset',
    'veryfast',
    '-crf',
    '19',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'copy',
    '-movflags',
    '+faststart',
    output,
  ]);

  const { stdout } = await run('ffprobe', [
    '-v',
    'error',
    '-show_entries',
    'stream=codec_type,width,height,nb_frames,r_frame_rate,duration',
    '-of',
    'json',
    output,
  ]);
  const { streams } = JSON.parse(stdout) as {
    streams: {
      codec_type: string;
      width?: number;
      height?: number;
      nb_frames?: string;
      r_frame_rate?: string;
      duration?: string;
    }[];
  };
  const video = streams.find((stream) => stream.codec_type === 'video');
  const audioDuration = Number(
    streams.find((stream) => stream.codec_type === 'audio')?.duration,
  );
  if (
    video?.width !== 1080 ||
    video.height !== 1920 ||
    video.r_frame_rate !== `${REEL_FPS}/1` ||
    Number(video.nb_frames) !== totalFrames ||
    !Number.isFinite(audioDuration) ||
    Math.abs(audioDuration - totalFrames / REEL_FPS) > 1 / REEL_FPS
  ) {
    throw new Error(
      'MP4 tidak lolos pemeriksaan dimensi, FPS, jumlah frame, atau durasi audio.',
    );
  }
}
