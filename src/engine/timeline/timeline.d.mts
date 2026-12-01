export interface TimelineSceneInput {
  id: string;
  durationInFrames: number;
  transitionToNextFrames?: number;
  [key: string]: unknown;
}

export interface TimelineScene<T extends TimelineSceneInput = TimelineSceneInput> extends T {
  index: number;
  startFrame: number;
  endFrame: number;
  transitionToNextFrames: number;
}

export interface BuiltTimeline<T extends TimelineSceneInput = TimelineSceneInput> {
  scenes: TimelineScene<T>[];
  totalSceneFrames: number;
  totalOverlapFrames: number;
  totalDurationInFrames: number;
}

export function buildTimeline<T extends TimelineSceneInput>(scenes: T[]): BuiltTimeline<T>;
export function calculateDurationInFrames(scenes: TimelineSceneInput[]): number;
