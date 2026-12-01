import path from 'node:path';

export function resolvePublicAsset(projectRoot: string, relativePath: string): string {
  if (!relativePath || path.isAbsolute(relativePath) || relativePath.split(/[\\/]/).includes('..')) {
    throw new Error(`Unsafe public asset path: ${relativePath}`);
  }
  const publicRoot = path.resolve(projectRoot, 'public');
  const resolved = path.resolve(publicRoot, relativePath);
  if (!resolved.startsWith(publicRoot + path.sep)) {
    throw new Error(`Asset path escapes public directory: ${relativePath}`);
  }
  return resolved;
}
