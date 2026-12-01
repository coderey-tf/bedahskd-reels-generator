/**
 * Synthesize refined V2.3 Hook and CTA segments using the approved Voice A ID
 * (`voice_z2srhkjnghjm`) on `gemini-3.8-flash-tts` into `bedahskd-v2.3/final-refinement/raw/`
 * without altering the existing V2.3 candidate or V2.2 production assets.
 */
import {existsSync} from 'node:fs';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';

const API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const TTS_MODEL = 'gemini-3.8-flash-tts';
const APPROVED_VOICE_ID = 'voice_z2srhkjnghjm';

export const REFINEMENT_SEGMENTS = [
  {
    id: 'hook',
    rawFileName: 'hook-raw.wav',
    parts: [
      {
        text: 'Deret ini terlihat MUDAH...',
        style:
          'warm conversational Indonesian tutor, confident, slightly playful intrigued smile, brisk upbeat Reels hook without shouting or telemarketing hype',
      },
      {
        text: 'tapi BANYAK yang keliru!',
        style:
          'conversational Indonesian tutor, noticeable intrigued tonal contrast, memorable curiosity on surprising mistake, natural expressive emphasis without theatrical exaggeration',
      },
      {
        text: 'Coba jawab sebelum pembahasan!',
        style:
          'warm energetic Indonesian tutor, friendly encouraging forward-moving invitation directly to the viewer',
      },
    ],
  },
  {
    id: 'cta',
    rawFileName: 'cta-raw.wav',
    parts: [
      {
        text: 'Mau latihan?',
        style:
          'warm, friendly, slightly curious conversational Indonesian tutor asking a genuine question to a student',
      },
      {
        text: 'Coba seratus sepuluh soal Tryout Gratis Bedah SKD: TWK, TIU, TKP dalam seratus menit.',
        style:
          'clear, confident, naturally enthusiastic Indonesian tutor sharing a helpful practice option at a comfortable pace with brief clarity between test topics, never an ad announcer',
      },
      {
        text: 'Dapatkan peta kelemahanmu.',
        style:
          'warm, reassuring, encouraging Indonesian tutor emphasizing a practical useful benefit without any sigh or announcer cadence',
      },
      {
        text: 'Link di bio, gratis!',
        style:
          'light, friendly, smiling conversational Indonesian tutor giving a natural relaxed invitation, clear without exaggeration',
      },
    ],
  },
];

async function resolveGeminiApiKey(rootDir) {
  if (process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY.trim();
  const envPath = path.join(rootDir, '.env');
  if (!existsSync(envPath)) return '';
  const content = await readFile(envPath, 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const match = trimmed.match(/^GEMINI_API_KEY\s*=\s*(.+)$/);
    if (match) return match[1].replace(/^['"]|['"]$/g, '').trim();
  }
  return '';
}

async function synthesizeSegment(apiKey, segment) {
  const maxAttempts = 4;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const response = await fetch(`${API_BASE}/interactions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        model: TTS_MODEL,
        input: [
          {
            type: 'user_input',
            content: segment.parts.map((part) => ({
              type: 'text',
              text: part.text,
              annotations: [
                {
                  type: 'speech_metadata',
                  style: part.style,
                },
              ],
            })),
          },
        ],
        response_format: {
          type: 'audio',
          mime_type: 'audio/wav',
          sample_rate: 24000,
        },
        generation_config: {
          speech_config: [{voice: APPROVED_VOICE_ID}],
        },
      }),
    });

    const payload = await response.json().catch(() => ({}));
    if (response.status === 429 && attempt < maxAttempts) {
      const msg = String(payload?.error?.message ?? '');
      const secMatch = msg.match(/retry in\s+([0-9.]+)s/i);
      const waitMs = secMatch ? Math.ceil(Number(secMatch[1]) * 1000) + 2500 : 25000;
      console.log(`Rate-limited on ${segment.id}; waiting ${(waitMs / 1000).toFixed(1)}s before retry ${attempt + 1}/${maxAttempts}...`);
      await new Promise((resolve) => setTimeout(resolve, waitMs));
      continue;
    }

    if (!response.ok) {
      const message = payload?.error?.message ?? `${response.status} ${response.statusText}`;
      throw new Error(`Gemini API error on ${segment.id} (${response.status}): ${message}`);
    }

    const steps = Array.isArray(payload?.steps) ? payload.steps : [];
    let audioData = null;
    for (const step of steps) {
      if (step?.type !== 'model_output' || !Array.isArray(step?.content)) continue;
      for (const part of step.content) {
        if (part?.type === 'audio' && typeof part?.data === 'string') {
          audioData = part.data;
        }
      }
    }
    const resolved = audioData ?? payload?.output_audio?.data;
    if (!resolved) throw new Error(`No audio payload returned for ${segment.id}`);
    return Buffer.from(resolved, 'base64');
  }
  throw new Error(`Exceeded retry limit synthesizing ${segment.id}`);
}

async function main() {
  const rootDir = process.cwd();
  const onlyArgIdx = process.argv.indexOf('--only');
  const onlyArg = onlyArgIdx >= 0 ? process.argv[onlyArgIdx + 1] : undefined;
  const onlyIds = onlyArg
    ? onlyArg
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
    : null;

  const apiKey = await resolveGeminiApiKey(rootDir);
  if (!apiKey) {
    console.error('GEMINI_API_KEY is not configured.');
    process.exit(1);
  }

  const rawDir = path.resolve(rootDir, 'bedahskd-v2.3', 'final-refinement', 'raw');
  await mkdir(rawDir, {recursive: true});

  const targets = onlyIds
    ? REFINEMENT_SEGMENTS.filter((item) => onlyIds.includes(item.id))
    : REFINEMENT_SEGMENTS;
  if (targets.length === 0) {
    throw new Error(`No matching refinement segments for --only=${onlyArg}`);
  }

  for (let i = 0; i < targets.length; i += 1) {
    const seg = targets[i];
    if (i > 0) {
      console.log('Waiting 22s between Gemini TTS calls to respect Free Tier RPM limit...');
      await new Promise((resolve) => setTimeout(resolve, 22000));
    }
    console.log(`Synthesizing refined ${seg.id} (${APPROVED_VOICE_ID})...`);
    const wavBuffer = await synthesizeSegment(apiKey, seg);
    const outPath = path.join(rawDir, seg.rawFileName);
    await writeFile(outPath, wavBuffer);
    console.log(`Saved ${path.relative(rootDir, outPath)} (${wavBuffer.length} bytes)`);
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
