import React from 'react';
import {useCurrentFrame} from 'remotion';
import {highlightSweepStyle} from '../../systems/motion/presets';

export const HighlightSweep: React.FC<React.PropsWithChildren<{delay?: number; duration?: number; color?: string}>> = ({children, delay = 0, duration = 20, color = 'rgba(35,205,194,.24)'}) => {
  const frame = useCurrentFrame();
  return <span style={{position: 'relative', display: 'inline-block'}}><span style={{position: 'absolute', inset: 0, background: color, ...highlightSweepStyle(frame, delay, duration)}} /> <span style={{position: 'relative'}}>{children}</span></span>;
};
