import React from 'react';
import {Composition} from 'remotion';
import {resolveContent} from '../content/resolve-content';
import {buildTimeline} from '../engine/timeline/timeline.mjs';
import {ReelsComposition, type ReelsCompositionProps} from './ReelsComposition';
import {REEL_FPS} from '../engine/timeline/reel';

const DEFAULT_CONTENT_ID = 'tiu-deret-angka-001';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="BedahSKDReel"
    component={ReelsComposition as unknown as React.ComponentType<Record<string, unknown>>}
    durationInFrames={1803}
    fps={30}
    width={1080}
    height={1920}
    defaultProps={{contentId: DEFAULT_CONTENT_ID}}
    calculateMetadata={async ({props}) => {
      const typedProps = props as unknown as ReelsCompositionProps;
      if (typedProps.tryout) {
        const last = typedProps.tryout.segments.at(-1)!;
        return {durationInFrames: last.from + last.duration, fps: REEL_FPS, width: 1080, height: 1920};
      }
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
