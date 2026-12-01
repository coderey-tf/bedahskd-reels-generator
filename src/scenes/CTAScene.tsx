import React from 'react';
import {Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {SceneFrame} from '../components/shared/SceneFrame';
import {InfoCard} from '../components/shared/InfoCard';
import {DrawnLine} from '../components/shared/DrawnLine';
import {BrandMascot} from '../components/shared/BrandMascot';
import {FocusTether} from '../components/shared/FocusCue';
import {brandColors, fontWeights, radii} from '../systems/brand/tokens';
import {fadeUpStyle, popScale, staggerRevealStyle} from '../systems/motion/presets';
import {propString} from '../utils/scene-props';
import type {SceneRenderContext} from './scene-types';

export const CTAScene: React.FC<SceneRenderContext> = ({config, scene, sceneIndex, sceneCount}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const headline = propString(scene, 'headline', 'Belajar dan latihan bersama BedahSKD');
  const ctaLabel = propString(scene, 'ctaLabel', 'Mulai latihan sekarang');
  const offer = propString(scene, 'offer');
  const durationText = propString(scene, 'durationText');
  const benefit = propString(scene, 'benefit');
  const website = propString(scene, 'website', config.social.website ?? '');
  const instagram = propString(scene, 'instagram', config.social.instagram ?? '');
  const showMascot = config.brand.mascot;
  const showCategories = config.category === 'TIU' || config.category === 'TWK' || config.category === 'TKP';
  const configuredCategories = Array.isArray(scene.props?.categories)
    ? scene.props.categories.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    : undefined;
  const categoriesToRender = configuredCategories ?? (showCategories ? ['TWK', 'TIU', 'TKP'] : []);

  // Staged choreography: Headline (0) -> Offer (14) -> Info/Benefit (24..40) -> CTA button (44)
  // -> Button focus + Mascot lens guide cue (56..104) -> Calm static reading hold (110+).
  const ctaDelay = 44;
  const ctaPop = popScale(frame, fps, ctaDelay);
  const ctaOpacity = interpolate(frame - ctaDelay, [0, 12], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const ctaSheenPos = interpolate(frame, [60, 88], [-30, 135], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const ctaEmphasisGlow = interpolate(frame, [56, 68, 86, 102], [0, 1, 0.45, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const guideTetherOpacity = interpolate(frame, [56, 66, 90, 108], [0, 0.36, 0.3, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <SceneFrame
      eyebrow="BEDAH SKD"
      showMascot={false}
      showProgress={config.brand.progressBar}
      progress={(sceneIndex + 1) / sceneCount}
      previousProgress={sceneIndex / sceneCount}
    >
      <div style={{display: 'flex', flexDirection: 'column', gap: 22}}>
        <div style={{display: 'flex', flexDirection: 'column', gap: 12}}>
          <div style={{...fadeUpStyle(frame, 0, 18), fontSize: 66, lineHeight: 1.05, fontWeight: fontWeights.primaryHeadline}}>
            {headline}
          </div>
          <DrawnLine width={200} height={8} color={brandColors.turquoise} delay={6} duration={20} />
        </div>

        {offer ? (
          <InfoCard
            accent={brandColors.gold}
            style={{
              ...fadeUpStyle(frame, 14, 18),
              padding: '22px 28px',
              background: 'linear-gradient(135deg, rgba(16, 40, 82, 0.8), rgba(8, 22, 50, 0.88))',
              borderTopColor: 'rgba(255, 208, 92, 0.28)',
              borderRightColor: 'rgba(255, 208, 92, 0.28)',
              borderBottomColor: 'rgba(255, 208, 92, 0.28)',
            }}
          >
            <div style={{fontSize: 36, fontWeight: fontWeights.secondaryHeading, lineHeight: 1.22}}>{offer}</div>
          </InfoCard>
        ) : null}

        {durationText || categoriesToRender.length > 0 ? (
          <div style={{display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center'}}>
            {durationText ? (
              <div
                style={{
                  ...staggerRevealStyle(frame, 0, 4, 14, 24, 12),
                  padding: '9px 18px',
                  borderRadius: radii.pill,
                  background: 'rgba(255, 208, 92, 0.14)',
                  border: '1px solid rgba(255, 208, 92, 0.45)',
                  fontSize: 23,
                  fontWeight: fontWeights.highlight,
                  color: brandColors.gold,
                }}
              >
                {durationText}
              </div>
            ) : null}
            {categoriesToRender.map((category, index) => (
              <div
                key={`${category}-${index}`}
                style={{
                  ...staggerRevealStyle(frame, index + 1, 4, 14, 24, 12),
                  padding: '9px 18px',
                  borderRadius: radii.pill,
                  background: 'rgba(35, 205, 194, 0.14)',
                  border: '1px solid rgba(35, 205, 194, 0.36)',
                  fontSize: 23,
                  fontWeight: fontWeights.highlight,
                  color: brandColors.turquoise,
                }}
              >
                {category}
              </div>
            ))}
          </div>
        ) : null}

        <div
          style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 24,
            marginTop: 6,
          }}
        >
          {showMascot ? (
            <FocusTether
              fromX={832}
              fromY={71}
              toX={398}
              toY={156}
              width={936}
              height={350}
              tone="gold"
              opacity={guideTetherOpacity}
            />
          ) : null}
          <div style={{flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 18}}>
            {benefit ? (
              <div
                style={{
                  ...fadeUpStyle(frame, 34, 16),
                  padding: '16px 22px',
                  borderRadius: radii.md,
                  background: 'rgba(255, 255, 255, 0.055)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  borderLeft: `5px solid ${brandColors.turquoise}`,
                  fontSize: 28,
                  lineHeight: 1.35,
                  color: brandColors.softWhite,
                  fontWeight: fontWeights.body,
                }}
              >
                {benefit}
              </div>
            ) : null}

            <div
              style={{
                position: 'relative',
                overflow: 'hidden',
                opacity: ctaOpacity,
                transform: `scale(${(0.92 + ctaPop * 0.08 + ctaEmphasisGlow * 0.018).toFixed(4)})`,
                transformOrigin: 'left center',
                alignSelf: 'flex-start',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 14,
                fontSize: 36,
                fontWeight: fontWeights.primaryHeadline,
                color: brandColors.navy,
                background: 'linear-gradient(135deg, #FFD05C 0%, #FFB938 100%)',
                borderRadius: 20,
                padding: '22px 32px',
                boxShadow: `0 20px ${Math.round(48 + ctaEmphasisGlow * 14)}px rgba(255, 208, 92, ${(0.32 + ctaEmphasisGlow * 0.2).toFixed(2)})`,
              }}
            >
              {ctaSheenPos > -25 && ctaSheenPos < 130 ? (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: `linear-gradient(115deg, transparent ${ctaSheenPos - 20}%, rgba(255, 255, 255, 0.42) ${ctaSheenPos}%, transparent ${ctaSheenPos + 20}%)`,
                    pointerEvents: 'none',
                  }}
                />
              ) : null}
              <span style={{position: 'relative'}}>{ctaLabel}</span>
              <span style={{position: 'relative', fontSize: 32, lineHeight: 1}}>→</span>
            </div>

            {website || instagram ? (
              <div
                style={{
                  ...fadeUpStyle(frame, 48, 16),
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  paddingTop: 4,
                }}
              >
                {website ? (
                  <div style={{fontSize: 30, color: brandColors.turquoise, fontWeight: fontWeights.secondaryHeading, letterSpacing: 0.2}}>
                    {website}
                  </div>
                ) : null}
                {instagram ? (
                  <div style={{fontSize: 26, color: brandColors.softWhite, fontWeight: fontWeights.supporting}}>
                    {instagram}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          {showMascot ? (
            <BrandMascot
              size={350}
              behavior="guiding"
              cues={[
                {
                  atFrame: 56,
                  durationFrames: 42,
                  offsetX: -8,
                  offsetY: -2,
                  tiltDeg: -1.8,
                  scaleBoost: 0.03,
                  lensGlow: 0.68,
                  auraBoost: 0.26,
                },
              ]}
              lensAccent="gold"
              lensScanWindow={[56, 86]}
              lensPulseFrames={[60]}
              glow
              glowColor="rgba(35, 205, 194, 0.32)"
              entrance
              delay={18}
            />
          ) : null}
        </div>
      </div>
    </SceneFrame>
  );
};
