import type {VideoConfig} from '../schemas/video.schema';
import type {ProjectSummary, StudioJob, ValidationResult} from './types';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  const payload = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    const err = new Error(String(payload.error ?? `HTTP ${response.status}`)) as Error & {
      statusCode?: number;
      payload?: Record<string, unknown>;
    };
    err.statusCode = response.status;
    err.payload = payload;
    throw err;
  }
  return payload as T;
}

export interface ReelSourceItem {
  fileName: string;
  id: string;
  subtes: 'TIU' | 'TWK' | 'TKP';
  topik: string;
  soal: string;
  hasCachedVoice: boolean;
  alreadyImported: boolean;
}

export const studioApi = {
  listProjects: () =>
    requestJson<{projects: ProjectSummary[]; defaultOutputRoot: string}>('/api/projects'),

  listReelSources: () =>
    requestJson<{items: ReelSourceItem[]}>('/api/reels-sources'),

  importReelSource: (fileName: string) =>
    requestJson<{id: string; config: VideoConfig}>('/api/reels-import', {
      method: 'POST',
      body: JSON.stringify({fileName}),
    }),

  getProject: (id: string) => requestJson<ProjectSummary>(`/api/projects/${id}`),

  createProject: (body: {
    id: string;
    title: string;
    category: 'TIU' | 'TWK' | 'TKP';
    topic: string;
    template: 'question-breakdown' | 'concept-explainer';
    questionType?: 'number-sequence' | 'arithmetic' | 'analogy';
  }) => requestJson<{id: string; config: VideoConfig}>('/api/projects', {method: 'POST', body: JSON.stringify(body)}),

  duplicateProject: (id: string, body: {newId: string; newTitle?: string; copyAudio: boolean}) =>
    requestJson<{id: string; config: VideoConfig}>(`/api/projects/${id}/duplicate`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  saveProject: (
    id: string,
    body: {config: VideoConfig; srtText: string; outputDir?: string; confirmOverwrite: boolean},
  ) =>
    requestJson<ProjectSummary>(`/api/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  archiveProject: (id: string, archived: boolean) =>
    requestJson<{id: string; archived: boolean}>(`/api/projects/${id}/archive`, {
      method: 'POST',
      body: JSON.stringify({archived}),
    }),

  validateProject: (id: string, config: VideoConfig, srtText: string) =>
    requestJson<ValidationResult>(`/api/projects/${id}/validate`, {
      method: 'POST',
      body: JSON.stringify({config, srtText}),
    }),

  uploadAudio: (id: string, fileName: string, base64Data: string) =>
    requestJson<{relativePath: string; audioFiles: string[]}>(`/api/projects/${id}/upload-audio`, {
      method: 'POST',
      body: JSON.stringify({fileName, base64Data}),
    }),

  exportProject: (id: string, outputDir?: string) =>
    requestJson<{outputDir: string; log: string}>(`/api/projects/${id}/export`, {
      method: 'POST',
      body: JSON.stringify({outputDir}),
    }),

  startRender: (
    id: string,
    body: {mode: 'preview' | 'final'; outputDir?: string; confirmOverwrite: boolean},
  ) =>
    requestJson<{job: StudioJob}>(`/api/projects/${id}/render`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  startQa: (id: string, outputDir?: string) =>
    requestJson<{job: StudioJob}>(`/api/projects/${id}/qa`, {
      method: 'POST',
      body: JSON.stringify({outputDir}),
    }),

  updateDefaultOutputRoot: (defaultOutputRoot: string) =>
    requestJson<{defaultOutputRoot: string}>('/api/preferences', {
      method: 'PUT',
      body: JSON.stringify({defaultOutputRoot}),
    }),

  openFolder: (contentId: string, outputDir?: string) =>
    requestJson<{opened: string}>('/api/system/open-folder', {
      method: 'POST',
      body: JSON.stringify({contentId, outputDir}),
    }),
};
