import React from 'react';
import type {VideoConfig, SceneConfig} from '../../schemas/video.schema';
import {sceneRegistry} from './SceneRegistry';

export const SceneRenderer: React.FC<{
  config: VideoConfig;
  scene: SceneConfig;
  sceneIndex: number;
  sceneCount: number;
}> = ({config, scene, sceneIndex, sceneCount}) => {
  const Component = sceneRegistry[scene.type];
  if (!Component) throw new Error(`No scene component registered for type "${scene.type}".`);
  return <Component config={config} scene={scene} sceneIndex={sceneIndex} sceneCount={sceneCount} />;
};
