import React from 'react';
import {Composition} from 'remotion';
import {BedahSKD} from './BedahSKD';

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="BedahSKD"
      component={BedahSKD}
      durationInFrames={1803}
      fps={30}
      width={1080}
      height={1920}
    />
  );
};
