import React from 'react';
import {Easing, interpolate, useCurrentFrame} from 'remotion';
import {brandColors, radii} from '../../systems/brand/tokens';

export interface ProgressBarProps {
  progress: number;
  previousProgress?: number;
  frameOverride?: number;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({progress, previousProgress, frameOverride}) => {
  const sequenceFrame = useCurrentFrame();
  const frame = frameOverride ?? sequenceFrame;
  const clampedTarget = Math.max(0, Math.min(1, progress));
  const clampedStart =
    previousProgress !== undefined
      ? Math.max(0, Math.min(clampedTarget, previousProgress))
      : Math.max(0, clampedTarget - 0.12);
  const animated = interpolate(frame, [0, 18], [clampedStart, clampedTarget], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const widthPct = animated * 100;

  return (
    <div
      style={{
        height: 11,
        width: '100%',
        borderRadius: radii.pill,
        background: 'rgba(255, 255, 255, 0.12)',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'relative',
          height: '100%',
          width: `${widthPct}%`,
          borderRadius: radii.pill,
          background: `linear-gradient(90deg, ${brandColors.blue}, ${brandColors.turquoise} 82%, ${brandColors.gold})`,
          boxShadow: '0 0 16px rgba(35, 205, 194, 0.45)',
        }}
      >
        <div
          style={{
            position: 'absolute',
            right: 0,
            top: 0,
            bottom: 0,
            width: 18,
            borderRadius: radii.pill,
            background: 'rgba(255, 255, 255, 0.65)',
            filter: 'blur(2px)',
          }}
        />
      </div>
    </div>
  );
};
