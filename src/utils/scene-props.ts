import type {SceneConfig} from '../schemas/video.schema';

export function propString(scene: SceneConfig, key: string, fallback = ''): string {
  const value = scene.props[key];
  return typeof value === 'string' ? value : fallback;
}

export function propBoolean(scene: SceneConfig, key: string, fallback = false): boolean {
  const value = scene.props[key];
  return typeof value === 'boolean' ? value : fallback;
}

export function propNumber(scene: SceneConfig, key: string, fallback = 0): number {
  const value = scene.props[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}
