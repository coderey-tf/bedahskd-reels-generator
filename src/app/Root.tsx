import React from 'react';
import {Composition} from 'remotion';
import {resolveContent} from '../content/resolve-content';
import {buildTimeline} from '../engine/timeline/timeline.mjs';
import {ReelsComposition, type ReelsCompositionProps} from './ReelsComposition';

const DEFAULT_CONTENT_ID = 'tiu-deret-angka-001';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="BedahSKDReels"
    component={ReelsComposition as unknown as React.ComponentType<Record<string, unknown>>}
    durationInFrames={1803}
    fps={30}
    width={1080}
    height={1920}
    defaultProps={{contentId: DEFAULT_CONTENT_ID}}
    calculateMetadata={async ({props}) => {
      const typedProps = props as unknown as ReelsCompositionProps;
      const config = typedProps.config ?? resolveContent(typedProps.contentId ?? DEFAULT_CONTENT_ID);
      const timeline = buildTimeline(config.scenes);
      return {
        durationInFrames: timeline.totalDurationInFrames,
        fps: config.video.fps,
        width: config.video.width,
        height: config.video.height,
        props: {...props, config},
      };
    }}
  />
);
