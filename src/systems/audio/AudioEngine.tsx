import React from 'react';
import {Audio, Easing, interpolate, Sequence, staticFile} from 'remotion';
import type {VideoConfig} from '../../schemas/video.schema';

const TrackAudio = Audio as unknown as React.ComponentType<{
  src: string;
  volume?: number | ((frame: number) => number);
}>;

function computeMusicDuckingGain(
  frame: number,
  fps: number,
  cues: NonNullable<VideoConfig['captions']['cues']>,
  targetMultiplier: number,
  attackMs: number,
  releaseMs: number,
): number {
  if (cues.length === 0) return 1;
  const timeMs = (frame / Math.max(1, fps)) * 1000;
  let gain = 1;

  for (const cue of cues) {
    if (timeMs >= cue.startMs && timeMs <= cue.endMs) {
      return targetMultiplier;
    }
    if (timeMs >= cue.startMs - attackMs && timeMs < cue.startMs) {
      const cueGain = interpolate(timeMs, [cue.startMs - attackMs, cue.startMs], [1, targetMultiplier], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.inOut(Easing.quad),
      });
      gain = Math.min(gain, cueGain);
    } else if (timeMs > cue.endMs && timeMs <= cue.endMs + releaseMs) {
      const cueGain = interpolate(timeMs, [cue.endMs, cue.endMs + releaseMs], [targetMultiplier, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.inOut(Easing.quad),
      });
      gain = Math.min(gain, cueGain);
    }
  }

  return gain;
}

function edgeFadeEnvelope(frame: number, duration: number, fadeInFrames: number, fadeOutFrames: number): number {
  const fadeIn =
    fadeInFrames > 0
      ? interpolate(frame, [0, fadeInFrames], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.out(Easing.quad),
        })
      : 1;
  const fadeOut =
    fadeOutFrames > 0
      ? interpolate(frame, [Math.max(0, duration - fadeOutFrames), duration], [1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.in(Easing.quad),
        })
      : 1;
  return Math.min(fadeIn, fadeOut);
}

export const AudioEngine: React.FC<{config: VideoConfig}> = ({config}) => {
  const audio = config.audio;
  const fps = config.video.fps;
  const duration = config.video.expectedDurationInFrames ?? 1800;
  const cues = config.captions.cues ?? [];
  const attackMs = audio.duckingAttackMs ?? 140;
  const releaseMs = audio.duckingReleaseMs ?? 240;

  const voiceoverVolume = (currentFrame: number) =>
    audio.voiceoverVolume * edgeFadeEnvelope(currentFrame, duration, audio.fadeInFrames, audio.fadeOutFrames);

  const musicVolume = (currentFrame: number) => {
    const duckingMultiplier = audio.ducking
      ? computeMusicDuckingGain(currentFrame, fps, cues, audio.duckingMultiplier, attackMs, releaseMs)
      : 1;
    return (
      audio.musicVolume *
      duckingMultiplier *
      edgeFadeEnvelope(currentFrame, duration, audio.fadeInFrames, audio.fadeOutFrames)
    );
  };

  return <>
    {audio.voiceover ? <TrackAudio src={staticFile(audio.voiceover)} volume={voiceoverVolume} /> : null}
    {audio.backgroundMusic ? <TrackAudio src={staticFile(audio.backgroundMusic)} volume={musicVolume} /> : null}
    {audio.soundEffects.map((effect) => <Sequence key={effect.id} from={effect.atFrame} durationInFrames={Math.max(1, duration - effect.atFrame)}><TrackAudio src={staticFile(effect.src)} volume={effect.volume} /></Sequence>)}
  </>;
};
