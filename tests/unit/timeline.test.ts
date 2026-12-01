import {describe, expect, it} from 'vitest';
import {buildTimeline} from '../../src/engine/timeline/timeline.mjs';

describe('timeline engine', () => {
  it('subtracts transition overlaps exactly once', () => {
    const result = buildTimeline([
      {id: 'one', durationInFrames: 100, transitionToNextFrames: 10},
      {id: 'two', durationInFrames: 100, transitionToNextFrames: 10},
      {id: 'three', durationInFrames: 100},
    ]);
    expect(result.totalDurationInFrames).toBe(280);
    expect(result.scenes.map((scene) => scene.startFrame)).toEqual([0, 90, 180]);
  });

  it('rejects duplicate scene IDs', () => {
    expect(() => buildTimeline([{id: 'x', durationInFrames: 10}, {id: 'x', durationInFrames: 10}])).toThrow(/Duplicate scene id/);
  });

  it('rejects overlap longer than an adjacent scene', () => {
    expect(() => buildTimeline([{id: 'a', durationInFrames: 10, transitionToNextFrames: 11}, {id: 'b', durationInFrames: 10}])).toThrow(/longer than one of its adjacent scenes/);
  });
});
