import {describe, expect, it} from 'vitest';
import {
  MASCOT_BEHAVIOR_CONFIGS,
  evaluateMascotActing,
  resolveCanonicalBehavior,
  type CanonicalMascotBehavior,
} from '../../src/systems/motion/mascot-acting';

const REQUIRED_BEHAVIORS: CanonicalMascotBehavior[] = [
  'idle',
  'curious',
  'observing',
  'thinking',
  'explaining',
  'celebrating',
  'guiding',
];

describe('mascot acting system', () => {
  it('defines deterministic configurations for all seven semantic behaviors', () => {
    expect(Object.keys(MASCOT_BEHAVIOR_CONFIGS).sort()).toEqual([...REQUIRED_BEHAVIORS].sort());
  });

  it('maps legacy reactions cleanly onto canonical semantic behaviors', () => {
    expect(resolveCanonicalBehavior('excited')).toBe('celebrating');
    expect(resolveCanonicalBehavior('correct')).toBe('celebrating');
    expect(resolveCanonicalBehavior('pointing')).toBe('guiding');
    expect(resolveCanonicalBehavior('encouraging')).toBe('guiding');
  });

  it('activates event cues at scheduled beats and settles back to idle for resting states', () => {
    const cues = [{atFrame: 30, durationFrames: 40}];
    const before = evaluateMascotActing({frame: 10, fps: 30, reaction: 'celebrating', cues});
    const peak = evaluateMascotActing({frame: 41, fps: 30, reaction: 'celebrating', cues});
    const settled = evaluateMascotActing({frame: 140, fps: 30, reaction: 'celebrating', cues});

    expect(before.activeBeatIntensity).toBe(0);
    expect(peak.activeBeatIntensity).toBeGreaterThan(0.8);
    expect(peak.scale).toBeGreaterThan(1.03);
    expect(settled.activeBeatIntensity).toBe(0);
    expect(settled.scale).toBe(1);
    expect(Math.abs(settled.translateY)).toBeLessThanOrEqual(MASCOT_BEHAVIOR_CONFIGS.idle.restFloatPx + 0.01);
  });
});
