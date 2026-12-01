import React from 'react';
import {useCurrentFrame} from 'remotion';
import {SceneFrame} from '../components/shared/SceneFrame';
import {brandColors, fontWeights, radii} from '../systems/brand/tokens';
import {staggerProgress} from '../systems/motion/presets';
import {propString} from '../utils/scene-props';
import type {SceneRenderContext} from './scene-types';

export const OptionsScene: React.FC<SceneRenderContext> = ({config, scene, sceneIndex, sceneCount}) => {
  const frame = useCurrentFrame();
  const options = config.question?.options ?? [];
  return (
    <SceneFrame
      title="PILIH JAWABANMU"
      eyebrow={config.category}
      showMascot={config.brand.mascot}
      mascotReaction="thinking"
      mascotCues={[
        {
          atFrame: Math.round(scene.durationInFrames * 0.38),
          durationFrames: 42,
          offsetX: -3,
          tiltDeg: -1.8,
          scaleBoost: 0.02,
          lensGlow: 0.42,
        },
      ]}
      showProgress={config.brand.progressBar}
      progress={(sceneIndex + 1) / sceneCount}
      previousProgress={sceneIndex / sceneCount}
    >
      <div style={{display: 'flex', flexDirection: 'column', gap: 16}}>
        <div style={{fontSize: 30, fontWeight: fontWeights.supporting, color: brandColors.muted, marginBottom: 6}}>
          {propString(scene, 'instruction', 'Pilih jawaban yang paling tepat.')}
        </div>
        {options.map((option, index) => {
          const progress = staggerProgress(frame, index, 8, 18);
          return (
            <div
              key={option.label}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 22,
                padding: '20px 26px',
                minHeight: 88,
                borderRadius: radii.md,
                border: '1px solid rgba(255, 255, 255, 0.14)',
                background: 'rgba(255, 255, 255, 0.068)',
                opacity: progress,
                transform: `translateX(${(1 - progress) * 36}px)`,
              }}
            >
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 999,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: brandColors.turquoise,
                  color: brandColors.navy,
                  fontSize: 28,
                  fontWeight: fontWeights.math,
                }}
              >
                {option.label}
              </div>
              <div style={{fontSize: typeof option.value === 'string' && String(option.value).length > 18 ? 29 : typeof option.value === 'string' && String(option.value).length > 11 ? 34 : 38, fontWeight: fontWeights.math, fontVariantNumeric: 'tabular-nums', lineHeight: 1.2}}>
                {String(option.value)}
              </div>
            </div>
          );
        })}
      </div>
    </SceneFrame>
  );
};
