import React from 'react';
import {Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {brandColors, radii} from '../../systems/brand/tokens';
import {popScale} from '../../systems/motion/presets';

export interface FocusCueProps {
  /** Center X in pixels inside the positioned parent container. */
  x: number;
  /** Center Y in pixels inside the positioned parent container. */
  y: number;
  /** Width of the outer cue bounds in px (kept larger than target text to never obscure numbers). */
  width: number;
  /** Height of the outer cue bounds in px. */
  height: number;
  /** 'lens' evokes an optical magnifying ring; 'ring' creates a clean card spotlight outline. */
  shape?: 'lens' | 'ring';
  /** Brand emphasis palette: cyan for analysis/observation, gold for resolution/key discoveries. */
  tone?: 'cyan' | 'gold';
  /** Visibility gate inside current scene/visualizer timeline. */
  visible?: boolean;
  /** Frame when the current target activated (triggers snap-in spring and subtle sweep). */
  triggerFrame?: number;
  /** Optional border radius for ring mode. */
  borderRadius?: number;
  /** Show subtle optical loupe handle tick outside lens rim (never over digits). */
  showHandleTick?: boolean;
  /** Optional sweep glint effect along ring interior edge. */
  sweep?: boolean;
  opacityMultiplier?: number;
  zIndex?: number;
}

export const FocusCue: React.FC<FocusCueProps> = ({
  x,
  y,
  width,
  height,
  shape = 'lens',
  tone = 'cyan',
  visible = true,
  triggerFrame = 0,
  borderRadius,
  showHandleTick = true,
  sweep = true,
  opacityMultiplier = 1,
  zIndex = 4,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (!visible) return null;

  const snap = popScale(frame, fps, triggerFrame);
  const fade = interpolate(frame - triggerFrame, [0, 8], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const sweepPos = interpolate(frame - triggerFrame, [2, 22], [-45, 135], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const primaryColor = tone === 'gold' ? brandColors.gold : brandColors.turquoise;
  const glowRgba = tone === 'gold' ? 'rgba(255, 208, 92, 0.34)' : 'rgba(35, 205, 194, 0.32)';
  const scale = 0.88 + snap * 0.12;
  const radiusValue = shape === 'lens' ? 9999 : (borderRadius ?? radii.md);

  return (
    <div
      style={{
        position: 'absolute',
        left: x - width / 2,
        top: y - height / 2,
        width,
        height,
        borderRadius: radiusValue,
        pointerEvents: 'none',
        opacity: fade * opacityMultiplier,
        transform: `scale(${scale})`,
        zIndex,
      }}
    >
      {/* Subtle exterior halo without clouding interior text legibility */}
      <div
        style={{
          position: 'absolute',
          inset: -6,
          borderRadius: radiusValue,
          boxShadow: `0 0 22px ${glowRgba}`,
          border: `1.5px solid ${tone === 'gold' ? 'rgba(255, 208, 92, 0.35)' : 'rgba(35, 205, 194, 0.32)'}`,
        }}
      />

      {/* Crisp focal outline */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          borderRadius: radiusValue,
          border: `2.5px solid ${primaryColor}`,
          background:
            shape === 'lens'
              ? `radial-gradient(circle, transparent 58%, ${tone === 'gold' ? 'rgba(255, 208, 92, 0.14)' : 'rgba(35, 205, 194, 0.14)'} 100%)`
              : 'transparent',
          overflow: 'hidden',
        }}
      >
        {/* Top-right lens glint arc for magnifying-glass mode */}
        {shape === 'lens' ? (
          <div
            style={{
              position: 'absolute',
              inset: 4,
              borderRadius: '50%',
              border: '2px solid transparent',
              borderTopColor: 'rgba(255, 255, 255, 0.55)',
              borderRightColor: 'rgba(255, 255, 255, 0.22)',
              transform: 'rotate(-16deg)',
            }}
          />
        ) : null}

        {/* Controlled highlight sweep (very soft alpha so numerals stay crystal-clear) */}
        {sweep && sweepPos > -40 && sweepPos < 130 ? (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: `linear-gradient(115deg, transparent ${sweepPos - 18}%, rgba(255, 255, 255, 0.14) ${sweepPos}%, transparent ${sweepPos + 18}%)`,
            }}
          />
        ) : null}
      </div>

      {/* Magnifying handle accent angled cleanly outward */}
      {shape === 'lens' && showHandleTick ? (
        <div
          style={{
            position: 'absolute',
            right: -10,
            bottom: -9,
            width: 18,
            height: 5,
            borderRadius: 999,
            background: primaryColor,
            transform: 'rotate(42deg)',
            boxShadow: `0 2px 8px ${glowRgba}`,
            opacity: 0.9,
          }}
        />
      ) : null}
    </div>
  );
};

export interface FocusTetherProps {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  width: number;
  height: number;
  tone?: 'cyan' | 'gold';
  opacity?: number;
}

export const FocusTether: React.FC<FocusTetherProps> = ({
  fromX,
  fromY,
  toX,
  toY,
  width,
  height,
  tone = 'cyan',
  opacity = 0.34,
}) => {
  if (opacity <= 0.01) return null;
  const strokeColor = tone === 'gold' ? brandColors.gold : brandColors.turquoise;
  const ctrlX = (fromX + toX) / 2;
  const ctrlY = Math.min(fromY, toY) - 26;

  return (
    <svg
      width={width}
      height={height}
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        overflow: 'visible',
        opacity,
        zIndex: 1,
      }}
    >
      <path
        d={`M ${fromX} ${fromY} Q ${ctrlX} ${ctrlY} ${toX} ${toY}`}
        fill="none"
        stroke={strokeColor}
        strokeWidth={2}
        strokeDasharray="6 7"
        strokeLinecap="round"
      />
      <circle cx={toX} cy={toY} r={4} fill={strokeColor} />
    </svg>
  );
};
