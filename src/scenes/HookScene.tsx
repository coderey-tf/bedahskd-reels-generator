import React from 'react';
import {Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {SceneFrame} from '../components/shared/SceneFrame';
import {DrawnLine} from '../components/shared/DrawnLine';
import {BrandMascot} from '../components/shared/BrandMascot';
import {FocusTether} from '../components/shared/FocusCue';
import {InfoCard} from '../components/shared/InfoCard';
import {brandColors, radii} from '../systems/brand/tokens';
import {fadeUpStyle, pulseValue, slideInXStyle} from '../systems/motion/presets';
import {propString} from '../utils/scene-props';
import type {SceneRenderContext} from './scene-types';

export const HookScene: React.FC<SceneRenderContext> = ({config, scene, sceneIndex, sceneCount}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const headline = propString(scene, 'headline', config.title.toUpperCase());
  const highlight = propString(scene, 'highlight', config.topic.toUpperCase());
  const supporting = propString(scene, 'supportingText');
  const showMascot = config.brand.mascot;

  const railProgress = interpolate(frame, [2, 22], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const beaconPulse = pulseValue(frame, fps, 3.2, 0.72, 1);
  const stepLabel = `${String(sceneIndex + 1).padStart(2, '0')} / ${String(sceneCount).padStart(2, '0')}`;
  const cardLabel = config.template === 'question-breakdown' ? 'TANTANGAN CEPAT' : 'KONSEP INTI';

  // Synchronized with Voice A contrast on "tapi banyak yang keliru" (frame ~50..87).
  const contrastEmphasis = interpolate(frame, [46, 56, 78, 92], [0, 1, 0.85, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const highlightSweepX = interpolate(frame, [48, 82], [-25, 125], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const tetherOpacity = interpolate(frame, [46, 54, 78, 90], [0, 0.36, 0.32, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const lensAccent = frame >= 48 && frame <= 92 ? 'gold' : 'cyan';

  return (
    <SceneFrame
      eyebrow={config.category}
      showMascot={false}
      showProgress={config.brand.progressBar}
      progress={(sceneIndex + 1) / sceneCount}
      previousProgress={sceneIndex / sceneCount}
    >
      <div style={{flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 58}}>
        <div style={{display: 'flex', flexDirection: 'column', gap: 28}}>
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
            <div
              style={{
                ...fadeUpStyle(frame, 0, 14),
                display: 'inline-flex',
                alignItems: 'center',
                gap: 12,
                padding: '10px 22px',
                borderRadius: radii.pill,
                background: 'rgba(35, 205, 194, 0.14)',
                border: '1px solid rgba(35, 205, 194, 0.4)',
                fontSize: 22,
                fontWeight: 800,
                letterSpacing: 1.6,
                color: brandColors.turquoise,
              }}
            >
              <span
                style={{
                  width: 11,
                  height: 11,
                  borderRadius: '50%',
                  background: brandColors.gold,
                  opacity: beaconPulse,
                  boxShadow: '0 0 12px rgba(255, 208, 92, 0.75)',
                }}
              />
              <span>{config.topic.toUpperCase()}</span>
            </div>
            <div
              style={{
                ...slideInXStyle(frame, 2, 16, 20),
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                fontSize: 21,
                fontWeight: 800,
                letterSpacing: 2,
                color: 'rgba(255, 255, 255, 0.55)',
              }}
            >
              <span style={{width: 24, height: 3, borderRadius: 999, background: brandColors.gold}} />
              <span>{stepLabel}</span>
            </div>
          </div>

          <div style={{display: 'flex', alignItems: 'stretch', gap: 26}}>
            <div
              style={{
                width: 9,
                borderRadius: radii.pill,
                background: 'rgba(255, 255, 255, 0.1)',
                overflow: 'hidden',
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  width: '100%',
                  height: `${railProgress * 100}%`,
                  borderRadius: radii.pill,
                  background: `linear-gradient(180deg, ${brandColors.gold} 0%, ${brandColors.turquoise} 100%)`,
                  boxShadow: '0 0 18px rgba(35, 205, 194, 0.45)',
                }}
              />
            </div>
            <div style={{flex: 1, display: 'flex', flexDirection: 'column', gap: 18}}>
              <div
                style={{
                  ...fadeUpStyle(frame, 3, 18),
                  fontSize: 84,
                  lineHeight: 1.03,
                  fontWeight: 950,
                  letterSpacing: -2.5,
                }}
              >
                {headline}
              </div>
              <div
                style={{
                  ...fadeUpStyle(frame, 9, 18),
                  position: 'relative',
                  fontSize: 68,
                  lineHeight: 1.08,
                  fontWeight: 950,
                  color: brandColors.turquoise,
                  textShadow: `0 8px 30px rgba(35, 205, 194, ${(0.22 + contrastEmphasis * 0.24).toFixed(2)})`,
                  transform: `${fadeUpStyle(frame, 9, 18).transform} scale(${(1 + contrastEmphasis * 0.018).toFixed(4)})`,
                  transformOrigin: 'left center',
                }}
              >
                {contrastEmphasis > 0.02 ? (
                  <div
                    style={{
                      position: 'absolute',
                      inset: '-6px -14px',
                      borderRadius: radii.md,
                      background: `linear-gradient(110deg, transparent ${highlightSweepX - 20}%, rgba(255, 255, 255, 0.12) ${highlightSweepX}%, transparent ${highlightSweepX + 20}%)`,
                      pointerEvents: 'none',
                    }}
                  />
                ) : null}
                {highlight}
              </div>
              <div style={{marginTop: 6}}>
                <DrawnLine width={250} height={10} color={brandColors.gold} delay={13} duration={22} />
              </div>
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 24,
          }}
        >
          <div style={{flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 20}}>
            <InfoCard
              accent={brandColors.gold}
              style={{
                ...fadeUpStyle(frame, 14, 18),
                padding: '26px 28px',
                background: 'linear-gradient(135deg, rgba(16, 40, 82, 0.78), rgba(8, 22, 50, 0.86))',
                borderTopColor: 'rgba(35, 205, 194, 0.28)',
                borderRightColor: 'rgba(35, 205, 194, 0.28)',
                borderBottomColor: 'rgba(35, 205, 194, 0.28)',
              }}
            >
              <div
                style={{
                  fontSize: 19,
                  fontWeight: 900,
                  letterSpacing: 2.2,
                  color: brandColors.gold,
                  marginBottom: 10,
                }}
              >
                {cardLabel}
              </div>
              <div style={{fontSize: 33, lineHeight: 1.3, fontWeight: 700, color: '#F1F8FF'}}>
                {supporting || config.title}
              </div>
            </InfoCard>

            <div
              style={{
                ...fadeUpStyle(frame, 18, 16),
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                paddingLeft: 4,
              }}
            >
              {[0, 1, 2].map((index) => {
                const wave = pulseValue(frame - index * 5, fps, 4, 0.32, 1);
                return (
                  <div
                    key={index}
                    style={{
                      width: index === 0 ? 44 : 18,
                      height: 8,
                      borderRadius: radii.pill,
                      background: index === 0 ? brandColors.turquoise : brandColors.gold,
                      opacity: wave,
                    }}
                  />
                );
              })}
            </div>
          </div>

          {showMascot ? (
            <div
              style={{
                position: 'relative',
                width: 416,
                height: 416,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  width: 398,
                  height: 398,
                  borderRadius: '50%',
                  border: '2px dashed rgba(35, 205, 194, 0.3)',
                  transform: `rotate(${frame * 0.35}deg)`,
                  pointerEvents: 'none',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  width: 326,
                  height: 326,
                  borderRadius: '50%',
                  border: '2px solid rgba(45, 169, 255, 0.22)',
                  borderTopColor: 'rgba(255, 208, 92, 0.55)',
                  transform: `rotate(${-frame * 0.5}deg)`,
                  pointerEvents: 'none',
                }}
              />
              <FocusTether
                fromX={291}
                fromY={87}
                toX={42}
                toY={-54}
                width={416}
                height={416}
                tone="cyan"
                opacity={tetherOpacity}
              />
              <BrandMascot
                size={405}
                behavior="curious"
                cues={[
                  {
                    atFrame: 14,
                    durationFrames: 32,
                    offsetX: -4,
                    offsetY: -2,
                    tiltDeg: -1.6,
                    scaleBoost: 0.022,
                    lensGlow: 0.65,
                  },
                  {
                    atFrame: 50,
                    durationFrames: 38,
                    offsetX: -7,
                    offsetY: -4,
                    tiltDeg: -2.2,
                    scaleBoost: 0.032,
                    lensGlow: 0.88,
                    auraBoost: 0.34,
                  },
                  {
                    atFrame: 96,
                    durationFrames: 32,
                    offsetX: -5,
                    offsetY: -2,
                    tiltDeg: -1.3,
                    scaleBoost: 0.02,
                    lensGlow: 0.54,
                  },
                ]}
                lensAccent={lensAccent}
                lensScanWindow={[14, 48]}
                lensPulseFrames={[18, 52]}
                glow
                glowColor="rgba(35, 205, 194, 0.34)"
                entrance
                delay={6}
              />
            </div>
          ) : null}
        </div>
      </div>
    </SceneFrame>
  );
};
