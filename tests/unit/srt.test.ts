import {describe, expect, it} from 'vitest';
import {parseSrt, serializeSrt} from '../../scripts/lib/srt.mjs';

describe('SRT parser', () => {
  it('parses cues into millisecond timestamps', () => {
    const cues = parseSrt('1\n00:00:01,000 --> 00:00:02,250\nHalo dunia');
    expect(cues).toEqual([{index: 1, startMs: 1000, endMs: 2250, text: 'Halo dunia'}]);
  });

  it('round trips parsed cues', () => {
    const source = '1\n00:00:01,000 --> 00:00:02,250\nHalo dunia\n';
    expect(serializeSrt(parseSrt(source))).toBe(source);
  });

  it('rejects reversed timestamps', () => {
    expect(() => parseSrt('1\n00:00:02,000 --> 00:00:01,000\nInvalid')).toThrow(/after start/);
  });
});
