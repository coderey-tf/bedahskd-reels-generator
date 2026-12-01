import React from 'react';
import {useCurrentFrame} from 'remotion';
import {brandColors} from '../../systems/brand/tokens';
import {drawLineStyle} from '../../systems/motion/presets';

export const DrawnLine: React.FC<{delay?: number; duration?: number; color?: string; height?: number; width?: number | string}> = ({delay = 0, duration = 24, color = brandColors.turquoise, height = 5, width = '100%'}) => {
  const frame = useCurrentFrame();
  return <div style={{width, height, background: 'rgba(255,255,255,.12)', borderRadius: 999, overflow: 'hidden'}}><div style={{height: '100%', background: color, borderRadius: 999, ...drawLineStyle(frame, delay, duration)}} /></div>;
};
