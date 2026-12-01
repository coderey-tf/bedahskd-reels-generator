import React from 'react';
import {SceneFrame} from '../components/shared/SceneFrame';
import {InfoCard} from '../components/shared/InfoCard';
import {brandColors, fontWeights} from '../systems/brand/tokens';
import type {SceneRenderContext} from './scene-types';

export const ExampleScene: React.FC<SceneRenderContext> = ({config, sceneIndex, sceneCount}) => {
  const example = config.concept?.example;
  return (
    <SceneFrame
      title={example?.title ?? 'CONTOH PENERAPAN'}
      eyebrow="CONTOH"
      showMascot={config.brand.mascot}
      mascotReaction="observing"
      showProgress={config.brand.progressBar}
      progress={(sceneIndex + 1) / sceneCount}
      previousProgress={sceneIndex / sceneCount}
    >
      <InfoCard accent="#2DA9FF">
        <div style={{fontSize: 34, lineHeight: 1.38, fontWeight: fontWeights.body, color: brandColors.softWhite}}>
          {example?.body ?? 'Tambahkan contoh penerapan pada konfigurasi konten.'}
        </div>
      </InfoCard>
    </SceneFrame>
  );
};
