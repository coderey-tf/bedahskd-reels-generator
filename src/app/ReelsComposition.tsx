import React from 'react';
import {AbsoluteFill} from 'remotion';
import type {VideoConfig} from '../schemas/video.schema';
import {QuestionBreakdown} from '../templates/QuestionBreakdown';
import {ConceptExplainer} from '../templates/ConceptExplainer';
import {AudioEngine} from '../systems/audio/AudioEngine';
import {CaptionLayer} from '../systems/captions/CaptionLayer';
import {TryoutReel, type TryoutReelProps} from '../templates/TryoutReel';

export interface ReelsCompositionProps {
  contentId: string;
  config?: VideoConfig;
  tryout?: TryoutReelProps;
}

export const ReelsComposition: React.FC<ReelsCompositionProps> = ({config, tryout}) => {
  if (tryout) return <TryoutReel {...tryout} />;
  if (!config) {
    return <AbsoluteFill style={{backgroundColor: '#07152F', color: 'white', justifyContent: 'center', alignItems: 'center', fontFamily: 'Arial', fontSize: 42}}>Loading BedahSKD content…</AbsoluteFill>;
  }
  return <AbsoluteFill style={{backgroundColor: '#030D20'}}>
    {config.template === 'question-breakdown' ? <QuestionBreakdown config={config} /> : <ConceptExplainer config={config} />}
    <AudioEngine config={config} />
    <CaptionLayer config={config} />
  </AbsoluteFill>;
};
