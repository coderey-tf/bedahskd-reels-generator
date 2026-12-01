import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {brandColors} from '../brand/tokens';

export const Confetti: React.FC<{count?: number}> = ({count = 20}) => {
  const frame = useCurrentFrame();
  const palette = [brandColors.turquoise, brandColors.blue, brandColors.gold, '#FFFFFF'];
  return (
    <AbsoluteFill style={{pointerEvents: 'none', overflow: 'hidden', zIndex: 0}}>
      {Array.from({length: count}, (_, index) => {
        // Frame outer edges left (< 215px) and right (> 865px) so particles never cover the central answer card.
        const isLeftBand = index % 2 === 0;
        const x = isLeftBand ? 48 + ((index * 67) % 165) : 870 + ((index * 73) % 165);
        const startY = 180 + ((index * 211) % 720);
        const y = startY + frame * (2.2 + (index % 4) * 0.45);
        const size = 6 + (index % 3) * 2;
        return (
          <div
            key={index}
            style={{
              position: 'absolute',
              left: x,
              top: y,
              width: size,
              height: size * 1.6,
              borderRadius: 2,
              backgroundColor: palette[index % palette.length],
              opacity: 0.56,
              transform: `rotate(${frame * (index % 2 ? 4 : -3) + index * 19}deg)`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};
