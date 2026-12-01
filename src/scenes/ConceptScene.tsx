import React from 'react';
import {SceneFrame} from '../components/shared/SceneFrame';
import {InfoCard} from '../components/shared/InfoCard';
import {brandColors, fontWeights} from '../systems/brand/tokens';
import {propBoolean} from '../utils/scene-props';
import {VisualizerRenderer} from '../visualizers/VisualizerRenderer';
import type {SceneRenderContext} from './scene-types';

export const ConceptScene: React.FC<SceneRenderContext> = ({config, scene, sceneIndex, sceneCount}) => {
  const concept = config.concept;
  if (!concept) return null;
  return (
    <SceneFrame
      title={concept.title}
      eyebrow={config.category}
      showMascot={config.brand.mascot}
      mascotReaction="explaining"
      showProgress={config.brand.progressBar}
      progress={(sceneIndex + 1) / sceneCount}
      previousProgress={sceneIndex / sceneCount}
    >
      <InfoCard>
        <div style={{fontSize: 34, lineHeight: 1.38, fontWeight: fontWeights.body, color: brandColors.softWhite}}>
          {concept.definition}
        </div>
      </InfoCard>
      <div style={{marginTop: 26}}>
        <VisualizerRenderer scene={scene} />
      </div>
      {propBoolean(scene, 'showKeyPoints', true) ? (
        <div style={{display: 'flex', flexDirection: 'column', gap: 16, marginTop: 22}}>
          {concept.keyPoints.map((point, index) => (
            <div key={point} style={{display: 'flex', gap: 16, alignItems: 'flex-start'}}>
              <div style={{color: brandColors.turquoise, fontSize: 30, fontWeight: fontWeights.math}}>
                {index + 1}.
              </div>
              <div style={{fontSize: 29, lineHeight: 1.35, fontWeight: fontWeights.body, color: brandColors.softWhite}}>
                {point}
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </SceneFrame>
  );
};
