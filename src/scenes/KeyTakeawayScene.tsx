import React from 'react';
import {SceneFrame} from '../components/shared/SceneFrame';
import {brandColors, fontWeights} from '../systems/brand/tokens';
import type {SceneRenderContext} from './scene-types';

export const KeyTakeawayScene: React.FC<SceneRenderContext> = ({config, sceneIndex, sceneCount}) => (
  <SceneFrame
    title="INGAT POIN PENTING INI"
    eyebrow="RANGKUMAN"
    showMascot={config.brand.mascot}
    mascotReaction="encouraging"
    showProgress={config.brand.progressBar}
    progress={(sceneIndex + 1) / sceneCount}
    previousProgress={sceneIndex / sceneCount}
  >
    <div style={{display: 'flex', flexDirection: 'column', gap: 20}}>
      {(config.concept?.keyPoints ?? []).map((point, index) => (
        <div
          key={point}
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 18,
            padding: '20px 26px',
            background: 'rgba(255, 255, 255, 0.065)',
            borderRadius: 22,
            borderLeft: `6px solid ${index === 0 ? brandColors.gold : brandColors.turquoise}`,
          }}
        >
          <div style={{fontSize: 28, fontWeight: fontWeights.math, color: brandColors.turquoise}}>
            {index + 1}
          </div>
          <div style={{fontSize: 30, lineHeight: 1.34, fontWeight: fontWeights.body, color: brandColors.softWhite}}>
            {point}
          </div>
        </div>
      ))}
    </div>
  </SceneFrame>
);
