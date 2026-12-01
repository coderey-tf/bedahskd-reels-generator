import type React from 'react';
import type {VideoConfig, SceneConfig} from '../schemas/video.schema';

export interface SceneRenderContext {
  config: VideoConfig;
  scene: SceneConfig;
  sceneIndex: number;
  sceneCount: number;
}

export type SceneComponent = React.FC<SceneRenderContext>;
