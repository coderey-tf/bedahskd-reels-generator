import {Easing, interpolate} from 'remotion';

export type CanonicalMascotBehavior =
  | 'idle'
  | 'curious'
  | 'observing'
  | 'thinking'
  | 'explaining'
  | 'celebrating'
  | 'guiding';

export type MascotBehavior = CanonicalMascotBehavior | 'encouraging';

export type MascotReaction = MascotBehavior | 'excited' | 'pointing' | 'correct';

export interface MascotActingCue {
  /** Frame inside the active scene at which this beat fires. */
  atFrame: number;
  /** Optional custom window for the beat impulse and settle (defaults to behavior config). */
  durationFrames?: number;
  /** Horizontal nudge impulse in px at the beat peak (negative moves left toward visual content). */
  offsetX?: number;
  /** Vertical impulse in px at the beat peak (negative lifts upward). */
  offsetY?: number;
  /** Whole-character rotational tilt delta in degrees at the beat peak. */
  tiltDeg?: number;
  /** Proportional scale boost at the beat peak (kept restrained to preserve asset integrity). */
  scaleBoost?: number;
  /** Optical magnifying-glass glow intensity (0..1) during this beat. */
  lensGlow?: number;
  /** Backdrop aura emphasis delta (0..1) during this beat. */
  auraBoost?: number;
}

export interface MascotBehaviorConfig {
  id: CanonicalMascotBehavior;
  /** Gentle resting float amplitude (px) between beats. */
  restFloatPx: number;
  /** Gentle resting tilt oscillation amplitude (deg). */
  restTiltDeg: number;
  /** Slow breathing frequency multiplier (cycles ~3.6-5.2s). */
  restRate: number;
  /** Baseline directional poise offset / tilt matching character intent. */
  baseOffsetX: number;
  baseOffsetY: number;
  baseTiltDeg: number;
  baseLensGlow: number;
  /** Default cue impulse settings when a scene triggers an acting beat without overrides. */
  defaultBeatDuration: number;
  defaultBeatOffsetX: number;
  defaultBeatOffsetY: number;
  defaultBeatTiltDeg: number;
  defaultBeatScaleBoost: number;
  defaultBeatLensGlow: number;
  defaultBeatAuraBoost: number;
  /** Whether resting breath decays to quiet idle after final acting beat settles (great for thinking/celebrating). */
  settleToIdleAfterBeats: boolean;
}

export const MASCOT_BEHAVIOR_CONFIGS: Record<CanonicalMascotBehavior, MascotBehaviorConfig> = {
  idle: {
    id: 'idle',
    restFloatPx: 2.0,
    restTiltDeg: 0.45,
    restRate: 1.15,
    baseOffsetX: 0,
    baseOffsetY: 0,
    baseTiltDeg: -0.4,
    baseLensGlow: 0.08,
    defaultBeatDuration: 28,
    defaultBeatOffsetX: 0,
    defaultBeatOffsetY: -3,
    defaultBeatTiltDeg: -1.0,
    defaultBeatScaleBoost: 0.018,
    defaultBeatLensGlow: 0.25,
    defaultBeatAuraBoost: 0.12,
    settleToIdleAfterBeats: true,
  },
  curious: {
    id: 'curious',
    restFloatPx: 2.8,
    restTiltDeg: 0.7,
    restRate: 1.35,
    baseOffsetX: -2,
    baseOffsetY: 0,
    baseTiltDeg: -2.4,
    baseLensGlow: 0.2,
    defaultBeatDuration: 36,
    defaultBeatOffsetX: -5,
    defaultBeatOffsetY: -3,
    defaultBeatTiltDeg: -1.8,
    defaultBeatScaleBoost: 0.032,
    defaultBeatLensGlow: 0.72,
    defaultBeatAuraBoost: 0.28,
    settleToIdleAfterBeats: false,
  },
  observing: {
    id: 'observing',
    restFloatPx: 2.2,
    restTiltDeg: 0.55,
    restRate: 1.25,
    baseOffsetX: -4,
    baseOffsetY: -2,
    baseTiltDeg: -1.9,
    baseLensGlow: 0.26,
    defaultBeatDuration: 34,
    defaultBeatOffsetX: -6,
    defaultBeatOffsetY: -3,
    defaultBeatTiltDeg: -1.4,
    defaultBeatScaleBoost: 0.032,
    defaultBeatLensGlow: 0.85,
    defaultBeatAuraBoost: 0.34,
    settleToIdleAfterBeats: false,
  },
  thinking: {
    id: 'thinking',
    restFloatPx: 1.6,
    restTiltDeg: 0.35,
    restRate: 0.95,
    baseOffsetX: -1.5,
    baseOffsetY: 0,
    baseTiltDeg: -1.3,
    baseLensGlow: 0.12,
    defaultBeatDuration: 42,
    defaultBeatOffsetX: -3,
    defaultBeatOffsetY: -2,
    defaultBeatTiltDeg: -1.7,
    defaultBeatScaleBoost: 0.02,
    defaultBeatLensGlow: 0.42,
    defaultBeatAuraBoost: 0.18,
    settleToIdleAfterBeats: true,
  },
  explaining: {
    id: 'explaining',
    restFloatPx: 2.2,
    restTiltDeg: 0.55,
    restRate: 1.28,
    baseOffsetX: -4.5,
    baseOffsetY: 0,
    baseTiltDeg: -1.8,
    baseLensGlow: 0.24,
    defaultBeatDuration: 28,
    defaultBeatOffsetX: -6.5,
    defaultBeatOffsetY: -3.5,
    defaultBeatTiltDeg: -1.4,
    defaultBeatScaleBoost: 0.026,
    defaultBeatLensGlow: 0.68,
    defaultBeatAuraBoost: 0.28,
    settleToIdleAfterBeats: false,
  },
  celebrating: {
    id: 'celebrating',
    restFloatPx: 1.8,
    restTiltDeg: 0.4,
    restRate: 1.1,
    baseOffsetX: 0,
    baseOffsetY: 0,
    baseTiltDeg: -0.6,
    baseLensGlow: 0.16,
    defaultBeatDuration: 42,
    defaultBeatOffsetX: -2,
    defaultBeatOffsetY: -10,
    defaultBeatTiltDeg: 2.1,
    defaultBeatScaleBoost: 0.044,
    defaultBeatLensGlow: 0.82,
    defaultBeatAuraBoost: 0.48,
    settleToIdleAfterBeats: true,
  },
  guiding: {
    id: 'guiding',
    restFloatPx: 2.1,
    restTiltDeg: 0.5,
    restRate: 1.18,
    baseOffsetX: -3,
    baseOffsetY: 0,
    baseTiltDeg: -1.7,
    baseLensGlow: 0.16,
    defaultBeatDuration: 40,
    defaultBeatOffsetX: -7,
    defaultBeatOffsetY: -2,
    defaultBeatTiltDeg: -1.6,
    defaultBeatScaleBoost: 0.032,
    defaultBeatLensGlow: 0.55,
    defaultBeatAuraBoost: 0.28,
    settleToIdleAfterBeats: true,
  },
};

export function resolveCanonicalBehavior(reaction: MascotReaction): CanonicalMascotBehavior {
  if (reaction === 'excited' || reaction === 'correct' || reaction === 'celebrating') return 'celebrating';
  if (reaction === 'pointing' || reaction === 'encouraging' || reaction === 'guiding') return 'guiding';
  if (reaction === 'curious' || reaction === 'observing' || reaction === 'thinking' || reaction === 'explaining') {
    return reaction;
  }
  return 'idle';
}

function evaluateBeatEnvelope(localFrame: number, durationFrames: number): number {
  if (localFrame < 0 || localFrame > durationFrames) return 0;
  const peakFrame = Math.max(4, Math.round(durationFrames * 0.28));
  if (localFrame <= peakFrame) {
    return interpolate(localFrame, [0, peakFrame], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });
  }
  return interpolate(localFrame, [peakFrame, durationFrames], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.quad),
  });
}

export interface EvaluatedMascotActing {
  behavior: CanonicalMascotBehavior;
  translateX: number;
  translateY: number;
  rotateDeg: number;
  scale: number;
  lensGlow: number;
  auraBoost: number;
  activeBeatIntensity: number;
}

export function evaluateMascotActing(params: {
  frame: number;
  fps: number;
  reaction: MascotReaction;
  cues?: MascotActingCue[];
  reactionStartFrame?: number;
}): EvaluatedMascotActing {
  const safeFps = Math.max(1, params.fps);
  const frame = Math.max(0, params.frame);
  const t = frame / safeFps;
  const canonical = resolveCanonicalBehavior(params.reaction);
  const cfg = MASCOT_BEHAVIOR_CONFIGS[canonical];

  const cues: MascotActingCue[] =
    params.cues && params.cues.length > 0
      ? params.cues
      : canonical === 'celebrating' || canonical === 'guiding' || canonical === 'curious'
        ? [{atFrame: params.reactionStartFrame ?? 0}]
        : [];

  let beatX = 0;
  let beatY = 0;
  let beatTilt = 0;
  let beatScale = 0;
  let beatLens = 0;
  let beatAura = 0;
  let maxEnv = 0;
  let lastCueEnd = 0;

  for (const cue of cues) {
    const duration = Math.max(12, cue.durationFrames ?? cfg.defaultBeatDuration);
    lastCueEnd = Math.max(lastCueEnd, cue.atFrame + duration);
    const env = evaluateBeatEnvelope(frame - cue.atFrame, duration);
    if (env <= 0.001) continue;
    maxEnv = Math.max(maxEnv, env);
    beatX += (cue.offsetX ?? cfg.defaultBeatOffsetX) * env;
    beatY += (cue.offsetY ?? cfg.defaultBeatOffsetY) * env;
    beatTilt += (cue.tiltDeg ?? cfg.defaultBeatTiltDeg) * env;
    beatScale += (cue.scaleBoost ?? cfg.defaultBeatScaleBoost) * env;
    beatLens = Math.max(beatLens, (cue.lensGlow ?? cfg.defaultBeatLensGlow) * env);
    beatAura = Math.max(beatAura, (cue.auraBoost ?? cfg.defaultBeatAuraBoost) * env);
  }

  // After short intentional beats conclude on resting behaviors, settle smoothly into calm idle poise.
  const idleCfg = MASCOT_BEHAVIOR_CONFIGS.idle;
  const settleMix =
    cfg.settleToIdleAfterBeats && cues.length > 0 && lastCueEnd > 0
      ? interpolate(frame, [lastCueEnd - 6, lastCueEnd + 18], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.out(Easing.quad),
        })
      : 0;

  const restFloatAmp = cfg.restFloatPx * (1 - settleMix) + idleCfg.restFloatPx * settleMix;
  const restTiltAmp = cfg.restTiltDeg * (1 - settleMix) + idleCfg.restTiltDeg * settleMix;
  const restRate = cfg.restRate * (1 - settleMix) + idleCfg.restRate * settleMix;

  const restY = Math.sin(t * restRate) * restFloatAmp;
  const restTilt = Math.sin(t * restRate * 0.72) * restTiltAmp;
  const baseX = cfg.baseOffsetX * (1 - settleMix);
  const baseY = cfg.baseOffsetY * (1 - settleMix);
  const baseTilt = cfg.baseTiltDeg * (1 - settleMix) + idleCfg.baseTiltDeg * settleMix;
  const baseLens = cfg.baseLensGlow * (1 - settleMix) + idleCfg.baseLensGlow * settleMix;

  return {
    behavior: canonical,
    translateX: baseX + beatX,
    translateY: baseY + restY + beatY,
    rotateDeg: baseTilt + restTilt + beatTilt,
    scale: 1 + beatScale,
    lensGlow: Math.min(1, Math.max(baseLens, beatLens)),
    auraBoost: Math.min(1, beatAura),
    activeBeatIntensity: maxEnv,
  };
}
