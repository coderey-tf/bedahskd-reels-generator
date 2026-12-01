import React from 'react';
import {AbsoluteFill} from 'remotion';
import {brandColors} from '../../systems/brand/tokens';

export const BrandBackground: React.FC = () => (
  <AbsoluteFill
    style={{
      overflow: 'hidden',
      background: [
        'radial-gradient(circle at 82% 20%, rgba(35, 205, 194, 0.2), transparent 36%)',
        'radial-gradient(circle at 14% 84%, rgba(45, 169, 255, 0.16), transparent 38%)',
        'radial-gradient(circle at 78% 62%, rgba(45, 169, 255, 0.11), transparent 34%)',
        `linear-gradient(148deg, ${brandColors.navy} 0%, #051126 52%, ${brandColors.deepNavy} 100%)`,
      ].join(', '),
    }}
  >
    <div
      style={{
        position: 'absolute',
        inset: 0,
        opacity: 0.11,
        backgroundImage:
          'linear-gradient(rgba(255,255,255,.16) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.16) 1px, transparent 1px)',
        backgroundSize: '72px 72px',
        maskImage: 'linear-gradient(to bottom, black, transparent 86%)',
      }}
    />
    <div
      style={{
        position: 'absolute',
        inset: 0,
        opacity: 0.22,
        backgroundImage: 'radial-gradient(rgba(35, 205, 194, 0.45) 1.5px, transparent 1.5px)',
        backgroundSize: '72px 72px',
        backgroundPosition: '36px 36px',
        maskImage: 'radial-gradient(circle at 55% 45%, black 25%, transparent 82%)',
      }}
    />
    <div
      style={{
        position: 'absolute',
        width: 580,
        height: 580,
        borderRadius: '50%',
        border: '2px solid rgba(35, 205, 194, 0.14)',
        right: -250,
        top: 390,
      }}
    />
    <div
      style={{
        position: 'absolute',
        width: 360,
        height: 360,
        borderRadius: '50%',
        border: '2px solid rgba(45, 169, 255, 0.13)',
        left: -200,
        bottom: 270,
      }}
    />
    <div
      style={{
        position: 'absolute',
        width: 240,
        height: 240,
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(255, 208, 92, 0.08), transparent 70%)',
        left: 70,
        top: 290,
      }}
    />
  </AbsoluteFill>
);
