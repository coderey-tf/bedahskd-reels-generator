import React from 'react';
import {useCurrentFrame} from 'remotion';
import {brandColors, fontWeights, radii} from '../systems/brand/tokens';
import {countValue, fadeUpStyle} from '../systems/motion/presets';

export const ArithmeticVisualizer: React.FC<{expression: string; result?: number}> = ({expression, result}) => {
  const frame = useCurrentFrame();
  const style = fadeUpStyle(frame, 4, 20);
  return (
    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24, ...style}}>
      <div
        style={{
          fontSize: 72,
          fontWeight: fontWeights.math,
          fontVariantNumeric: 'tabular-nums',
          textAlign: 'center',
          padding: '32px 48px',
          background: 'rgba(13, 34, 70, 0.8)',
          border: `2px solid ${brandColors.turquoise}`,
          borderRadius: radii.lg,
          boxShadow: '0 16px 42px rgba(0, 0, 0, 0.28)',
        }}
      >
        {expression}
      </div>
      {result !== undefined ? (
        <div
          style={{
            padding: '12px 32px',
            borderRadius: radii.pill,
            background: 'rgba(255, 208, 92, 0.14)',
            border: `2px solid ${brandColors.gold}`,
            fontSize: 52,
            fontWeight: fontWeights.math,
            fontVariantNumeric: 'tabular-nums',
            color: brandColors.gold,
          }}
        >
          = {countValue(frame, 0, result, 30, 8)}
        </div>
      ) : null}
    </div>
  );
};
