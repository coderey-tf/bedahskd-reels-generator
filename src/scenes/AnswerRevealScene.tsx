import React from 'react';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {SceneFrame} from '../components/shared/SceneFrame';
import {Confetti} from '../systems/motion/Confetti';
import {HighlightSweep} from '../components/shared/HighlightSweep';
import {BrandMascot} from '../components/shared/BrandMascot';
import {InfoCard} from '../components/shared/InfoCard';
import {brandColors, fontWeights, radii} from '../systems/brand/tokens';
import {popScale, fadeUpStyle, pulseValue} from '../systems/motion/presets';
import {propBoolean} from '../utils/scene-props';
import type {SceneRenderContext} from './scene-types';

export const AnswerRevealScene: React.FC<SceneRenderContext> = ({config, scene, sceneIndex, sceneCount}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const answer = config.question?.options.find((option) => option.label === config.question?.correctAnswer);
  const result = config.explanation?.type === 'analogy' ? answer?.value : config.explanation?.result ?? answer?.value;
  const resultText = String(result ?? '—');
  const resultFontSize =
    resultText.length <= 3 ? 132 : resultText.length <= 7 ? 104 : resultText.length <= 12 ? 78 : 58;
  const keyTakeaway = config.explanation?.keyTakeaway;
  const showTakeaway = Boolean(keyTakeaway) && propBoolean(scene, 'showKeyTakeaway', true);
  const showMascot = config.brand.mascot;
  const haloScale = pulseValue(frame, fps, 3, 0.94, 1.05);
  const answerFocusOpacity = interpolate(frame, [5, 14, 34, 52], [0, 0.82, 0.45, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const answerFocusScale = interpolate(frame, [5, 24], [0.95, 1.05], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <SceneFrame
      eyebrow={config.category}
      showMascot={false}
      showProgress={config.brand.progressBar}
      progress={(sceneIndex + 1) / sceneCount}
      previousProgress={sceneIndex / sceneCount}
    >
      {propBoolean(scene, 'showConfetti', false) ? <Confetti count={12} /> : null}
      <div style={{position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26}}>
        {/* Single concise section header (no redundant triple labels) */}
        <div
          style={{
            ...fadeUpStyle(frame, 0, 14),
            padding: '9px 24px',
            borderRadius: radii.pill,
            background: 'rgba(35, 205, 194, 0.14)',
            border: '1px solid rgba(35, 205, 194, 0.38)',
            fontSize: 22,
            fontWeight: fontWeights.highlight,
            letterSpacing: 2.2,
            color: brandColors.turquoise,
          }}
        >
          JAWABAN BENAR
        </div>

        {/* 1. Primary Focal Point: Correct Answer Value */}
        <div style={{position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <div
            style={{
              position: 'absolute',
              width: 440,
              height: 300,
              borderRadius: '50%',
              background:
                'radial-gradient(circle, rgba(35, 205, 194, 0.34) 0%, rgba(255, 208, 92, 0.15) 45%, transparent 72%)',
              transform: `scale(${haloScale})`,
              pointerEvents: 'none',
            }}
          />
            <div
              style={{
                position: 'relative',
                transform: `scale(${popScale(frame, fps, 5)})`,
                minWidth: 340,
                minHeight: 220,
                padding: '22px 58px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: radii.lg,
                background: `linear-gradient(145deg, ${brandColors.turquoise}, ${brandColors.blue})`,
                border: '2px solid rgba(255, 255, 255, 0.45)',
                color: brandColors.navy,
                fontSize: resultFontSize,
                fontWeight: fontWeights.primaryHeadline,
                fontVariantNumeric: 'tabular-nums',
                boxShadow: '0 26px 80px rgba(35, 205, 194, 0.32)',
              }}
            >
              {answerFocusOpacity > 0.01 ? (
                <div
                  style={{
                    position: 'absolute',
                    inset: -12,
                    borderRadius: radii.lg + 6,
                    border: `2px solid ${brandColors.gold}`,
                    opacity: answerFocusOpacity,
                    transform: `scale(${answerFocusScale})`,
                    pointerEvents: 'none',
                  }}
                />
              ) : null}
              {resultText}
            </div>
        </div>

        {/* 2. Secondary Focal Point: Correct Option Letter Badge */}
        <div
          style={{
            ...fadeUpStyle(frame, 9, 16),
            display: 'inline-flex',
            alignItems: 'center',
            gap: 14,
            fontSize: 36,
            fontWeight: fontWeights.secondaryHeading,
            color: brandColors.gold,
          }}
        >
          <span
            style={{
              width: 48,
              height: 48,
              borderRadius: 999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: brandColors.gold,
              color: brandColors.navy,
              fontSize: 28,
              fontWeight: fontWeights.math,
            }}
          >
            {config.question?.correctAnswer ?? '—'}
          </span>
          <HighlightSweep delay={12} color="rgba(255, 208, 92, 0.18)">
            <span style={{padding: '4px 14px'}}>Pilihan {config.question?.correctAnswer ?? '—'}</span>
          </HighlightSweep>
        </div>

        {/* 3 & 4. Key Takeaway + Supporting Celebrating Mascot */}
        {showTakeaway || showMascot ? (
          <div
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: showTakeaway ? 'space-between' : 'center',
              gap: 24,
              marginTop: 6,
            }}
          >
            {showTakeaway ? (
              <InfoCard
                accent={brandColors.gold}
                style={{
                  ...fadeUpStyle(frame, 13, 18),
                  flex: 1,
                  minWidth: 0,
                  padding: '24px 28px',
                  background: 'linear-gradient(135deg, rgba(16, 40, 82, 0.8), rgba(8, 22, 50, 0.88))',
                  borderTopColor: 'rgba(255, 208, 92, 0.25)',
                  borderRightColor: 'rgba(255, 208, 92, 0.25)',
                  borderBottomColor: 'rgba(255, 208, 92, 0.25)',
                }}
              >
                <div
                  style={{
                    fontSize: 18,
                    fontWeight: fontWeights.highlight,
                    letterSpacing: 2,
                    color: brandColors.gold,
                    marginBottom: 10,
                  }}
                >
                  POIN KUNCI
                </div>
                <div
                  style={{
                    fontSize: 30,
                    lineHeight: 1.34,
                    fontWeight: fontWeights.body,
                    color: brandColors.softWhite,
                  }}
                >
                  {keyTakeaway}
                </div>
              </InfoCard>
            ) : null}

            {showMascot ? (
              <BrandMascot
                size={showTakeaway ? 340 : 375}
                behavior="celebrating"
                cues={[{atFrame: 6, durationFrames: 42, lensGlow: 0.92}]}
                lensAccent="gold"
                lensScanWindow={[6, 36]}
                lensPulseFrames={[8]}
                glow
                glowColor="rgba(255, 208, 92, 0.32)"
                entrance
                delay={7}
              />
            ) : null}
          </div>
        ) : null}
      </div>
    </SceneFrame>
  );
};
