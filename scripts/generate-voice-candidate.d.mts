export function resolveGeminiApiKey(rootDir: string): Promise<string>;
export function synthesizeSegment(apiKey: string, segment: {id: string; ttsText: string; style: string}): Promise<Buffer>;
