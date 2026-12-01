/**
 * Generate scene-directed BedahSKD V2.3 narration candidate segments
 * using the approved Voice A Voice Design ID (`voice_z2srhkjnghjm`)
 * on `gemini-3.8-flash-tts`.
 *
 * Outputs into `bedahskd-v2.3/full-voice-candidate/` without modifying
 * any existing V2.2 production audio or configuration.
 */
import {existsSync} from 'node:fs';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const TTS_MODEL = 'gemini-3.8-flash-tts';
const APPROVED_VOICE_ID = 'voice_z2srhkjnghjm';

export const SCENE_SEGMENTS = [
  {
    id: 'hook',
    fileName: 'scene-01-hook.wav',
    style: 'energetic, curious, engaging Indonesian tutor, brisk upbeat hook with conversational warmth',
    ttsText: 'Deret ini terlihat mudah, tapi banyak yang keliru! <short pause> Coba jawab sebelum pembahasan!',
    spokenText: 'Deret ini terlihat mudah, tapi banyak yang keliru. Coba jawab sebelum pembahasan!',
  },
  {
    id: 'question',
    fileName: 'scene-02-question.wav',
    style: 'warm, clear, natural conversational Indonesian tutor',
    ttsText: 'Dua, lima, sepuluh, tujuh belas, dua puluh enam. <short pause> Berikutnya berapa?',
    spokenText: 'Dua, lima, sepuluh, tujuh belas, dua puluh enam. Berikutnya berapa?',
  },
  {
    id: 'options',
    fileName: 'scene-03-options.wav',
    style: 'clear, rhythmic, confident Indonesian tutor reading multiple choice options smoothly',
    ttsText:
      'A, tiga puluh tiga. B, tiga puluh lima. C, tiga puluh tujuh. D, tiga puluh sembilan. E, empat puluh satu. <short pause> Pilih sekarang!',
    spokenText:
      'A, tiga puluh tiga. B, tiga puluh lima. C, tiga puluh tujuh. D, tiga puluh sembilan. E, empat puluh satu. Pilih sekarang!',
  },
  {
    id: 'explanation',
    fileName: 'scene-04-explanation.wav',
    style: 'calm, patient, intelligent tutor, measured slower pace, clear emphasis on mathematical reasoning',
    ttsText:
      'Cari selisihnya: tiga, lima, tujuh, sembilan. <short pause> Selisih bertambah dua dan membentuk bilangan ganjil berurutan. <short pause> Jadi selisih berikutnya sebelas. <short pause> Dua puluh enam tambah sebelas sama dengan tiga puluh tujuh.',
    spokenText:
      'Cari selisihnya: tiga, lima, tujuh, sembilan. Selisih bertambah dua dan membentuk bilangan ganjil berurutan. Jadi selisih berikutnya sebelas. Dua puluh enam tambah sebelas sama dengan tiga puluh tujuh.',
  },
  {
    id: 'answer-reveal',
    fileName: 'scene-05-answer-reveal.wav',
    style: 'confident, warm, reassuring tutor with a satisfied reveal tone, steady teaching reminder',
    ttsText:
      'Jawabannya C, tiga puluh tujuh. <short pause> Jangan terpancing pola yang hanya cocok di awal. Pola harus konsisten untuk semua angka.',
    spokenText:
      'Jawabannya C, tiga puluh tujuh. Jangan terpancing pola yang hanya cocok di awal. Pola harus konsisten untuk semua angka.',
  },
  {
    id: 'cta',
    fileName: 'scene-06-cta.wav',
    style: 'warm, friendly, conversational Indonesian tutor extending a genuine invitation, never a hard-sell ad',
    ttsText:
      'Mau latihan? Coba seratus sepuluh soal Tryout Gratis Bedah SKD: <short pause> TWK, TIU, TKP dalam seratus menit. <short pause> Dapatkan peta kelemahanmu. Link di bio, gratis!',
    spokenText:
      'Mau latihan? Coba seratus sepuluh soal Tryout Gratis Bedah SKD: TWK, TIU, TKP dalam seratus menit. Dapatkan peta kelemahanmu. Link di bio, gratis!',
  },
];

export async function resolveGeminiApiKey(rootDir) {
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

export async function synthesizeSegment(apiKey, segment) {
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
            content: [
              {
                type: 'text',
                text: segment.ttsText,
                annotations: [{type: 'speech_metadata', style: segment.style}],
              },
            ],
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
      const waitMs = secMatch ? Math.ceil(Number(secMatch[1]) * 1000) + 2000 : 25000;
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
    if (!resolved) throw new Error(`No audio payload returned for scene ${segment.id}`);
    return Buffer.from(resolved, 'base64');
  }
  throw new Error(`Exceeded retry limit synthesizing ${segment.id}`);
}

async function main() {
  const rootDir = process.cwd();
  const onlyArgIdx = process.argv.indexOf('--only');
  const onlyArg = onlyArgIdx >= 0 ? process.argv[onlyArgIdx + 1] : undefined;
  const onlyIds = onlyArg ? onlyArg.split(',').map((item) => item.trim()).filter(Boolean) : null;

  const apiKey = await resolveGeminiApiKey(rootDir);
  if (!apiKey) {
    console.error('GEMINI_API_KEY is not configured.');
    process.exit(1);
  }

  const candidateDir = path.resolve(rootDir, 'bedahskd-v2.3', 'full-voice-candidate');
  const rawDir = path.join(candidateDir, 'raw');
  await mkdir(rawDir, {recursive: true});

  const targetSegments = onlyIds
    ? SCENE_SEGMENTS.filter((seg) => onlyIds.includes(seg.id))
    : SCENE_SEGMENTS;
  if (targetSegments.length === 0) {
    throw new Error(`Unknown scene id(s) for --only: ${onlyArg}`);
  }

  const generated = [];
  for (let i = 0; i < targetSegments.length; i += 1) {
    const segment = targetSegments[i];
    if (i > 0) {
      console.log('Spacing requests by 22s to respect API rate limits...');
      await new Promise((resolve) => setTimeout(resolve, 22000));
    }
    console.log(`Synthesizing ${segment.id} (${segment.fileName}) with ${APPROVED_VOICE_ID}...`);
    const wavBuffer = await synthesizeSegment(apiKey, segment);
    const rawPath = path.join(rawDir, segment.fileName);
    await writeFile(rawPath, wavBuffer);
    console.log(`Saved raw clip: ${rawPath} (${wavBuffer.length} bytes)`);
    generated.push({
      id: segment.id,
      fileName: segment.fileName,
      rawPath,
      voiceId: APPROVED_VOICE_ID,
      model: TTS_MODEL,
      style: segment.style,
      ttsText: segment.ttsText,
      spokenText: segment.spokenText,
      bytes: wavBuffer.length,
    });
  }

  if (!onlyIds) {
    await writeFile(
      path.join(rawDir, 'generation-manifest.json'),
      `${JSON.stringify({model: TTS_MODEL, voiceId: APPROVED_VOICE_ID, segments: generated}, null, 2)}\n`,
      'utf8',
    );
  }
  console.log('\nRaw scene clips generated. Listen and inspect before mastering/concatenation.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  });
}
