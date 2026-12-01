/**
 * Generate the three BedahSKD V2.3 Indonesian voice audition WAVs using
 * Gemini 3.8 Flash TTS (Voice Design + Interactions API).
 *
 * Requires GEMINI_API_KEY in the process environment or a local .env file.
 */
import {existsSync} from 'node:fs';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';

const API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const TTS_MODEL = 'gemini-3.8-flash-tts';

// Identical audition transcript across all three voice candidates (per V2.3 spec).
const AUDITION_SCRIPT =
  'Deret ini terlihat mudah, tapi banyak yang keliru. Coba jawab sebelum pembahasan! Dua, lima, sepuluh, tujuh belas, dua puluh enam. Berikutnya berapa? Cari selisihnya: tiga, lima, tujuh, sembilan. Selisih bertambah dua dan membentuk bilangan ganjil berurutan.';

const AUDITION_CANDIDATES = [
  {
    key: 'voice-a',
    fileName: 'voice-a-warm-tutor.wav',
    displayName: 'BedahSKD Warm Conversational Tutor',
    gender: 'male',
    voicePrompt:
      'A warm, friendly, approachable Indonesian educator in his late twenties with clear natural conversational Indonesian diction, balanced pacing, and helpful tutor warmth.',
    style: 'warm, conversational, friendly tutor',
  },
  {
    key: 'voice-b',
    fileName: 'voice-b-energetic-host.wav',
    displayName: 'BedahSKD Energetic Educational Host',
    gender: 'female',
    voicePrompt:
      'An articulate, youthful, energetic Indonesian educational creator in her mid twenties with crisp diction, expressive upward intonation for short-form hooks, and natural enthusiasm.',
    style: 'upbeat, expressive educational host',
  },
  {
    key: 'voice-c',
    fileName: 'voice-c-calm-educator.wav',
    displayName: 'BedahSKD Calm Intelligent Educator',
    gender: 'male',
    voicePrompt:
      'A calm, mature, intelligent Indonesian lecturer in his late thirties with a composed warm baritone register, precise mathematical articulation, and reassuring clarity.',
    style: 'calm, measured, clear educator',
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

async function geminiJsonRequest(url, apiKey, init = {}) {
  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
      ...(init.headers ?? {}),
    },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = payload?.error?.message ?? `${response.status} ${response.statusText}`;
    throw new Error(`Gemini API error (${response.status}): ${message}`);
  }
  return payload;
}

function extractLastAudioBase64(interaction) {
  const steps = Array.isArray(interaction?.steps) ? interaction.steps : [];
  let audioData = null;
  for (const step of steps) {
    if (step?.type !== 'model_output' || !Array.isArray(step?.content)) continue;
    for (const part of step.content) {
      if (part?.type === 'audio' && typeof part?.data === 'string') {
        audioData = part.data;
      }
    }
  }
  return audioData ?? interaction?.output_audio?.data ?? null;
}

async function main() {
  const rootDir = process.cwd();
  const apiKey = await resolveGeminiApiKey(rootDir);
  if (!apiKey) {
    console.error(
      'GEMINI_API_KEY is not configured. Export GEMINI_API_KEY or add GEMINI_API_KEY=... to .env, then re-run:\n  node scripts/generate-voice-auditions.mjs',
    );
    process.exit(1);
  }

  const outDir = path.resolve(rootDir, 'bedahskd-v2.3', 'auditions');
  await mkdir(outDir, {recursive: true});

  const libraryQuery = await geminiJsonRequest(
    `${API_BASE}/voices?language_code=id-ID&type=prebuilt&page_size=20`,
    apiKey,
  ).catch(() => ({voices: []}));

  const results = [];
  for (const candidate of AUDITION_CANDIDATES) {
    console.log(`Creating Voice Design persona for ${candidate.key}...`);
    const createdVoice = await geminiJsonRequest(`${API_BASE}/voices`, apiKey, {
      method: 'POST',
      body: JSON.stringify({
        store: true,
        voice: {
          model: TTS_MODEL,
          type: 'prompted',
          display_name: candidate.displayName,
          gender: candidate.gender,
          language_code: 'id-ID',
          prompted: {input: candidate.voicePrompt},
        },
      }),
    });

    const voiceId = createdVoice?.id;
    if (!voiceId) throw new Error(`Missing voice ID from Voice Design response for ${candidate.key}`);

    console.log(`Synthesizing ${candidate.fileName} (${voiceId})...`);
    const interaction = await geminiJsonRequest(`${API_BASE}/interactions`, apiKey, {
      method: 'POST',
      body: JSON.stringify({
        model: TTS_MODEL,
        input: [
          {
            type: 'user_input',
            content: [
              {
                type: 'text',
                text: AUDITION_SCRIPT,
                annotations: [{type: 'speech_metadata', style: candidate.style}],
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
          speech_config: [{voice: voiceId}],
        },
      }),
    });

    const base64Audio = extractLastAudioBase64(interaction);
    if (!base64Audio) throw new Error(`No audio data returned for ${candidate.key}`);
    const outPath = path.join(outDir, candidate.fileName);
    await writeFile(outPath, Buffer.from(base64Audio, 'base64'));
    console.log(`Saved ${outPath}`);

    results.push({
      key: candidate.key,
      fileName: candidate.fileName,
      voiceId,
      displayName: candidate.displayName,
      gender: candidate.gender,
      languageCode: 'id-ID',
      style: candidate.style,
      model: TTS_MODEL,
    });
  }

  await writeFile(
    path.join(outDir, 'audition-metadata.json'),
    `${JSON.stringify({model: TTS_MODEL, script: AUDITION_SCRIPT, extendedLibraryIdVoices: libraryQuery?.voices ?? [], candidates: results}, null, 2)}\n`,
    'utf8',
  );
  console.log('\nAudition generation complete. Inspect bedahskd-v2.3/auditions/ before Phase C approval.');
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
