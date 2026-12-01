import React, {useContext} from 'react';
import {AbsoluteFill} from 'remotion';
import {BrandBackground} from './BrandBackground';
import {BrandMascot} from './BrandMascot';
import type {MascotActingCue, MascotReaction} from '../../systems/motion/presets';
import {ProgressBar} from './ProgressBar';
import {brandColors, radii, typography} from '../../systems/brand/tokens';
import {REELS_SAFE_AREA} from '../../systems/layout/safe-area';

export const PersistentShellContext = React.createContext(false);

export interface SceneFrameProps extends React.PropsWithChildren {
  title?: string;
  eyebrow?: string;
  showMascot?: boolean;
  mascotReaction?: MascotReaction;
  mascotCues?: MascotActingCue[];
  progress?: number;
  previousProgress?: number;
  showProgress?: boolean;
}

export const SceneFrame: React.FC<SceneFrameProps> = ({
  children,
  title,
  eyebrow,
  showMascot = false,
  mascotReaction = 'idle',
  mascotCues,
  progress,
  previousProgress,
  showProgress = false,
}) => {
  const hasPersistentShell = useContext(PersistentShellContext);
  const headerPlaceholderHeight = 58 + (showProgress && progress !== undefined ? 33 : 0);

  return (
    <AbsoluteFill style={{fontFamily: typography.family, color: brandColors.white}}>
      {!hasPersistentShell ? <BrandBackground /> : null}
      <AbsoluteFill
        style={{
          padding: `${REELS_SAFE_AREA.top}px ${REELS_SAFE_AREA.right}px ${REELS_SAFE_AREA.bottom + 70}px ${REELS_SAFE_AREA.left}px`,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {hasPersistentShell ? (
          <div style={{height: headerPlaceholderHeight, flexShrink: 0}} />
        ) : (
          <>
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
              {eyebrow ? (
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
                  }}
                >
                  {eyebrow.toUpperCase()}
                </div>
              ) : null}
            </div>
            {showProgress && progress !== undefined ? (
              <div style={{marginTop: 22}}>
                <ProgressBar progress={progress} previousProgress={previousProgress} />
              </div>
            ) : null}
          </>
        )}
        {title ? (
          <div
            style={{
              marginTop: 44,
              paddingRight: showMascot ? 225 : 0,
              fontSize: 52,
              fontWeight: 900,
              lineHeight: 1.08,
              letterSpacing: -1,
            }}
          >
            {title}
          </div>
        ) : null}
        <div
          style={{
            position: 'relative',
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            paddingTop: 24,
            paddingBottom: 16,
          }}
        >
          {children}
        </div>
        {showMascot ? (
          <BrandMascot
            size={205}
            reaction={mascotReaction}
            cues={mascotCues}
            glow
            entrance
            style={{
              position: 'absolute',
              right: REELS_SAFE_AREA.right,
              top: 256,
            }}
          />
        ) : null}
        {!hasPersistentShell ? (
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
        ) : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
