import { describe, expect, it } from 'vitest';
import q32 from '../../reels/q32.json';
import { buildReelTimeline } from '../../src/engine/timeline/reel';
import { ReelConfigSchema } from '../../src/schemas/reel.schema';

describe('Tryout Reel inputs and timing', () => {
  it('validates the answer against the exact option and requires a consistent CTA', () => {
    expect(ReelConfigSchema.safeParse(q32).success).toBe(true);
    expect(ReelConfigSchema.safeParse({ ...q32, kunci: 'A' }).success).toBe(false);
    expect(
      ReelConfigSchema.safeParse({
        ...q32,
        narasi: [...q32.narasi.slice(0, 5), 'Another CTA'],
      }).success,
    ).toBe(false);
  });

  it('places each narration line at the exact cumulative frame boundaries', () => {
    const segments = buildReelTimeline([4.73, 2.63, 5.74, 14.6, 7.93, 8]);
    expect(segments.map(({ slide }) => slide)).toEqual([
      'hook',
      'question',
      'options',
      'question',
      'explanation',
      'options',
      'answer',
      'cta',
      'answer',
    ]);
    expect([0, 1, 2, 4, 6, 7].map((index) => segments[index].from)).toEqual([
      0, 142, 221, 393, 831, 1069,
    ]);
    expect(segments.filter(({ confetti }) => confetti).map(({ slide }) => slide)).toEqual(
      ['answer'],
    );
    expect(segments[7].duration).toBe(201);
    expect(segments[8].duration).toBe(98);
  });

  it('extends the outro to fit longer CTA audio without cutting the final sample', () => {
    const segments = buildReelTimeline([1, 1, 1, 1, 1, 11.01]);
    const outro = segments[8];
    expect(outro.from + outro.duration).toBe(481);
    expect(() => buildReelTimeline([1, 1, 0.01, 1, 1, 1])).toThrow();
  });
});
