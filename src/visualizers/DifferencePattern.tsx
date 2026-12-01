import React from 'react';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {brandColors, fontWeights, radii} from '../systems/brand/tokens';
import {
  drawPathProgress,
  fadeUpStyle,
  numberTransformStyle,
  pulseValue,
  scalePopStyle,
} from '../systems/motion/presets';

export interface DifferencePatternVisualizerProps {
  differences: number[];
  nextDifference: number;
  lastNumber: number;
  result: number;
  sceneDurationFrames?: number;
}

function formatSigned(value: number): string {
  return value >= 0 ? `+${value}` : String(value);
}

function formatOperation(base: number, delta: number): string {
  return `${formatSigned(base)} ${delta >= 0 ? '+' : '−'} ${Math.abs(delta)}`;
}

export const DifferencePatternVisualizer: React.FC<DifferencePatternVisualizerProps> = ({
  differences,
  nextDifference,
  lastNumber,
  result,
  sceneDurationFrames = 459,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = Math.max(0.45, sceneDurationFrames / 459);

  // Stage 2 -> 3: Differences populate progressively as discovered, then '+2' links draw in Stage 3.
  const diffStart = Math.round(42 * s);
  const diffInterval = Math.round(27 * s);
  const patternStart = Math.round(152 * s);
  const stepInterval = Math.round(25 * s);
  const nextDiffRevealFrame = Math.round(268 * s);

  // Stage 4: Final calculation (26 + 11 = 37).
  const calcStart = Math.round(295 * s);
  const resultPopFrame = Math.round(340 * s);

  const allDiffs = [...differences, nextDifference];
  const secondOrderSteps = allDiffs.slice(1).map((val, idx) => val - allDiffs[idx]);
  const isConstantStep =
    secondOrderSteps.length > 0 && secondOrderSteps.every((step) => step === secondOrderSteps[0]);
  const patternSummary = isConstantStep
    ? `Selisih bertambah ${formatSigned(secondOrderSteps[0])}`
    : 'Pola selisih berurutan';

  const isNextResolved = frame >= nextDiffRevealFrame;
  const isCalcActive = frame >= calcStart;
  const isResultActive = frame >= resultPopFrame;
  const resultAnim = isResultActive ? numberTransformStyle(frame, fps, resultPopFrame) : null;
  const resultGlow = pulseValue(frame, fps, 3.4, 0.85, 1.05);

  return (
    <div style={{display: 'flex', alignItems: 'stretch', gap: 22, width: '100%'}}>
      {/* Left: Vertical Second-Order Pattern Ladder */}
      <div
        style={{
          ...fadeUpStyle(frame, diffStart, 16, 18),
          width: 218,
          flexShrink: 0,
          padding: '18px 20px',
          borderRadius: radii.lg,
          background: 'rgba(11, 29, 62, 0.82)',
          border: '1px solid rgba(35, 205, 194, 0.24)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 6,
        }}
      >
        <div
          style={{
            fontSize: 17,
            fontWeight: fontWeights.highlight,
            letterSpacing: 1.8,
            color: brandColors.turquoise,
            marginBottom: 4,
          }}
        >
          POLA SELISIH
        </div>

        {allDiffs.map((diff, index) => {
          const isFinal = index === allDiffs.length - 1;
          const itemFrame = isFinal
            ? nextDiffRevealFrame
            : diffStart + index * diffInterval;
          const isVisible = frame >= itemFrame;
          const itemOpacity = isFinal
            ? isVisible
              ? 1
              : interpolate(frame - diffStart - differences.length * diffInterval, [0, 12], [0, 0.55], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                })
            : interpolate(frame - itemFrame, [0, 12], [0.12, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              });

          const prevStep = index > 0 ? secondOrderSteps[index - 1] : null;
          const arrowFrame = patternStart + (index - 1) * stepInterval;
          const arrowProgress = drawPathProgress(frame, arrowFrame, Math.round(16 * s));
          const stepFocusScale =
            prevStep !== null && frame >= arrowFrame
              ? interpolate(frame - arrowFrame, [0, 8, Math.round(28 * s)], [1, 1.15, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                })
              : 1;
          const isStepFocused = prevStep !== null && frame >= arrowFrame && frame < arrowFrame + Math.round(28 * s);

          return (
            <React.Fragment key={`ladder-${index}`}>
              {prevStep !== null ? (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    opacity: arrowProgress,
                    height: 28,
                    transform: `scale(${stepFocusScale.toFixed(3)})`,
                  }}
                >
                  <span style={{color: brandColors.gold, fontSize: 20, fontWeight: 900, lineHeight: 1}}>
                    ↓
                  </span>
                  <span
                    style={{
                      padding: '2px 10px',
                      borderRadius: radii.pill,
                      background: isStepFocused ? 'rgba(255, 208, 92, 0.28)' : 'rgba(255, 208, 92, 0.16)',
                      border: `1.5px solid ${isStepFocused ? brandColors.gold : 'rgba(255, 208, 92, 0.42)'}`,
                      color: brandColors.gold,
                      fontSize: 19,
                      fontWeight: fontWeights.math,
                      fontVariantNumeric: 'tabular-nums',
                      boxShadow: isStepFocused ? '0 0 14px rgba(255, 208, 92, 0.45)' : 'none',
                    }}
                  >
                    {formatSigned(prevStep)}
                  </span>
                </div>
              ) : null}

              <div
                style={{
                  minWidth: 112,
                  padding: '7px 18px',
                  borderRadius: radii.pill,
                  textAlign: 'center',
                  opacity: itemOpacity,
                  background:
                    isFinal && isVisible
                      ? brandColors.gold
                      : isFinal
                        ? 'rgba(255, 208, 92, 0.1)'
                        : 'rgba(35, 205, 194, 0.14)',
                  border:
                    isFinal
                      ? `2px solid ${brandColors.gold}`
                      : `1.5px solid rgba(35, 205, 194, ${isVisible ? 0.6 : 0.25})`,
                  color:
                    isFinal && isVisible
                      ? brandColors.navy
                      : isFinal
                        ? brandColors.gold
                        : brandColors.white,
                  fontSize: 26,
                  fontWeight: fontWeights.math,
                  fontVariantNumeric: 'tabular-nums',
                  transform:
                    isFinal && isVisible
                      ? numberTransformStyle(frame, fps, nextDiffRevealFrame).transform
                      : undefined,
                }}
              >
                {isFinal && !isVisible ? '+?' : formatSigned(diff)}
              </div>
            </React.Fragment>
          );
        })}
      </div>

      {/* Right-Center: Stage 3 Pattern Insight + Stage 4 Final Calculation (26 + 11 = 37) */}
      <div style={{flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 18}}>
        {/* Pattern Discovery Banner */}
        <div
          style={{
            ...fadeUpStyle(frame, patternStart, 18, 18),
            position: 'relative',
            overflow: 'hidden',
            padding: '18px 22px',
            borderRadius: radii.lg,
            background: 'linear-gradient(135deg, rgba(16, 40, 82, 0.85), rgba(8, 22, 50, 0.9))',
            border: isNextResolved && !isCalcActive
              ? '1.5px solid rgba(255, 208, 92, 0.52)'
              : '1px solid rgba(35, 205, 194, 0.28)',
            borderLeft: `6px solid ${isNextResolved && !isCalcActive ? brandColors.gold : brandColors.turquoise}`,
            boxShadow: isNextResolved && !isCalcActive ? '0 12px 32px rgba(255, 208, 92, 0.16)' : 'none',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          {frame >= nextDiffRevealFrame - 4 && frame <= nextDiffRevealFrame + 28 ? (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: (() => {
                  const pos = interpolate(frame, [nextDiffRevealFrame - 4, nextDiffRevealFrame + 28], [-25, 125], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  });
                  return `linear-gradient(115deg, transparent ${pos - 16}%, rgba(255, 208, 92, 0.14) ${pos}%, transparent ${pos + 16}%)`;
                })(),
                pointerEvents: 'none',
              }}
            />
          ) : null}
          <div style={{fontSize: 17, fontWeight: fontWeights.highlight, letterSpacing: 1.8, color: brandColors.turquoise}}>
            ATURAN POLA
          </div>
          <div style={{fontSize: 27, fontWeight: fontWeights.secondaryHeading, color: brandColors.white, lineHeight: 1.25}}>
            {patternSummary}
          </div>
          <div
            style={{
              fontSize: 23,
              fontWeight: fontWeights.math,
              color: isNextResolved ? brandColors.gold : brandColors.muted,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {differences.length > 0 && secondOrderSteps.length > 0
              ? `${formatOperation(differences[differences.length - 1], secondOrderSteps[secondOrderSteps.length - 1])} = ${isNextResolved ? formatSigned(nextDifference) : '+?'}`
              : formatSigned(nextDifference)}
          </div>
        </div>

        {/* Stage 4 Calculation Spotlight */}
        <div
          style={{
            ...(isCalcActive
              ? scalePopStyle(frame, fps, calcStart, 0.92)
              : {opacity: 0, transform: 'scale(0.95)', pointerEvents: 'none'}),
            position: 'relative',
            flex: 1,
            padding: '20px 18px',
            borderRadius: radii.lg,
            background: isResultActive
              ? 'linear-gradient(145deg, rgba(18, 49, 92, 0.92), rgba(7, 22, 48, 0.96))'
              : 'rgba(11, 29, 62, 0.78)',
            border: `2px solid ${isResultActive ? 'rgba(35, 205, 194, 0.55)' : 'rgba(255, 255, 255, 0.14)'}`,
            boxShadow: isResultActive ? '0 18px 46px rgba(35, 205, 194, 0.2)' : 'none',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: 14,
          }}
        >
          <div style={{fontSize: 17, fontWeight: fontWeights.highlight, letterSpacing: 1.8, color: brandColors.gold}}>
            HITUNG ANGKA BERIKUTNYA
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexWrap: 'wrap',
              gap: 8,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <div
              style={{
                padding: '8px 14px',
                borderRadius: radii.md,
                background:
                  frame >= calcStart && frame < calcStart + Math.round(18 * s)
                    ? 'rgba(35, 205, 194, 0.22)'
                    : 'rgba(255, 255, 255, 0.1)',
                border: `1.5px solid ${
                  frame >= calcStart && frame < calcStart + Math.round(18 * s)
                    ? brandColors.turquoise
                    : 'rgba(255, 255, 255, 0.25)'
                }`,
                fontSize: 34,
                fontWeight: fontWeights.math,
                color: brandColors.white,
              }}
            >
              {lastNumber}
            </div>
            <span style={{fontSize: 28, fontWeight: fontWeights.math, color: brandColors.muted}}>
              {nextDifference >= 0 ? '+' : '−'}
            </span>
            <div
              style={{
                padding: '8px 14px',
                borderRadius: radii.md,
                background:
                  frame >= calcStart + Math.round(14 * s) && !isResultActive
                    ? 'rgba(255, 208, 92, 0.28)'
                    : 'rgba(255, 208, 92, 0.16)',
                border: `2px solid ${brandColors.gold}`,
                boxShadow:
                  frame >= calcStart + Math.round(14 * s) && !isResultActive
                    ? '0 0 18px rgba(255, 208, 92, 0.38)'
                    : 'none',
                fontSize: 34,
                fontWeight: fontWeights.math,
                color: brandColors.gold,
              }}
            >
              {Math.abs(nextDifference)}
            </div>
            <span style={{fontSize: 28, fontWeight: fontWeights.math, color: brandColors.muted}}>=</span>

            <div
              style={{
                ...(resultAnim
                  ? {opacity: resultAnim.opacity, transform: resultAnim.transform}
                  : {opacity: 0.35}),
                position: 'relative',
                minWidth: 86,
                padding: '8px 18px',
                borderRadius: radii.md,
                textAlign: 'center',
                background: isResultActive
                  ? `linear-gradient(145deg, ${brandColors.turquoise}, ${brandColors.blue})`
                  : 'rgba(255, 255, 255, 0.08)',
                border: isResultActive
                  ? '2px solid rgba(255, 255, 255, 0.55)'
                  : `2px dashed ${brandColors.turquoise}`,
                boxShadow: isResultActive
                  ? `0 0 ${Math.round(28 * resultGlow)}px rgba(35, 205, 194, 0.45)`
                  : 'none',
                fontSize: 42,
                fontWeight: fontWeights.primaryHeadline,
                color: isResultActive ? brandColors.navy : brandColors.turquoise,
              }}
            >
              {isResultActive && frame < resultPopFrame + 60 ? (
                <div
                  style={{
                    position: 'absolute',
                    inset: -9,
                    borderRadius: radii.md + 4,
                    border: `2px solid ${brandColors.gold}`,
                    opacity: interpolate(frame - resultPopFrame, [0, 8, 45, 60], [0, 0.85, 0.75, 0], {
                      extrapolateLeft: 'clamp',
                      extrapolateRight: 'clamp',
                    }),
                    pointerEvents: 'none',
                  }}
                />
              ) : null}
              {isResultActive ? result : '?'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
