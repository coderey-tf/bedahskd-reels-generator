import React, {useId} from 'react';
import {Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {
  evaluateMascotActing,
  mascotEntranceStyle,
  type MascotActingCue,
  type MascotBehavior,
  type MascotReaction,
} from '../../systems/motion/presets';

const MascotImg = Img as unknown as React.ComponentType<React.ImgHTMLAttributes<HTMLImageElement>>;

export interface BrandMascotProps {
  size?: number;
  style?: React.CSSProperties;
  behavior?: MascotBehavior;
  reaction?: MascotReaction;
  cues?: MascotActingCue[];
  reactionStartFrame?: number;
  lensGlow?: number;
  lensAccent?: 'cyan' | 'gold';
  lensScanWindow?: [number, number];
  lensPulseFrames?: number[];
  stageOffsetX?: number;
  stageOffsetY?: number;
  stageRotateDeg?: number;
  stageScale?: number;
  glow?: boolean;
  glowColor?: string;
  entrance?: boolean;
  delay?: number;
  showShadow?: boolean;
}

export const BrandMascot: React.FC<BrandMascotProps> = ({
  size = 220,
  style,
  behavior,
  reaction = 'idle',
  cues,
  reactionStartFrame = 0,
  lensGlow = 0,
  lensAccent = 'cyan',
  lensScanWindow,
  lensPulseFrames,
  stageOffsetX = 0,
  stageOffsetY = 0,
  stageRotateDeg = 0,
  stageScale = 1,
  glow = true,
  glowColor = 'rgba(35, 205, 194, 0.28)',
  entrance = true,
  delay = 0,
  showShadow = true,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const activeReaction = behavior ?? reaction;
  const enter = entrance ? mascotEntranceStyle(frame, fps, delay) : {opacity: 1, scale: 1, translateY: 0};
  const acting = evaluateMascotActing({
    frame,
    fps,
    reaction: activeReaction,
    cues,
    reactionStartFrame,
  });

  const totalTranslateX = stageOffsetX + acting.translateX;
  const totalTranslateY = enter.translateY + stageOffsetY + acting.translateY;
  const totalScale = enter.scale * stageScale * acting.scale;
  const totalRotateDeg = stageRotateDeg + acting.rotateDeg;
  const clampedLensGlow = Math.max(0, Math.min(1, Math.max(lensGlow, acting.lensGlow)));
  const combinedTransform = [
    totalTranslateX !== 0 || totalTranslateY !== 0
      ? `translate(${totalTranslateX.toFixed(2)}px, ${totalTranslateY.toFixed(2)}px)`
      : '',
    totalScale !== 1 ? `scale(${totalScale.toFixed(4)})` : '',
    totalRotateDeg !== 0 ? `rotate(${totalRotateDeg.toFixed(2)}deg)` : '',
  ]
    .filter(Boolean)
    .join(' ');

  // Deterministic lens glass sweep inside the actual flattened WebP lens pane (`cx=70.4%, cy=20.2%`).
  const scanStart = lensScanWindow ? Math.min(lensScanWindow[0], lensScanWindow[1]) : 0;
  const scanEnd = lensScanWindow ? Math.max(lensScanWindow[0], lensScanWindow[1]) : 0;
  const scanSpan = scanEnd - scanStart;
  const scanActive = lensScanWindow !== undefined && scanSpan > 0 && frame >= scanStart && frame <= scanEnd;
  const scanProgress =
    lensScanWindow && scanSpan > 0
      ? interpolate(frame, [scanStart, scanEnd], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.inOut(Easing.cubic),
        })
      : 0;
  const scanFade = Math.min(5, scanSpan / 2);
  const scanOpacity =
    lensScanWindow && scanSpan > 0
      ? scanFade * 2 >= scanSpan
        ? interpolate(frame, [scanStart, (scanStart + scanEnd) / 2, scanEnd], [0, 1, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })
        : interpolate(
            frame,
            [scanStart, scanStart + scanFade, scanEnd - scanFade, scanEnd],
            [0, 1, 1, 0],
            {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
          )
      : 0;

  let pulseStrength = 0;
  let pulseScale = 1;
  if (lensPulseFrames && lensPulseFrames.length > 0) {
    for (const pFrame of lensPulseFrames) {
      const dt = frame - pFrame;
      if (dt >= 0 && dt <= 24) {
        const s = interpolate(dt, [0, 6, 24], [0, 1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.out(Easing.cubic),
        });
        if (s > pulseStrength) {
          pulseStrength = s;
          pulseScale = interpolate(dt, [0, 24], [0.95, 1.13], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.cubic),
          });
        }
      }
    }
  }

  const isGold = lensAccent === 'gold';
  const accentRgb = isGold ? '255, 208, 92' : '35, 205, 194';
  const secondaryRgb = isGold ? '35, 205, 194' : '45, 169, 255';
  const lensVisible = clampedLensGlow > 0.01 || scanOpacity > 0.01 || pulseStrength > 0.01;
  const sweepOffset = -18 + scanProgress * 36;
  const spotX = 70.4 + Math.sin(scanProgress * Math.PI) * -3.5 + (scanProgress - 0.5) * 8;
  const spotY = 20.2 + Math.cos(scanProgress * Math.PI) * 3.5;

  const clipId = `mascot-lens-clip-${uid}`;
  const gradId = `mascot-lens-grad-${uid}`;
  const sheenId = `mascot-lens-sheen-${uid}`;

  return (
    <div
      style={{
        position: 'relative',
        width: size,
        height: size,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        opacity: enter.opacity,
        ...style,
      }}
    >
      {glow ? (
        <div
          style={{
            position: 'absolute',
            inset: '-16%',
            borderRadius: '50%',
            background: `radial-gradient(circle, ${glowColor} 0%, rgba(45, 169, 255, 0.14) 45%, transparent 72%)`,
            transform: acting.auraBoost > 0 ? `scale(${(1 + acting.auraBoost * 0.12).toFixed(3)})` : undefined,
            opacity: Math.min(1, 0.88 + acting.auraBoost * 0.25),
            pointerEvents: 'none',
          }}
        />
      ) : null}
      {showShadow ? (
        <div
          style={{
            position: 'absolute',
            bottom: -Math.round(size * 0.03),
            width: '66%',
            height: Math.max(18, Math.round(size * 0.09)),
            borderRadius: '50%',
            background: 'radial-gradient(ellipse, rgba(0, 0, 0, 0.52) 0%, transparent 72%)',
            pointerEvents: 'none',
          }}
        />
      ) : null}
      <div
        style={{
          position: 'relative',
          width: size,
          height: size,
          transform: combinedTransform || undefined,
        }}
      >
        <MascotImg
          src={staticFile('brand/mascot/maskot-bedah.webp')}
          style={{
            position: 'relative',
            width: size,
            height: size,
            objectFit: 'contain',
            filter: 'drop-shadow(0 20px 32px rgba(0, 0, 0, 0.45))',
          }}
        />
        {lensVisible ? (
          <svg
            viewBox="0 0 100 100"
            width={size}
            height={size}
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              overflow: 'visible',
            }}
          >
            <defs>
              <clipPath id={clipId}>
                <ellipse cx={70.4} cy={20.2} rx={10.1} ry={12.6} transform="rotate(3 70.4 20.2)" />
              </clipPath>
              <radialGradient id={gradId} cx="50%" cy="50%" r="60%">
                <stop offset="0%" stopColor={`rgba(255, 255, 255, ${(clampedLensGlow * 0.24).toFixed(3)})`} />
                <stop offset="48%" stopColor={`rgba(${accentRgb}, ${(clampedLensGlow * 0.28).toFixed(3)})`} />
                <stop offset="85%" stopColor={`rgba(${secondaryRgb}, ${(clampedLensGlow * 0.14).toFixed(3)})`} />
                <stop offset="100%" stopColor="rgba(0,0,0,0)" />
              </radialGradient>
              <linearGradient id={sheenId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="rgba(255,255,255,0)" />
                <stop offset="45%" stopColor="rgba(255,255,255,0.44)" />
                <stop offset="55%" stopColor={`rgba(${accentRgb}, 0.36)`} />
                <stop offset="100%" stopColor="rgba(255,255,255,0)" />
              </linearGradient>
            </defs>

            <g clipPath={`url(#${clipId})`}>
              {/* Soft optical glass tint */}
              <ellipse cx={70.4} cy={20.2} rx={10.5} ry={13.0} fill={`url(#${gradId})`} />

              {/* Controlled scanning specular highlight inside the lens */}
              {scanActive || scanOpacity > 0.01 ? (
                <>
                  <circle
                    cx={spotX}
                    cy={spotY}
                    r={4.2}
                    fill={`rgba(${accentRgb}, ${(0.28 * scanOpacity).toFixed(3)})`}
                  />
                  <rect
                    x={58 + sweepOffset}
                    y={6}
                    width={6.5}
                    height={32}
                    transform="rotate(26 70.4 20.2)"
                    fill={`url(#${sheenId})`}
                    opacity={scanOpacity * 0.78}
                  />
                </>
              ) : null}

              {/* Subtle curved inner-rim specular arc */}
              <path
                d="M 63.5 11.2 A 9.6 11.8 0 0 1 77.6 14.0"
                fill="none"
                stroke={`rgba(255, 255, 255, ${(0.22 + clampedLensGlow * 0.34).toFixed(3)})`}
                strokeWidth={0.8}
                strokeLinecap="round"
              />
            </g>

            {/* Restrained focus ring pulse hugging the glass bezel on key discoveries */}
            {pulseStrength > 0.01 ? (
              <ellipse
                cx={70.4}
                cy={20.2}
                rx={10.3 * pulseScale}
                ry={12.8 * pulseScale}
                transform="rotate(3 70.4 20.2)"
                fill="none"
                stroke={`rgba(${accentRgb}, ${(pulseStrength * 0.72).toFixed(3)})`}
                strokeWidth={0.85}
              />
            ) : null}
          </svg>
        ) : null}
      </div>
    </div>
  );
};
