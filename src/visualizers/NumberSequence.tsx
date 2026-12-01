import React from 'react';
import {Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {brandColors, fontWeights, radii} from '../systems/brand/tokens';
import {FocusCue} from '../components/shared/FocusCue';
import {drawPathProgress, numberTransformStyle, pulseValue, staggerRevealStyle} from '../systems/motion/presets';

export interface NumberSequenceVisualizerProps {
  numbers: number[];
  differences?: number[];
  showDifferences?: boolean;
  nextDifference?: number;
  result?: number;
  mode?: 'question' | 'explanation';
  sceneDurationFrames?: number;
}

export const NumberSequenceVisualizer: React.FC<NumberSequenceVisualizerProps> = ({
  numbers,
  differences = [],
  showDifferences = false,
  nextDifference,
  result,
  mode = 'question',
  sceneDurationFrames = 459,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const totalNodes = numbers.length + 1;
  const gap = totalNodes <= 6 ? 28 : 16;
  const maxTrackWidth = 900;
  const cardSize = Math.min(124, Math.floor((maxTrackWidth - (totalNodes - 1) * gap) / totalNodes));
  const pitch = cardSize + gap;
  const trackWidth = totalNodes * cardSize + (totalNodes - 1) * gap;

  // Timing scale for explanation mode relative to a 459-frame scene.
  const s = Math.max(0.45, sceneDurationFrames / 459);

  // Stage timing in question mode vs explanation mode.
  const nodeInterval = mode === 'question' ? 14 : Math.max(4, Math.round(6 * s));
  const nodeBaseDelay = mode === 'question' ? 4 : 0;

  // Active highlight sweeps across numbers in question mode, then settles on '?'.
  const questionFocusIndex =
    mode === 'question'
      ? Math.min(numbers.length, Math.floor(Math.max(0, frame - nodeBaseDelay) / nodeInterval))
      : -1;

  // Explanation stage markers.
  const diffStart = Math.round(42 * s);
  const diffInterval = Math.round(27 * s);
  const unknownDiffFrame = diffStart + differences.length * diffInterval;
  const nextDiffRevealFrame = Math.round(268 * s);
  const calcStartFrame = Math.round(295 * s);
  const resultTransformFrame = Math.round(340 * s);

  const isNextDiffResolved =
    mode === 'explanation' && nextDifference !== undefined && frame >= nextDiffRevealFrame;
  const isResultRevealed =
    mode === 'explanation' && result !== undefined && frame >= resultTransformFrame;

  const targetTransform = isResultRevealed
    ? numberTransformStyle(frame, fps, resultTransformFrame)
    : null;
  const targetRevealFinishFrame = nodeBaseDelay + numbers.length * nodeInterval;
  const questionMarkSettle =
    mode === 'question'
      ? interpolate(frame, [targetRevealFinishFrame + 48, targetRevealFinishFrame + 72], [1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 0;
  const questionMarkPulse = 1 + (pulseValue(frame, fps, 3.6, 0.96, 1.03) - 1) * questionMarkSettle;
  const targetBaseReveal = staggerRevealStyle(frame, numbers.length, nodeInterval, 14, nodeBaseDelay, 16);
  const targetMotionStyle =
    isResultRevealed && targetTransform
      ? {opacity: targetTransform.opacity, transform: targetTransform.transform}
      : !isResultRevealed && mode === 'question' && questionFocusIndex >= numbers.length
        ? {opacity: targetBaseReveal.opacity, transform: `scale(${questionMarkPulse.toFixed(4)})`}
        : targetBaseReveal;

  // Dynamic coordinate computation for synchronized FocusCue overlays (never obscuring numerals).
  const arcBadgeY = cardSize + 6 + 57;
  const diffMidX = (idx: number) => (idx * pitch + cardSize * 0.72 + (idx + 1) * pitch + cardSize * 0.28) / 2;

  let focusCueConfig: {
    visible: boolean;
    x: number;
    y: number;
    width: number;
    height: number;
    shape: 'lens' | 'ring';
    tone: 'cyan' | 'gold';
    triggerFrame: number;
    showHandleTick: boolean;
    opacityMultiplier?: number;
  } = {
    visible: false,
    x: 0,
    y: 0,
    width: cardSize + 18,
    height: cardSize + 18,
    shape: 'ring',
    tone: 'cyan',
    triggerFrame: 0,
    showHandleTick: false,
    opacityMultiplier: 1,
  };

  if (mode === 'question' && frame >= nodeBaseDelay) {
    const isTarget = questionFocusIndex >= numbers.length;
    const prevIdx = Math.max(0, questionFocusIndex - 1);
    const currX = questionFocusIndex * pitch + cardSize / 2;
    const prevX = prevIdx * pitch + cardSize / 2;
    const stepStart = nodeBaseDelay + questionFocusIndex * nodeInterval;
    const x = interpolate(frame - stepStart, [0, 8], [prevX, currX], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });
    const questionCueSettle = isTarget
      ? interpolate(frame, [stepStart + 50, stepStart + 76], [1, 0.26], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.out(Easing.quad),
        })
      : 1;
    focusCueConfig = {
      visible: true,
      x,
      y: cardSize / 2,
      width: isTarget ? cardSize + 24 : cardSize + 18,
      height: isTarget ? cardSize + 24 : cardSize + 18,
      shape: isTarget ? 'lens' : 'ring',
      tone: isTarget ? 'gold' : 'cyan',
      triggerFrame: stepStart,
      showHandleTick: isTarget,
      opacityMultiplier: questionCueSettle,
    };
  } else if (mode === 'explanation' && showDifferences && differences.length > 0 && frame >= diffStart) {
    const lastDiffIdx = differences.length;
    if (frame < unknownDiffFrame) {
      const idx = Math.min(lastDiffIdx - 1, Math.floor((frame - diffStart) / diffInterval));
      const stepStart = diffStart + idx * diffInterval;
      const fromX = idx === 0 ? diffMidX(0) : diffMidX(idx - 1);
      const toX = diffMidX(idx);
      const x = interpolate(frame - stepStart, [0, 9], [fromX, toX], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.out(Easing.cubic),
      });
      focusCueConfig = {
        visible: true,
        x,
        y: arcBadgeY,
        width: 90,
        height: 58,
        shape: 'lens',
        tone: 'cyan',
        triggerFrame: stepStart,
        showHandleTick: true,
      };
    } else if (frame < resultTransformFrame) {
      const fromX = diffMidX(Math.max(0, lastDiffIdx - 1));
      const toX = diffMidX(lastDiffIdx);
      const x = interpolate(frame - unknownDiffFrame, [0, 10], [fromX, toX], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.out(Easing.cubic),
      });
      focusCueConfig = {
        visible: true,
        x,
        y: arcBadgeY,
        width: isNextDiffResolved ? 96 : 88,
        height: isNextDiffResolved ? 62 : 56,
        shape: 'lens',
        tone: isNextDiffResolved ? 'gold' : 'cyan',
        triggerFrame: isNextDiffResolved ? nextDiffRevealFrame : unknownDiffFrame,
        showHandleTick: true,
      };
    } else if (result !== undefined && frame < resultTransformFrame + 72) {
      const fromX = diffMidX(lastDiffIdx);
      const toX = numbers.length * pitch + cardSize / 2;
      const x = interpolate(frame - resultTransformFrame, [0, 12], [fromX, toX], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.out(Easing.cubic),
      });
      const y = interpolate(frame - resultTransformFrame, [0, 12], [arcBadgeY, cardSize / 2], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.out(Easing.cubic),
      });
      const sizeW = interpolate(frame - resultTransformFrame, [0, 12], [96, cardSize + 20], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      const resultFade = interpolate(frame, [resultTransformFrame + 48, resultTransformFrame + 72], [1, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      focusCueConfig = {
        visible: true,
        x,
        y,
        width: sizeW,
        height: sizeW,
        shape: 'ring',
        tone: 'gold',
        triggerFrame: resultTransformFrame,
        showHandleTick: false,
        opacityMultiplier: resultFade,
      };
    }
  }

  return (
    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%'}}>
      <div style={{position: 'relative', width: trackWidth}}>
        <FocusCue
          visible={focusCueConfig.visible}
          x={focusCueConfig.x}
          y={focusCueConfig.y}
          width={focusCueConfig.width}
          height={focusCueConfig.height}
          shape={focusCueConfig.shape}
          tone={focusCueConfig.tone}
          triggerFrame={focusCueConfig.triggerFrame}
          borderRadius={radii.md + 4}
          showHandleTick={focusCueConfig.showHandleTick}
          opacityMultiplier={focusCueConfig.opacityMultiplier}
          zIndex={5}
        />
        {/* Top row: sequence cards + directional arrows */}
        <div style={{display: 'flex', alignItems: 'center', gap}}>
          {numbers.map((number, index) => {
            const reveal = staggerRevealStyle(frame, index, nodeInterval, 14, nodeBaseDelay, 16);
            const isActiveInQuestion = mode === 'question' && questionFocusIndex === index;
            const pairLeftActive =
              mode === 'explanation' &&
              showDifferences &&
              index < differences.length &&
              frame >= diffStart + index * diffInterval &&
              frame < diffStart + (index + 1) * diffInterval;
            const pairRightActive =
              mode === 'explanation' &&
              showDifferences &&
              index > 0 &&
              index - 1 < differences.length &&
              frame >= diffStart + (index - 1) * diffInterval &&
              frame < diffStart + index * diffInterval;
            const isLastInCalc =
              mode === 'explanation' &&
              index === numbers.length - 1 &&
              frame >= calcStartFrame &&
              frame < resultTransformFrame + 30;

            const highlighted = isActiveInQuestion || pairLeftActive || pairRightActive || isLastInCalc;
            const borderColor = isLastInCalc
              ? brandColors.gold
              : highlighted
                ? brandColors.turquoise
                : index === numbers.length - 1 && mode === 'question' && questionFocusIndex >= numbers.length
                  ? 'rgba(35, 205, 194, 0.55)'
                  : 'rgba(255, 255, 255, 0.16)';

            return (
              <React.Fragment key={`${number}-${index}`}>
                <div
                  style={{
                    ...reveal,
                    position: 'relative',
                    width: cardSize,
                    height: cardSize,
                    borderRadius: radii.md,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: isLastInCalc
                      ? 'rgba(255, 208, 92, 0.14)'
                      : highlighted
                        ? 'rgba(35, 205, 194, 0.16)'
                        : 'rgba(255, 255, 255, 0.08)',
                    border: `2px solid ${borderColor}`,
                    boxShadow: highlighted ? '0 10px 28px rgba(35, 205, 194, 0.22)' : 'none',
                    color: brandColors.white,
                    fontSize: cardSize >= 120 ? 50 : 44,
                    fontWeight: fontWeights.math,
                    fontVariantNumeric: 'tabular-nums',
                    flexShrink: 0,
                  }}
                >
                  {number}
                </div>
                {/* Directional connector arrow between adjacent numbers */}
                <div
                  style={{
                    width: gap,
                    marginLeft: -gap,
                    marginRight: -gap,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: staggerRevealStyle(frame, index + 1, nodeInterval, 10, nodeBaseDelay - 2, 0).opacity,
                    color:
                      highlighted || pairLeftActive
                        ? brandColors.turquoise
                        : 'rgba(255, 255, 255, 0.45)',
                    fontSize: 18,
                    fontWeight: 800,
                    pointerEvents: 'none',
                    zIndex: 2,
                  }}
                >
                  →
                </div>
              </React.Fragment>
            );
          })}

          {/* Final node: '?' morphing into result in explanation stage 4/5 */}
          <div
            style={{
              ...targetMotionStyle,
              width: cardSize,
              height: cardSize,
              borderRadius: radii.md,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: isResultRevealed
                ? `linear-gradient(145deg, ${brandColors.turquoise}, ${brandColors.blue})`
                : 'rgba(255, 208, 92, 0.08)',
              border: isResultRevealed
                ? '2px solid rgba(255, 255, 255, 0.55)'
                : `3px dashed ${brandColors.gold}`,
              boxShadow: isResultRevealed
                ? '0 16px 40px rgba(35, 205, 194, 0.36)'
                : questionFocusIndex >= numbers.length
                  ? '0 0 24px rgba(255, 208, 92, 0.24)'
                  : 'none',
              color: isResultRevealed ? brandColors.navy : brandColors.gold,
              fontSize: cardSize >= 120 ? 52 : 46,
              fontWeight: fontWeights.math,
              fontVariantNumeric: 'tabular-nums',
              flexShrink: 0,
            }}
          >
            {isResultRevealed ? String(result) : '?'}
          </div>
        </div>

        {/* Stage 2 & 3 SVG Difference Arcs + Badges (Explanation Mode) */}
        {mode === 'explanation' && showDifferences && differences.length > 0 ? (
          <div style={{position: 'relative', width: trackWidth, height: 102, marginTop: 6}}>
            <svg width={trackWidth} height={102} style={{display: 'block', overflow: 'visible'}}>
              {differences.map((_, index) => {
                const startX = index * pitch + cardSize * 0.72;
                const endX = (index + 1) * pitch + cardSize * 0.28;
                const midX = (startX + endX) / 2;
                const arcStart = diffStart + index * diffInterval;
                const progress = drawPathProgress(frame, arcStart, Math.round(18 * s));
                const pathLen = 190;
                const isActive =
                  frame >= arcStart && frame < arcStart + diffInterval;
                const strokeColor = isActive ? brandColors.gold : brandColors.turquoise;

                return (
                  <g key={`arc-${index}`} opacity={progress > 0 ? 1 : 0}>
                    <path
                      d={`M ${startX} 4 Q ${midX} 60 ${endX} 10`}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={isActive ? 3.5 : 2.6}
                      strokeLinecap="round"
                      strokeDasharray={pathLen}
                      strokeDashoffset={pathLen * (1 - progress)}
                    />
                    {progress > 0.85 ? (
                      <polygon
                        points={`${endX},4 ${endX - 7},16 ${endX + 4},14`}
                        fill={strokeColor}
                        opacity={interpolate(progress, [0.85, 1], [0, 1], {
                          extrapolateLeft: 'clamp',
                          extrapolateRight: 'clamp',
                        })}
                      />
                    ) : null}
                  </g>
                );
              })}

              {/* Final bridge: last number -> '?' / result */}
              {nextDifference !== undefined ? (
                (() => {
                  const lastIdx = differences.length;
                  const startX = lastIdx * pitch + cardSize * 0.72;
                  const endX = (lastIdx + 1) * pitch + cardSize * 0.28;
                  const midX = (startX + endX) / 2;
                  const progress = drawPathProgress(frame, unknownDiffFrame, Math.round(18 * s));
                  const pathLen = 190;
                  const strokeColor = isNextDiffResolved
                    ? brandColors.gold
                    : 'rgba(255, 208, 92, 0.72)';

                  return (
                    <g opacity={progress > 0 ? 1 : 0}>
                      <path
                        d={`M ${startX} 4 Q ${midX} 60 ${endX} 10`}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={isNextDiffResolved ? 3.6 : 2.6}
                        strokeDasharray={isNextDiffResolved ? `${pathLen}` : '7 6'}
                        strokeDashoffset={isNextDiffResolved ? pathLen * (1 - progress) : 0}
                      />
                      {progress > 0.85 ? (
                        <polygon points={`${endX},4 ${endX - 7},16 ${endX + 4},14`} fill={strokeColor} />
                      ) : null}
                    </g>
                  );
                })()
              ) : null}
            </svg>

            {/* Difference badges anchored directly on each SVG arc midpoint */}
            {differences.map((difference, index) => {
              const startX = index * pitch + cardSize * 0.72;
              const endX = (index + 1) * pitch + cardSize * 0.28;
              const midX = (startX + endX) / 2;
              const badgeFrame = diffStart + index * diffInterval + Math.round(6 * s);
              const badgeOpacity = interpolate(frame - badgeFrame, [0, 10], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              });
              const isActive =
                frame >= diffStart + index * diffInterval &&
                frame < diffStart + (index + 1) * diffInterval;
              const label = difference >= 0 ? `+${difference}` : String(difference);

              return (
                <div
                  key={`diff-badge-${index}`}
                  style={{
                    position: 'absolute',
                    left: midX,
                    top: 34,
                    transform: `translateX(-50%) scale(${isActive ? 1.08 : 1})`,
                    opacity: badgeOpacity,
                    padding: '6px 16px',
                    borderRadius: radii.pill,
                    background: isActive ? brandColors.turquoise : 'rgba(11, 31, 66, 0.96)',
                    border: `2px solid ${isActive ? brandColors.white : brandColors.turquoise}`,
                    color: isActive ? brandColors.navy : brandColors.turquoise,
                    fontSize: 27,
                    fontWeight: fontWeights.math,
                    fontVariantNumeric: 'tabular-nums',
                    boxShadow: isActive ? '0 8px 22px rgba(35, 205, 194, 0.35)' : '0 4px 12px rgba(0,0,0,0.35)',
                  }}
                >
                  {label}
                </div>
              );
            })}

            {/* Final difference pill: '+?' morphing into '+11' in Stage 3 */}
            {nextDifference !== undefined ? (
              (() => {
                const lastIdx = differences.length;
                const startX = lastIdx * pitch + cardSize * 0.72;
                const endX = (lastIdx + 1) * pitch + cardSize * 0.28;
                const midX = (startX + endX) / 2;
                const unknownOpacity = interpolate(frame - unknownDiffFrame, [0, 12], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                });
                const resolvedAnim = isNextDiffResolved
                  ? numberTransformStyle(frame, fps, nextDiffRevealFrame)
                  : null;
                const nextLabel = nextDifference >= 0 ? `+${nextDifference}` : String(nextDifference);

                return (
                  <div
                    style={{
                      position: 'absolute',
                      left: midX,
                      top: 34,
                      transform: resolvedAnim
                        ? `translateX(-50%) ${resolvedAnim.transform}`
                        : 'translateX(-50%)',
                      opacity: resolvedAnim ? resolvedAnim.opacity : unknownOpacity,
                      padding: '6px 16px',
                      borderRadius: radii.pill,
                      background: isNextDiffResolved ? brandColors.gold : 'rgba(11, 31, 66, 0.96)',
                      border: `2px solid ${brandColors.gold}`,
                      color: isNextDiffResolved ? brandColors.navy : brandColors.gold,
                      fontSize: 27,
                      fontWeight: fontWeights.math,
                      fontVariantNumeric: 'tabular-nums',
                      boxShadow: isNextDiffResolved ? '0 8px 24px rgba(255, 208, 92, 0.4)' : 'none',
                    }}
                  >
                    {isNextDiffResolved ? nextLabel : '+?'}
                  </div>
                );
              })()
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
};
