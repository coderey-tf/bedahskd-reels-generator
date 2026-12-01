import React from 'react';
import {Easing, interpolate, useCurrentFrame} from 'remotion';
import {SceneFrame} from '../components/shared/SceneFrame';
import {BrandMascot} from '../components/shared/BrandMascot';
import {FocusTether} from '../components/shared/FocusCue';
import type {MascotActingCue, MascotBehavior} from '../systems/motion/presets';
import {NumberSequenceVisualizer} from '../visualizers/NumberSequence';
import {DifferencePatternVisualizer} from '../visualizers/DifferencePattern';
import {ArithmeticVisualizer} from '../visualizers/Arithmetic';
import {StepByStepVisualizer} from '../visualizers/StepByStep';
import {VisualizerRenderer} from '../visualizers/VisualizerRenderer';
import {brandColors, fontWeights, radii} from '../systems/brand/tokens';
import {fadeUpStyle} from '../systems/motion/presets';
import {propBoolean} from '../utils/scene-props';
import type {SceneRenderContext} from './scene-types';

function getSequenceStageLabel(frame: number, duration: number): string {
  const ratio = frame / Math.max(1, duration);
  if (ratio < 0.055) return '1 • AMATI DERET';
  if (ratio < 0.35) return '2 • CARI SELISIH';
  if (ratio < 0.64) return '3 • TEMUKAN POLA';
  return '4 • HITUNG HASIL';
}

export const ExplanationScene: React.FC<SceneRenderContext> = ({config, scene, sceneIndex, sceneCount}) => {
  const frame = useCurrentFrame();
  const explanation = config.explanation;
  const isSequence =
    config.question?.type === 'number-sequence' && explanation?.type === 'number-sequence';
  const isArithmetic =
    config.question?.type === 'arithmetic' && explanation?.type === 'arithmetic';
  const isAnalogy = explanation?.type === 'analogy';
  const showMascot = config.brand.mascot;
  const stageBadge = isSequence
    ? getSequenceStageLabel(frame, scene.durationInFrames)
    : isAnalogy
      ? config.topic.toLowerCase().includes('analogy') || config.topic.toLowerCase().includes('analogi')
        ? 'CARI HUBUNGAN'
        : 'BEDAH SOAL'
      : 'LANGKAH SOLUSI';
  const s = scene.durationInFrames / 459;
  const diffStartFrame = Math.round(42 * s);
  const diffIntervalFrames = Math.round(27 * s);
  const patternStartFrame = Math.round(152 * s);
  const nextDiffRevealFrame = Math.round(268 * s);
  const calcStartFrame = Math.round(295 * s);
  const resultPopFrame = Math.round(340 * s);

  const explanationCues: MascotActingCue[] = React.useMemo(() => {
    if (!isSequence || explanation?.type !== 'number-sequence') {
      return [{atFrame: 12, durationFrames: 32}];
    }
    if (frame >= resultPopFrame) {
      return [{atFrame: resultPopFrame, durationFrames: 42, offsetX: -3, offsetY: -8, tiltDeg: 1.8, scaleBoost: 0.04, lensGlow: 0.85, auraBoost: 0.45}];
    }
    const diffCues: MascotActingCue[] = explanation.differences.map((_, index) => ({
      atFrame: Math.round(diffStartFrame + index * diffIntervalFrames),
      durationFrames: 24,
      offsetX: -6,
      offsetY: -3,
      tiltDeg: -1.3,
      scaleBoost: 0.024,
      lensGlow: 0.64,
    }));
    return [
      {atFrame: Math.round(8 * s), durationFrames: 28, offsetX: -4, offsetY: -4, tiltDeg: -1.2, lensGlow: 0.48},
      ...diffCues,
      {atFrame: patternStartFrame, durationFrames: 28, offsetX: -7, tiltDeg: -1.5, scaleBoost: 0.024, lensGlow: 0.56},
      {atFrame: nextDiffRevealFrame, durationFrames: 32, offsetX: -9, offsetY: -3, tiltDeg: -1.8, scaleBoost: 0.032, lensGlow: 0.88, auraBoost: 0.4},
    ];
  }, [diffIntervalFrames, diffStartFrame, explanation, frame, isSequence, nextDiffRevealFrame, patternStartFrame, resultPopFrame, s]);

  const mascotBehavior: MascotBehavior = !isSequence
    ? 'explaining'
    : frame < Math.round(25 * s)
      ? 'observing'
      : frame < resultPopFrame
        ? 'explaining'
        : 'celebrating';

  const mascotGlowColor =
    isSequence && frame >= nextDiffRevealFrame
      ? 'rgba(255, 208, 92, 0.32)'
      : 'rgba(35, 205, 194, 0.28)';

  const unknownDiffFrame =
    isSequence && explanation?.type === 'number-sequence'
      ? diffStartFrame + explanation.differences.length * diffIntervalFrames
      : Math.round(150 * s);

  const lensPulseFrames =
    isSequence && explanation?.type === 'number-sequence'
      ? [
          ...explanation.differences.map((_, index) => Math.round(diffStartFrame + index * diffIntervalFrames)),
          patternStartFrame,
          nextDiffRevealFrame,
          resultPopFrame,
        ]
      : [12];

  const tetherOpacity = isSequence
    ? interpolate(
        frame,
        [diffStartFrame - 4, diffStartFrame + 10, resultPopFrame + 42, resultPopFrame + 62],
        [0, 0.36, 0.34, 0],
        {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
      )
    : 0;
  const tetherTargetX = isSequence
    ? interpolate(
        frame,
        [diffStartFrame, patternStartFrame - 8, patternStartFrame + 14, nextDiffRevealFrame - 8, nextDiffRevealFrame + 14, calcStartFrame, calcStartFrame + 16, resultPopFrame],
        [120, 210, 109, 410, 442, 430, 468, 512],
        {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.inOut(Easing.cubic),
        },
      )
    : 460;
  const tetherTargetY = isSequence
    ? interpolate(
        frame,
        [diffStartFrame, patternStartFrame - 8, patternStartFrame + 14, nextDiffRevealFrame - 8, nextDiffRevealFrame + 14, calcStartFrame, calcStartFrame + 16, resultPopFrame],
        [-14, 16, 155, 80, 96, 232, 248, 250],
        {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.inOut(Easing.cubic),
        },
      )
    : 160;

  return (
    <SceneFrame
      eyebrow="PEMBAHASAN"
      showMascot={false}
      showProgress={config.brand.progressBar}
      progress={(sceneIndex + 1) / sceneCount}
      previousProgress={sceneIndex / sceneCount}
    >
      <div style={{flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 22}}>
        {/* Compact section heading + active reasoning stage pill */}
        <div style={{...fadeUpStyle(frame, 0, 14, 16), display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16}}>
          <div style={{fontSize: 40, fontWeight: fontWeights.primaryHeadline, letterSpacing: -1}}>
            CARA MENYELESAIKAN
          </div>
          <div
            style={{
              padding: '8px 18px',
              borderRadius: radii.pill,
              background: 'rgba(35, 205, 194, 0.14)',
              border: '1px solid rgba(35, 205, 194, 0.4)',
              color: brandColors.turquoise,
              fontSize: 18,
              fontWeight: fontWeights.highlight,
              letterSpacing: 1.4,
              flexShrink: 0,
            }}
          >
            {stageBadge}
          </div>
        </div>

        {isSequence && config.question?.type === 'number-sequence' && explanation?.type === 'number-sequence' ? (
          <>
            <NumberSequenceVisualizer
              numbers={config.question.numbers}
              differences={explanation.differences}
              nextDifference={explanation.nextDifference}
              result={explanation.result}
              mode="explanation"
              showDifferences={propBoolean(scene, 'showDifferences', true)}
              sceneDurationFrames={scene.durationInFrames}
            />

            <div style={{position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 18}}>
              {showMascot ? (
                <FocusTether
                  fromX={863}
                  fromY={102}
                  toX={tetherTargetX}
                  toY={tetherTargetY}
                  width={936}
                  height={360}
                  tone={frame >= nextDiffRevealFrame ? 'gold' : 'cyan'}
                  opacity={tetherOpacity}
                />
              ) : null}
              <div style={{flex: 1, minWidth: 0}}>
                <DifferencePatternVisualizer
                  differences={explanation.differences}
                  nextDifference={explanation.nextDifference}
                  lastNumber={config.question.numbers[config.question.numbers.length - 1]}
                  result={explanation.result}
                  sceneDurationFrames={scene.durationInFrames}
                />
              </div>
              {showMascot ? (
                <div style={{flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6}}>
                  <BrandMascot
                    size={248}
                    behavior={mascotBehavior}
                    cues={explanationCues}
                    reactionStartFrame={mascotBehavior === 'celebrating' ? resultPopFrame : 0}
                    lensAccent={frame >= nextDiffRevealFrame ? 'gold' : 'cyan'}
                    lensScanWindow={[diffStartFrame, unknownDiffFrame]}
                    lensPulseFrames={lensPulseFrames}
                    glow
                    glowColor={mascotGlowColor}
                    entrance
                    delay={8}
                  />
                </div>
              ) : null}
            </div>
          </>
        ) : null}

        {isArithmetic && config.question?.type === 'arithmetic' && explanation?.type === 'arithmetic' ? (
          <div style={{display: 'flex', flexDirection: 'column', gap: 22}}>
            <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20}}>
              <div style={{flex: 1, minWidth: 0}}>
                <ArithmeticVisualizer expression={config.question.expression} result={explanation.result} />
              </div>
              {showMascot ? (
                <BrandMascot
                  size={235}
                  behavior="explaining"
                  glow
                  glowColor="rgba(35, 205, 194, 0.28)"
                  entrance
                  delay={8}
                />
              ) : null}
            </div>
            <StepByStepVisualizer steps={explanation.steps} compact={explanation.steps.length > 2} />
          </div>
        ) : null}

        {!config.question && !explanation ? <VisualizerRenderer scene={scene} /> : null}

        {config.question?.type === 'analogy' && explanation?.type === 'analogy' ? (
          <div style={{display: 'flex', flexDirection: 'column', gap: 18}}>
            <div style={{position: 'relative', display: 'flex', alignItems: 'center', gap: 20}}>
              <div style={{flex: 1, padding: '27px 30px', borderRadius: radii.lg, background: 'linear-gradient(135deg, rgba(16, 40, 82, 0.8), rgba(8, 22, 50, 0.88))', border: '1px solid rgba(35, 205, 194, 0.3)', fontSize: 31, lineHeight: 1.35, fontWeight: 750}}>
                {explanation.steps[0]}
              </div>
              {showMascot ? <BrandMascot size={220} behavior="explaining" cues={[{atFrame: 12, durationFrames: 38, lensGlow: 0.72}]} glow glowColor="rgba(35, 205, 194, 0.28)" entrance delay={8} /> : null}
            </div>
            {explanation.steps.slice(1).map((step, index) => (
              <div key={`${index}-${step}`} style={{...fadeUpStyle(frame, 22 + index * 18, 14), display: 'flex', alignItems: 'center', gap: 18, padding: '20px 25px', borderRadius: radii.md, background: 'rgba(35, 205, 194, 0.1)', border: '1px solid rgba(35, 205, 194, 0.24)', fontSize: 27, lineHeight: 1.35, color: brandColors.softWhite}}>
                <span style={{flexShrink: 0, color: brandColors.turquoise, fontSize: 20, fontWeight: 900}}>{String(index + 2).padStart(2, '0')}</span>
                {step}
              </div>
            ))}
            <div style={{padding: '15px 20px', borderRadius: radii.md, background: 'rgba(255, 208, 92, 0.12)', color: brandColors.gold, fontSize: 23, fontWeight: 800}}>{explanation.keyTakeaway}</div>
          </div>
        ) : null}
      </div>
    </SceneFrame>
  );
};
