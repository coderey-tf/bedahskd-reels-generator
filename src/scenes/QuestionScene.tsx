import React from 'react';
import {Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {SceneFrame} from '../components/shared/SceneFrame';
import {InfoCard} from '../components/shared/InfoCard';
import {BrandMascot} from '../components/shared/BrandMascot';
import {FocusTether} from '../components/shared/FocusCue';
import {NumberSequenceVisualizer} from '../visualizers/NumberSequence';
import {ArithmeticVisualizer} from '../visualizers/Arithmetic';
import {VisualizerRenderer} from '../visualizers/VisualizerRenderer';
import {brandColors, fontWeights, radii} from '../systems/brand/tokens';
import {fadeUpStyle, focusTransitionStyle, pulseValue} from '../systems/motion/presets';
import {propBoolean, propNumber, propString} from '../utils/scene-props';
import type {SceneRenderContext} from './scene-types';

export const QuestionScene: React.FC<SceneRenderContext> = ({config, scene, sceneIndex, sceneCount}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const question = config.question;
  const prompt = propString(scene, 'prompt', question?.text ?? 'Perhatikan soal berikut.');
  const showMascot = config.brand.mascot;
  const showCountdown = propBoolean(scene, 'showCountdown', false);
  const configuredSeconds = propNumber(scene, 'countdownSeconds', 0);
  const hasCountdown = showCountdown || configuredSeconds > 0;
  const totalSeconds = configuredSeconds > 0 ? configuredSeconds : 3;
  const showThinkingCue = propBoolean(scene, 'showThinkingIndicator', true);

  const revealFinishFrame = question?.type === 'number-sequence' ? 4 + question.numbers.length * 14 : 20;
  const thinkingProgress = interpolate(
    frame,
    [revealFinishFrame, Math.max(revealFinishFrame + 15, scene.durationInFrames - 12)],
    [0, 1],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.quad)},
  );
  const elapsedAfterReveal = Math.max(0, frame - revealFinishFrame);
  const remainingSeconds = Math.max(1, totalSeconds - Math.floor(elapsedAfterReveal / Math.max(1, fps)));
  const cuePulse = pulseValue(frame, fps, 3, 0.72, 1);
  const tetherOpacity =
    question?.type === 'number-sequence'
      ? interpolate(frame, [revealFinishFrame - 4, revealFinishFrame + 6, revealFinishFrame + 44, revealFinishFrame + 64], [0, 0.36, 0.32, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 0;
  const questionCues = [
    {
      atFrame: 12,
      durationFrames: 34,
      offsetX: -4,
      tiltDeg: -1.3,
      lensGlow: 0.45,
    },
    {
      atFrame: revealFinishFrame,
      durationFrames: 42,
      offsetX: -7,
      offsetY: -3,
      tiltDeg: -1.8,
      scaleBoost: 0.036,
      lensGlow: 0.9,
      auraBoost: 0.36,
    },
  ];

  return (
    <SceneFrame
      eyebrow={config.category}
      showMascot={false}
      showProgress={config.brand.progressBar}
      progress={(sceneIndex + 1) / sceneCount}
      previousProgress={sceneIndex / sceneCount}
    >
      <div style={{flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 34}}>
        {/* Grouped Question Header + Prompt */}
        <div style={{display: 'flex', flexDirection: 'column', gap: 18}}>
          <div style={{...fadeUpStyle(frame, 0, 14, 16), display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
            <div style={{fontSize: 42, fontWeight: fontWeights.primaryHeadline, letterSpacing: -1}}>
              PERHATIKAN SOAL
            </div>
            <div
              style={{
                padding: '8px 18px',
                borderRadius: radii.pill,
                background: 'rgba(255, 208, 92, 0.12)',
                border: '1px solid rgba(255, 208, 92, 0.38)',
                fontSize: 18,
                fontWeight: fontWeights.highlight,
                letterSpacing: 1.5,
                color: brandColors.gold,
              }}
            >
              AMATI POLA
            </div>
          </div>

          <InfoCard
            accent={brandColors.turquoise}
            style={{
              ...focusTransitionStyle(frame, 2, 18),
              padding: '24px 30px',
              background: 'linear-gradient(135deg, rgba(16, 40, 82, 0.8), rgba(8, 22, 50, 0.88))',
              borderTopColor: 'rgba(35, 205, 194, 0.28)',
              borderRightColor: 'rgba(35, 205, 194, 0.28)',
              borderBottomColor: 'rgba(35, 205, 194, 0.28)',
            }}
          >
            <div
              style={{
                fontSize: 42,
                lineHeight: 1.25,
                fontWeight: fontWeights.secondaryHeading,
                color: brandColors.white,
              }}
            >
              {prompt}
            </div>
          </InfoCard>
        </div>

        {/* Centerpiece Sequence / Expression Visualizer */}
        {question?.type === 'number-sequence' ? (
          <NumberSequenceVisualizer
            numbers={question.numbers}
            mode="question"
            sceneDurationFrames={scene.durationInFrames}
          />
        ) : null}
        {question?.type === 'arithmetic' ? <ArithmeticVisualizer expression={question.expression} /> : null}
        {!question ? <VisualizerRenderer scene={scene} /> : null}

        {/* Companion Thinking / Observation Zone + Observing Mascot */}
        {showThinkingCue || showMascot ? (
          <div style={{position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24, marginTop: 4}}>
            {showMascot && question?.type === 'number-sequence' ? (
              <FocusTether
                fromX={844}
                fromY={63}
                toX={846}
                toY={-42}
                width={936}
                height={310}
                tone="gold"
                opacity={tetherOpacity}
              />
            ) : null}
            {showThinkingCue ? (
              <div
                style={{
                  ...fadeUpStyle(frame, 18, 18, 16),
                  flex: 1,
                  minWidth: 0,
                  padding: '22px 26px',
                  borderRadius: radii.lg,
                  background: 'rgba(11, 29, 62, 0.78)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                }}
              >
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12}}>
                  <div style={{display: 'flex', alignItems: 'center', gap: 10}}>
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: '50%',
                        background: brandColors.turquoise,
                        opacity: cuePulse,
                        boxShadow: '0 0 10px rgba(35, 205, 194, 0.7)',
                      }}
                    />
                    <span
                      style={{
                        fontSize: 18,
                        fontWeight: fontWeights.highlight,
                        letterSpacing: 1.8,
                        color: brandColors.turquoise,
                      }}
                    >
                      {hasCountdown ? 'WAKTU BERPIKIR' : 'FOKUS POLA'}
                    </span>
                  </div>
                  {hasCountdown ? (
                    <div
                      style={{
                        minWidth: 48,
                        padding: '4px 12px',
                        borderRadius: radii.pill,
                        background: 'rgba(255, 208, 92, 0.16)',
                        border: '1px solid rgba(255, 208, 92, 0.45)',
                        color: brandColors.gold,
                        fontSize: 22,
                        fontWeight: fontWeights.math,
                        textAlign: 'center',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {remainingSeconds}s
                    </div>
                  ) : null}
                </div>

                <div
                  style={{
                    fontSize: 27,
                    lineHeight: 1.32,
                    fontWeight: fontWeights.body,
                    color: brandColors.softWhite,
                  }}
                >
                  {question?.type === 'number-sequence'
                    ? 'Perhatikan perubahan dari satu angka ke angka berikutnya.'
                    : question?.type === 'analogy'
                      ? config.topic.toLowerCase().includes('analogi')
                        ? 'Temukan hubungan kata, lalu cari pasangan yang setara.'
                        : 'Pahami inti soal, lalu eliminasi opsi yang tidak tepat.'
                      : 'Cermati hubungan angka sebelum memilih jawaban.'}
                </div>

                <div
                  style={{
                    height: 6,
                    width: '100%',
                    borderRadius: radii.pill,
                    background: 'rgba(255, 255, 255, 0.1)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: `${Math.max(8, thinkingProgress * 100)}%`,
                      borderRadius: radii.pill,
                      background: `linear-gradient(90deg, ${brandColors.turquoise}, ${brandColors.gold})`,
                    }}
                  />
                </div>
              </div>
            ) : null}

            {showMascot ? (
              <BrandMascot
                size={310}
                behavior="observing"
                cues={questionCues}
                lensAccent={frame >= revealFinishFrame - 4 && frame <= revealFinishFrame + 56 ? 'gold' : 'cyan'}
                lensScanWindow={[14, revealFinishFrame]}
                lensPulseFrames={[16, revealFinishFrame]}
                glow
                glowColor="rgba(35, 205, 194, 0.3)"
                entrance
                delay={6}
              />
            ) : null}
          </div>
        ) : null}
      </div>
    </SceneFrame>
  );
};
