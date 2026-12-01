import React from 'react';
import type {SceneConfig} from '../schemas/video.schema';
import {ComparisonVisualizer} from './Comparison';
import {TableVisualizer} from './Table';
import {Diagram} from './Diagram';
import {StepByStepVisualizer} from './StepByStep';

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

export const VisualizerRenderer: React.FC<{scene: SceneConfig}> = ({scene}) => {
  const visualizer = scene.props.visualizer;
  const raw = scene.props.visualizerData;
  const data = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw as Record<string, unknown> : {};

  if (visualizer === 'comparison' && typeof data.leftTitle === 'string' && typeof data.rightTitle === 'string' && isStringArray(data.leftItems) && isStringArray(data.rightItems)) {
    return <ComparisonVisualizer leftTitle={data.leftTitle} leftItems={data.leftItems} rightTitle={data.rightTitle} rightItems={data.rightItems} />;
  }
  if (visualizer === 'table' && isStringArray(data.headers) && Array.isArray(data.rows) && data.rows.every(isStringArray)) {
    return <TableVisualizer headers={data.headers} rows={data.rows} />;
  }
  if (visualizer === 'diagram' && isStringArray(data.nodes)) {
    return <Diagram nodes={data.nodes} caption={typeof data.caption === 'string' ? data.caption : undefined} />;
  }
  if (visualizer === 'step-by-step' && isStringArray(data.steps)) {
    return <StepByStepVisualizer steps={data.steps} />;
  }
  return null;
};
