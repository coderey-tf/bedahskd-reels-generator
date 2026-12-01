import {describe, expect, it} from 'vitest';
import golden from '../../content/tiu/deret-angka-001/content.json';
import arithmetic from '../../content/tiu/aritmetika-001/content.json';
import concept from '../../content/twk/konsep-001/content.json';
import {VideoConfigSchema} from '../../src/schemas/video.schema';
import {buildTimeline} from '../../src/engine/timeline/timeline.mjs';

describe('BedahSKD V2 content contracts', () => {
  it('validates the migrated V1 golden sample', () => {
    expect(VideoConfigSchema.safeParse(golden).success).toBe(true);
  });

  it('preserves the V1 mathematical answer and timeline', () => {
    const differences = golden.question.numbers.slice(1).map((value, index) => value - golden.question.numbers[index]);
    expect(differences).toEqual(golden.explanation.differences);
    expect(golden.question.numbers.at(-1)! + golden.explanation.nextDifference).toBe(37);
    expect(golden.question.options.find((option) => option.label === 'C')?.value).toBe(37);
    expect(buildTimeline(golden.scenes).totalDurationInFrames).toBe(1803);
  });

  it('validates the arithmetic pilot', () => {
    expect(VideoConfigSchema.safeParse(arithmetic).success).toBe(true);
    expect(arithmetic.question.expectedResult).toBe(arithmetic.explanation.result);
    expect(buildTimeline(arithmetic.scenes).totalDurationInFrames).toBe(780);
  });

  it('validates the concept explainer pilot', () => {
    expect(VideoConfigSchema.safeParse(concept).success).toBe(true);
    expect(buildTimeline(concept.scenes).totalDurationInFrames).toBe(882);
  });
});
