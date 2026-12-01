import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {
  TransitionSeries,
  linearTiming,
  type TransitionPresentation,
  type TransitionPresentationComponentProps,
} from '@remotion/transitions';
import {buildTimeline} from '../engine/timeline/timeline.mjs';
import {SceneRenderer} from '../engine/rendering/SceneRenderer';
import {BrandBackground} from '../components/shared/BrandBackground';
import {PersistentShellContext} from '../components/shared/SceneFrame';
import {ProgressBar} from '../components/shared/ProgressBar';
import {brandColors, radii, typography} from '../systems/brand/tokens';
import {REELS_SAFE_AREA} from '../systems/layout/safe-area';
import type {VideoConfig, SceneConfig} from '../schemas/video.schema';

const FadeThroughBackgroundPresentation: React.FC<
  TransitionPresentationComponentProps<Record<string, unknown>>
> = ({children, presentationDirection, presentationProgress}) => {
  const isExiting = presentationDirection === 'exiting';
  const opacity = isExiting
    ? interpolate(presentationProgress, [0, 0.42], [1, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.out(Easing.cubic),
      })
    : interpolate(presentationProgress, [0.54, 1], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.inOut(Easing.cubic),
      });

  const translateY = isExiting
    ? interpolate(presentationProgress, [0, 0.42], [0, -14], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.out(Easing.cubic),
      })
    : interpolate(presentationProgress, [0.54, 1], [16, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.out(Easing.cubic),
      });

  const scale = isExiting
    ? interpolate(presentationProgress, [0, 0.42], [1, 0.986], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.out(Easing.cubic),
      })
    : interpolate(presentationProgress, [0.54, 1], [0.988, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.out(Easing.cubic),
      });

  return (
    <AbsoluteFill
      style={{
        opacity,
        transform: `translateY(${translateY}px) scale(${scale})`,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

function fadeThroughBackground(): TransitionPresentation<Record<string, unknown>> {
  return {
    component: FadeThroughBackgroundPresentation,
    props: {},
  };
}

function getSceneEyebrow(config: VideoConfig, scene: SceneConfig): string {
  switch (scene.type) {
    case 'explanation':
      return 'PEMBAHASAN';
    case 'cta':
      return 'BEDAH SKD';
    case 'example':
      return 'CONTOH';
    case 'key-takeaway':
      return 'RANGKUMAN';
    default:
      return config.category;
  }
}

export const TemplateTimeline: React.FC<{config: VideoConfig}> = ({config}) => {
  const frame = useCurrentFrame();
  const timeline = buildTimeline(config.scenes);
  const sceneCount = config.scenes.length;

  const sceneSwitchFrames = timeline.scenes.map((entry, idx) => {
    if (idx === 0) return 0;
    const prevScene = config.scenes[idx - 1];
    const overlap = prevScene.transitionType === 'fade' ? prevScene.transitionToNextFrames : 0;
    return entry.startFrame + Math.floor(overlap * 0.5);
  });

  let activeIndex = 0;
  for (let i = 0; i < sceneSwitchFrames.length; i += 1) {
    if (frame >= sceneSwitchFrames[i]) activeIndex = i;
  }

  const activeScene = config.scenes[activeIndex] ?? config.scenes[0];
  const activeSwitchFrame = sceneSwitchFrames[activeIndex] ?? 0;
  const activeEyebrow = activeScene ? getSceneEyebrow(config, activeScene) : config.category;

  let eyebrowOpacity = 1;
  for (let i = 1; i < sceneSwitchFrames.length; i += 1) {
    const prevEyebrow = getSceneEyebrow(config, config.scenes[i - 1]);
    const nextEyebrow = getSceneEyebrow(config, config.scenes[i]);
    if (prevEyebrow !== nextEyebrow) {
      const mid = sceneSwitchFrames[i];
      if (Math.abs(frame - mid) <= 4) {
        eyebrowOpacity = interpolate(frame, [mid - 4, mid, mid + 4], [1, 0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
      }
    }
  }

  const children: React.ReactNode[] = [];
  for (const entry of timeline.scenes) {
    const scene = config.scenes[entry.index];
    children.push(
      <TransitionSeries.Sequence key={`sequence-${scene.id}`} durationInFrames={scene.durationInFrames}>
        <SceneRenderer config={config} scene={scene} sceneIndex={entry.index} sceneCount={sceneCount} />
      </TransitionSeries.Sequence>,
    );
    if (scene.transitionToNextFrames > 0 && scene.transitionType === 'fade') {
      children.push(
        <TransitionSeries.Transition
          key={`transition-${scene.id}`}
          presentation={fadeThroughBackground()}
          timing={linearTiming({durationInFrames: scene.transitionToNextFrames})}
        />,
      );
    }
  }

  return (
    <AbsoluteFill style={{backgroundColor: '#030D20', fontFamily: typography.family, color: brandColors.white}}>
      <BrandBackground />
      <PersistentShellContext.Provider value={true}>
        <TransitionSeries>{children}</TransitionSeries>
      </PersistentShellContext.Provider>
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          padding: `${REELS_SAFE_AREA.top}px ${REELS_SAFE_AREA.right}px ${REELS_SAFE_AREA.bottom + 70}px ${REELS_SAFE_AREA.left}px`,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', minHeight: 58}}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 12,
              padding: '10px 22px',
              borderRadius: radii.pill,
              background: 'rgba(12, 34, 72, 0.72)',
              border: '1px solid rgba(35, 205, 194, 0.35)',
              fontSize: 25,
              fontWeight: 900,
              letterSpacing: 2.5,
            }}
          >
            <span
              style={{
                width: 14,
                height: 14,
                borderRadius: '50%',
                background: brandColors.turquoise,
                boxShadow: '0 0 12px rgba(35, 205, 194, 0.7)',
              }}
            />
            <span>
              <span style={{color: brandColors.turquoise}}>BEDAH</span>
              <span style={{color: brandColors.white}}>SKD</span>
            </span>
          </div>
          {activeEyebrow ? (
            <div
              style={{
                padding: '10px 22px',
                borderRadius: radii.pill,
                background: 'rgba(255, 208, 92, 0.1)',
                border: '1px solid rgba(255, 208, 92, 0.4)',
                fontSize: 21,
                fontWeight: 800,
                letterSpacing: 2,
                color: brandColors.gold,
                opacity: eyebrowOpacity,
              }}
            >
              {activeEyebrow.toUpperCase()}
            </div>
          ) : null}
        </div>
        {config.brand.progressBar ? (
          <div style={{marginTop: 22}}>
            <ProgressBar
              progress={(activeIndex + 1) / Math.max(1, sceneCount)}
              previousProgress={activeIndex / Math.max(1, sceneCount)}
              frameOverride={Math.max(0, frame - activeSwitchFrame)}
            />
          </div>
        ) : null}
        <div
          style={{
            position: 'absolute',
            left: REELS_SAFE_AREA.left,
            bottom: REELS_SAFE_AREA.bottom - 2,
            color: 'rgba(255, 255, 255, 0.45)',
            fontSize: 18,
            fontWeight: 700,
            letterSpacing: 2.2,
          }}
        >
          BELAJAR • PAHAMI • LATIHAN
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
