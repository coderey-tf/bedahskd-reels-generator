import type {CSSProperties} from 'react';
import {Easing, interpolate, spring} from 'remotion';
import {
  MASCOT_BEHAVIOR_CONFIGS,
  evaluateMascotActing,
  resolveCanonicalBehavior,
  type CanonicalMascotBehavior,
  type MascotActingCue,
  type MascotBehavior,
  type MascotBehaviorConfig,
  type MascotReaction,
} from './mascot-acting';

export {
  MASCOT_BEHAVIOR_CONFIGS,
  evaluateMascotActing,
  resolveCanonicalBehavior,
  type CanonicalMascotBehavior,
  type MascotActingCue,
  type MascotBehavior,
  type MascotBehaviorConfig,
  type MascotReaction,
};

export type MotionPresetName =
  | 'fade-up'
  | 'scale-pop'
  | 'stagger-reveal'
  | 'draw-line'
  | 'highlight-sweep'
  | 'number-transform'
  | 'count-up'
  | 'focus-transition'
  | 'mascot-entrance'
  | 'mascot-reaction'
  | 'scene-transition';

export function fadeUpStyle(frame: number, delay = 0, duration = 18, distance = 28): CSSProperties {
  const progress = interpolate(frame - delay, [0, duration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  return {opacity: progress, transform: `translateY(${(1 - progress) * distance}px)`};
}

export function popScale(frame: number, fps: number, delay = 0): number {
  return spring({
    frame: Math.max(0, frame - delay),
    fps,
    config: {damping: 16, stiffness: 170, mass: 0.75},
  });
}

export function scalePopStyle(frame: number, fps: number, delay = 0, startScale = 0.84): CSSProperties {
  const progress = popScale(frame, fps, delay);
  const opacity = interpolate(frame - delay, [0, 10], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const scale = startScale + progress * (1 - startScale);
  return {opacity, transform: `scale(${scale})`};
}

export function staggerProgress(frame: number, index: number, interval = 5, duration = 14, baseDelay = 0): number {
  return interpolate(frame - baseDelay - index * interval, [0, duration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
}

export function staggerRevealStyle(
  frame: number,
  index: number,
  interval = 6,
  duration = 16,
  baseDelay = 0,
  offsetY = 20,
): CSSProperties {
  const progress = staggerProgress(frame, index, interval, duration, baseDelay);
  return {
    opacity: progress,
    transform: `translateY(${(1 - progress) * offsetY}px) scale(${0.96 + progress * 0.04})`,
  };
}

export function countValue(frame: number, from: number, to: number, duration = 30, delay = 0): number {
  return Math.round(
    interpolate(frame - delay, [0, duration], [from, to], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    }),
  );
}

export function drawLineStyle(frame: number, delay = 0, duration = 24): CSSProperties {
  const progress = interpolate(frame - delay, [0, duration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  return {width: `${progress * 100}%`};
}

export function drawPathProgress(frame: number, delay = 0, duration = 22): number {
  return interpolate(frame - delay, [0, duration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
}

export function highlightSweepStyle(frame: number, delay = 0, duration = 20): CSSProperties {
  const progress = interpolate(frame - delay, [0, duration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  return {clipPath: `inset(0 ${100 - progress * 100}% 0 0)`};
}

export function numberTransformStyle(frame: number, fps: number, triggerFrame: number): {
  opacity: number;
  transform: string;
  emphasis: number;
} {
  const progress = popScale(frame, fps, triggerFrame);
  const opacity = interpolate(frame - triggerFrame, [0, 10], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const emphasis = interpolate(frame - triggerFrame, [0, 14, 34], [0, 1, 0.35], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const scale = 0.78 + progress * 0.22;
  const translateY = (1 - Math.min(1, progress)) * 12;
  return {
    opacity,
    transform: `translateY(${translateY}px) scale(${scale})`,
    emphasis,
  };
}

export function focusTransitionStyle(frame: number, delay = 0, duration = 18): CSSProperties {
  const progress = interpolate(frame - delay, [0, duration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  return {
    opacity: progress,
    transform: `scale(${0.97 + progress * 0.03})`,
    filter: `blur(${(1 - progress) * 4}px)`,
  };
}

export function slideInXStyle(frame: number, delay = 0, duration = 18, distance = 36): CSSProperties {
  const progress = interpolate(frame - delay, [0, duration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  return {opacity: progress, transform: `translateX(${(1 - progress) * distance}px)`};
}

export function pulseValue(frame: number, fps: number, speed = 2.2, min = 0.85, max = 1): number {
  const t = frame / Math.max(1, fps);
  const wave = (Math.sin(t * speed) + 1) / 2;
  return min + wave * (max - min);
}

export function mascotEntranceStyle(frame: number, fps: number, delay = 0): {
  opacity: number;
  scale: number;
  translateY: number;
} {
  const progress = popScale(frame, fps, delay);
  const opacity = interpolate(frame - delay, [0, 12], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.quad),
  });
  return {
    opacity,
    scale: 0.84 + progress * 0.16,
    translateY: (1 - Math.min(1, progress)) * 18,
  };
}

export function mascotReactionStyle(
  frame: number,
  fps: number,
  reaction: MascotReaction = 'idle',
  cues?: MascotActingCue[],
): CSSProperties {
  const acting = evaluateMascotActing({frame, fps, reaction, cues});
  return {
    transform: `translate(${acting.translateX.toFixed(2)}px, ${acting.translateY.toFixed(2)}px) rotate(${acting.rotateDeg.toFixed(2)}deg) scale(${acting.scale.toFixed(4)})`,
  };
}

export function sceneTransitionStyle(
  frame: number,
  durationInFrames: number,
  transitionOutFrames = 0,
): CSSProperties {
  const enter = interpolate(frame, [0, 12], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const exit =
    transitionOutFrames > 0
      ? interpolate(
          frame,
          [Math.max(0, durationInFrames - transitionOutFrames), durationInFrames],
          [1, 0.96],
          {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.cubic)},
        )
      : 1;
  return {
    transform: `scale(${(0.985 + enter * 0.015) * exit})`,
  };
}
