import type {VideoConfig} from '../schemas/video.schema';

export interface StudioFieldIssue {
  path: string;
  message: string;
}

export interface TimelineSceneEntry {
  id: string;
  type: string;
  index: number;
  startFrame: number;
  endFrame: number;
  durationInFrames: number;
  transitionToNextFrames: number;
}

export interface TimelineSummary {
  scenes: TimelineSceneEntry[];
  totalSceneFrames: number;
  totalOverlapFrames: number;
  totalDurationInFrames: number;
}

export interface ValidationResult {
  valid: boolean;
  issues: StudioFieldIssue[];
  warnings: string[];
  timeline: TimelineSummary | null;
  missingAssets: string[];
}

export interface QaCheckItem {
  name: string;
  pass: boolean;
  detail?: string;
}

export interface QualityReport {
  contentId: string;
  checkedAt: string;
  passed: boolean;
  checks: QaCheckItem[];
  actualDuration: number;
  expectedDuration: number;
  videoBitrateKbps: number | null;
  audioPeakDb: number | null;
  subtitleCueCount?: number;
  missingAssets?: string[];
}

export type RenderState =
  | 'unrendered'
  | 'rendered_passed'
  | 'rendered_failed'
  | 'rendered_stale'
  | 'rendered';

export interface ProjectSummary {
  id: string;
  title: string;
  category: 'TIU' | 'TWK' | 'TKP';
  topic: string;
  template: 'question-breakdown' | 'concept-explainer';
  questionType: 'number-sequence' | 'arithmetic' | null;
  status: 'draft' | 'review' | 'approved';
  archived: boolean;
  durationFrames: number;
  durationSec: number;
  fps: number;
  outputDir: string;
  renderState: RenderState;
  renderedAt: string | null;
  hasVideo: boolean;
  hasPreviewVideo: boolean;
  hasThumbnail: boolean;
  thumbnailUrl: string | null;
  qaPassed: boolean | null;
  validation: ValidationResult;
  relativeContentPath: string;
  config: VideoConfig;
  srtText: string;
  manifest: Record<string, unknown> | null;
  qualityReport: QualityReport | null;
  previewQualityReport: QualityReport | null;
  audioFiles?: string[];
}

export interface StudioJob {
  id: string;
  contentId: string;
  kind: 'preview' | 'final' | 'qa';
  outputDir: string;
  status: 'running' | 'succeeded' | 'failed';
  progress: number;
  logs: string[];
  startedAt: string;
  finishedAt?: string;
  error?: string;
}

export function issuesForPrefix(issues: StudioFieldIssue[], prefix: string): StudioFieldIssue[] {
  return issues.filter((issue) => issue.path === prefix || issue.path.startsWith(`${prefix}.`));
}
