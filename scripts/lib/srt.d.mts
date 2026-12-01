import type {CaptionCue} from '../../src/schemas/video.schema';

export function timestampToMilliseconds(timestamp: string): number;
export function millisecondsToTimestamp(value: number): string;
export function parseSrt(input: string): CaptionCue[];
export function serializeSrt(cues: CaptionCue[]): string;
