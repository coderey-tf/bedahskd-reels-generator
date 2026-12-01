import React from 'react';
import {useCurrentFrame} from 'remotion';
import {brandColors, fontWeights, radii} from '../systems/brand/tokens';
import {staggerProgress} from '../systems/motion/presets';

export const StepByStepVisualizer: React.FC<{steps: string[]; compact?: boolean}> = ({steps, compact = false}) => {
  const frame = useCurrentFrame();
  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: compact ? 14 : 18, width: '100%'}}>
      {steps.map((step, index) => {
        const progress = staggerProgress(frame, index, 14, 18);
        const isFinal = index === steps.length - 1;
        return (
          <div
            key={`${index}-${step}`}
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 18,
              padding: compact ? '16px 22px' : '22px 26px',
              borderRadius: radii.md,
              background: isFinal ? 'rgba(255, 208, 92, 0.12)' : 'rgba(255, 255, 255, 0.065)',
              border: `1px solid ${isFinal ? 'rgba(255, 208, 92, 0.45)' : 'rgba(255, 255, 255, 0.12)'}`,
              opacity: progress,
              transform: `translateX(${(1 - progress) * 28}px)`,
            }}
          >
            <div
              style={{
                flexShrink: 0,
                width: 44,
                height: 44,
                borderRadius: 999,
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                background: isFinal ? brandColors.gold : brandColors.turquoise,
                color: brandColors.navy,
                fontSize: 24,
                fontWeight: fontWeights.math,
              }}
            >
              {index + 1}
            </div>
            <div
              style={{
                fontSize: compact ? 28 : 32,
                lineHeight: 1.3,
                fontWeight: isFinal ? fontWeights.highlight : fontWeights.body,
                color: isFinal ? brandColors.white : brandColors.softWhite,
                paddingTop: 4,
              }}
            >
              {step}
            </div>
          </div>
        );
      })}
    </div>
  );
};
