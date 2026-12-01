import {contentRegistry, contentIds} from '../generated/content-registry';
import {VideoConfigSchema, type VideoConfig} from '../schemas/video.schema';

export function getAvailableContent(): string[] {
  return [...contentIds];
}

export function resolveContent(contentId: string): VideoConfig {
  const raw = contentRegistry[contentId];
  if (raw === undefined) {
    throw new Error(
      `Unknown content ID "${contentId}". Available content: ${contentIds.join(', ') || '(none)'}`,
    );
  }

  return VideoConfigSchema.parse(raw);
}
