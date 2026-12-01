import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import type {VideoConfig} from '../../schemas/video.schema';
import {brandColors, fontWeights, radii, typography} from '../brand/tokens';

export const CaptionLayer: React.FC<{config: VideoConfig}> = ({config}) => {
  const frame = useCurrentFrame();
  const captionConfig = config.captions;
  if (!captionConfig.enabled || captionConfig.cues.length === 0) return null;
  const timeMs = (frame / config.video.fps) * 1000;
  const active = captionConfig.cues.find((cue) => timeMs >= cue.startMs && timeMs < cue.endMs);
  if (!active) return null;

  // Short crisp opacity transition within a single active cue (never crossfading two cues).
  const cueDuration = Math.max(1, active.endMs - active.startMs);
  const fadeIn = interpolate(timeMs - active.startMs, [0, Math.min(120, cueDuration * 0.25)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const fadeOut = interpolate(active.endMs - timeMs, [0, Math.min(100, cueDuration * 0.2)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const cueOpacity = Math.min(fadeIn, fadeOut);

  const position =
    captionConfig.position === 'upper'
      ? {top: 250}
      : captionConfig.position === 'middle'
        ? {top: '45%', transform: 'translateY(-50%)'}
        : {bottom: 294};
  const activeWord =
    captionConfig.style === 'word-highlight'
      ? active.words?.find((word) => timeMs >= word.startMs && timeMs < word.endMs)
      : undefined;
  const captionContent =
    active.words?.length && captionConfig.style === 'word-highlight'
      ? active.words.map((word, index) => {
          const highlighted = word === activeWord;
          return (
            <React.Fragment key={`${word.startMs}-${index}`}>
              <span
                style={{
                  color: highlighted ? brandColors.gold : brandColors.softWhite,
                  textDecoration: highlighted ? 'underline' : 'none',
                }}
              >
                {word.text}
              </span>
              {index < active.words!.length - 1 ? ' ' : ''}
            </React.Fragment>
          );
        })
      : active.text;
  return (
    <AbsoluteFill style={{pointerEvents: 'none', zIndex: 100}}>
      <div
        style={{
          position: 'absolute',
          left: 96,
          right: 96,
          display: 'flex',
          justifyContent: 'center',
          opacity: cueOpacity,
          ...position,
        }}
      >
        <div
          style={{
            position: 'relative',
            overflow: 'hidden',
            width: 'fit-content',
            maxWidth: 830,
            padding: '12px 24px',
            borderRadius: radii.md,
            background: 'linear-gradient(180deg, rgba(7, 21, 47, 0.80), rgba(3, 13, 32, 0.85))',
            border: '1px solid rgba(35, 205, 194, 0.24)',
            boxShadow: '0 10px 26px rgba(0, 0, 0, 0.34)',
            color: brandColors.softWhite,
            textAlign: 'center',
            fontFamily: typography.family,
            fontSize: 30,
            fontWeight: fontWeights.caption,
            lineHeight: 1.32,
            letterSpacing: 0.1,
            textShadow: '0 1px 6px rgba(0, 0, 0, 0.45)',
          }}
        >
          {captionContent}
        </div>
      </div>
    </AbsoluteFill>
  );
};
