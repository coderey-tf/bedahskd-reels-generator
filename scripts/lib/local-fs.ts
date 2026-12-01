import {execFile} from 'node:child_process';
import {existsSync} from 'node:fs';
import {copyFile, mkdir, readdir, readFile, stat, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {promisify} from 'node:util';
import {buildV2ReelConfig} from '../../src/content/reel-to-v2';
import {calculateDurationInFrames} from '../../src/engine/timeline/timeline.mjs';
import {ReelConfigSchema} from '../../src/schemas/reel.schema';
import type {VideoConfig} from '../../src/schemas/video.schema';
import {serializeSrt} from './srt.mjs';

const execFileAsync = promisify(execFile);

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ALLOWED_AUDIO_EXTENSIONS = new Set(['.wav', '.mp3', '.m4a', '.aac', '.ogg']);
const PROTECTED_TOP_DIRS = new Set([
  'src',
  'scripts',
  'tests',
  'content',
  'public',
  'node_modules',
  'docs',
  'bedahskd-v2.3',
  'bedahskd-v2-refinement',
  'studio',
]);

export function assertValidSlug(id: string): string {
  const trimmed = id.trim();
  if (!SLUG_PATTERN.test(trimmed)) {
    throw new Error(`Slug ID tidak valid: "${id}". Gunakan huruf kecil, angka, dan tanda hubung.`);
  }
  return trimmed;
}

/** Resolves a path strictly inside `baseDir`, throwing on traversal or absolute escape. */
export function resolveSafeSubpath(baseDir: string, relativePath: string): string {
  const cleaned = relativePath.trim().replace(/^[/\\]+/, '');
  if (!cleaned || path.isAbsolute(relativePath) || cleaned.split(/[\\/]/).includes('..')) {
    throw new Error(`Path tidak aman atau keluar dari direktori kerja: ${relativePath}`);
  }
  const baseResolved = path.resolve(baseDir);
  const target = path.resolve(baseResolved, cleaned);
  if (target !== baseResolved && !target.startsWith(baseResolved + path.sep)) {
    throw new Error(`Path keluar dari batas direktori yang diizinkan: ${relativePath}`);
  }
  return target;
}

/** Resolves a local output folder safely inside the project root, blocking protected source/archive folders. */
export function resolveSafeOutputDir(projectRoot: string, requestedDir: string | undefined, contentId: string): {
  relativeDir: string;
  absoluteDir: string;
} {
  const safeId = assertValidSlug(contentId);
  const raw = requestedDir?.trim() || path.join('dist', safeId);
  const absoluteDir = resolveSafeSubpath(projectRoot, raw);
  const relativeDir = path.relative(projectRoot, absoluteDir).split(path.sep).join('/');
  const firstSegment = relativeDir.split('/')[0]?.toLowerCase();
  if (!relativeDir || PROTECTED_TOP_DIRS.has(firstSegment)) {
    throw new Error(`Folder output "${relativeDir}" tidak diizinkan menimpa folder sumber atau arsip.`);
  }
  return {relativeDir, absoluteDir};
}

export interface DiscoveredContentFile {
  id: string;
  categoryFolder: string;
  contentFile: string;
  contentDir: string;
  relativeContentPath: string;
  mtimeMs: number;
}

export async function discoverContentFiles(projectRoot: string): Promise<DiscoveredContentFile[]> {
  const contentRoot = path.join(projectRoot, 'content');
  if (!existsSync(contentRoot)) return [];

  const found: string[] = [];
  async function walk(dir: string) {
    const entries = await readdir(dir, {withFileTypes: true});
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) await walk(full);
      else if (entry.isFile() && entry.name === 'content.json') found.push(full);
    }
  }
  await walk(contentRoot);
  found.sort();

  const items: DiscoveredContentFile[] = [];
  for (const file of found) {
    const raw = JSON.parse(await readFile(file, 'utf8')) as {id?: string};
    const id = assertValidSlug(String(raw.id ?? ''));
    const info = await stat(file);
    const contentDir = path.dirname(file);
    items.push({
      id,
      categoryFolder: path.relative(contentRoot, contentDir).split(path.sep)[0] ?? 'tiu',
      contentFile: file,
      contentDir,
      relativeContentPath: path.relative(projectRoot, file).split(path.sep).join('/'),
      mtimeMs: info.mtimeMs,
    });
  }
  return items;
}

export interface StudioPreferences {
  defaultOutputRoot: string;
  projectOutputDirs: Record<string, string>;
}

export async function readStudioPreferences(projectRoot: string): Promise<StudioPreferences> {
  const prefPath = path.join(projectRoot, '.bedahskd-studio.json');
  if (!existsSync(prefPath)) {
    return {defaultOutputRoot: 'dist', projectOutputDirs: {}};
  }
  try {
    const parsed = JSON.parse(await readFile(prefPath, 'utf8')) as Partial<StudioPreferences>;
    return {
      defaultOutputRoot: typeof parsed.defaultOutputRoot === 'string' && parsed.defaultOutputRoot.trim()
        ? parsed.defaultOutputRoot.trim()
        : 'dist',
      projectOutputDirs: parsed.projectOutputDirs && typeof parsed.projectOutputDirs === 'object'
        ? parsed.projectOutputDirs
        : {},
    };
  } catch {
    return {defaultOutputRoot: 'dist', projectOutputDirs: {}};
  }
}

export async function writeStudioPreferences(projectRoot: string, prefs: StudioPreferences): Promise<void> {
  const prefPath = path.join(projectRoot, '.bedahskd-studio.json');
  await writeFile(prefPath, `${JSON.stringify(prefs, null, 2)}\n`, 'utf8');
}

export async function listPublicAudioAssets(projectRoot: string, contentId: string): Promise<string[]> {
  const results: string[] = [];
  const candidateDirs = [
    path.join(projectRoot, 'public', 'content', assertValidSlug(contentId), 'audio'),
    path.join(projectRoot, 'public', 'content'),
  ];

  async function walkAudio(dir: string) {
    if (!existsSync(dir)) return;
    const entries = await readdir(dir, {withFileTypes: true});
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        await walkAudio(full);
      } else if (entry.isFile() && ALLOWED_AUDIO_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
        const rel = path.relative(path.join(projectRoot, 'public'), full).split(path.sep).join('/');
        if (!results.includes(rel)) results.push(rel);
      }
    }
  }

  for (const dir of candidateDirs) {
    await walkAudio(dir);
  }
  return results.sort();
}

export function sanitizeAudioFilename(fileName: string): string {
  const base = path.basename(fileName.trim());
  const ext = path.extname(base).toLowerCase();
  if (!ALLOWED_AUDIO_EXTENSIONS.has(ext)) {
    throw new Error(`Format audio tidak didukung (${ext || 'tanpa ekstensi'}). Gunakan WAV, MP3, M4A, AAC, atau OGG.`);
  }
  const stem = path
    .basename(base, ext)
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'audio-asset';
  return `${stem}${ext}`;
}

export async function saveProjectAudioFile(
  projectRoot: string,
  contentId: string,
  fileName: string,
  buffer: Buffer,
): Promise<string> {
  const safeId = assertValidSlug(contentId);
  const safeName = sanitizeAudioFilename(fileName);
  const targetDir = path.join(projectRoot, 'public', 'content', safeId, 'audio');
  await mkdir(targetDir, {recursive: true});
  const targetFile = path.join(targetDir, safeName);
  await writeFile(targetFile, buffer);
  return `content/${safeId}/audio/${safeName}`;
}

export function createStarterTemplateConfig(params: {
  id: string;
  title: string;
  category: 'TIU' | 'TWK' | 'TKP';
  topic: string;
  template: 'question-breakdown' | 'concept-explainer';
  questionType?: 'number-sequence' | 'arithmetic' | 'analogy';
}): VideoConfig {
  const id = assertValidSlug(params.id);
  const isConcept = params.template === 'concept-explainer';
  const qType = params.questionType ?? 'number-sequence';

  const base = {
    schemaVersion: '1.0.0',
    id,
    status: 'draft' as const,
    archived: false,
    title: params.title.trim(),
    category: params.category,
    topic: params.topic.trim(),
    template: params.template,
    video: {
      width: 1080,
      height: 1920,
      fps: 30,
      expectedDurationInFrames: 1,
    },
    brand: {
      theme: 'bedahskd',
      mascot: true,
      progressBar: true,
    },
    audio: {
      voiceoverVolume: 1,
      musicVolume: 0.12,
      ducking: true,
      duckingMultiplier: 0.3,
      duckingAttackMs: 140,
      duckingReleaseMs: 240,
      fadeInFrames: 12,
      fadeOutFrames: 18,
      soundEffects: [],
    },
    captions: {
      source: `content/${params.category.toLowerCase()}/${id}/captions.srt`,
      style: 'sentence' as const,
      enabled: true,
      position: 'lower' as const,
      cues: [],
    },
    social: {
      caption: `${params.title.trim()} — latihan soal SKD CPNS di bedahskd.online.`,
      hashtags: ['#BedahSKD', `#${params.category}`, '#CPNS', '#SKDCPNS'],
      website: 'bedahskd.online',
      instagram: '@bedahskd.cpns',
    },
    editorialNotes: ['Proyek baru berstatus draft. Periksa akurasi materi, subtitle, audio, dan CTA sebelum approval.'],
  };

    if (isConcept) {
      const scenes = [
        {
          id: 'hook',
          type: 'hook' as const,
          durationInFrames: 150,
          transitionToNextFrames: 12,
          transitionType: 'fade' as const,
          props: {
            headline: `PAHAMI ${params.category}`,
            highlight: params.topic.trim().toUpperCase(),
            supportingText: 'Pahami konsep intinya dalam 1 menit!',
          },
        },
        {
          id: 'concept',
          type: 'concept' as const,
          durationInFrames: 210,
          transitionToNextFrames: 12,
          transitionType: 'fade' as const,
          props: {showDefinition: true, showKeyPoints: true},
        },
        {
          id: 'example',
          type: 'example' as const,
          durationInFrames: 240,
          transitionToNextFrames: 12,
          transitionType: 'fade' as const,
          props: {showExample: true},
        },
        {
          id: 'takeaway',
          type: 'key-takeaway' as const,
          durationInFrames: 150,
          transitionToNextFrames: 12,
          transitionType: 'fade' as const,
          props: {showKeyPoints: true},
        },
        {
          id: 'cta',
          type: 'cta' as const,
          durationInFrames: 180,
          transitionToNextFrames: 0,
          transitionType: 'fade' as const,
          props: {
            headline: 'Mau latihan?',
            offer: '110 soal Tryout Gratis BedahSKD',
            categories: ['TWK', 'TIU', 'TKP'],
            durationText: '100 menit',
            benefit: 'Dapatkan peta kelemahanmu.',
            ctaLabel: 'Link di bio, gratis!',
            website: 'bedahskd.online',
            instagram: '@bedahskd.cpns',
          },
        },
      ];
      return {
        ...base,
        video: {...base.video, expectedDurationInFrames: calculateDurationInFrames(scenes)},
        concept: {
          title: `Apa itu ${params.topic.trim()}?`,
          definition: `Ringkasan konsep inti ${params.topic.trim()} untuk persiapan ${params.category}.`,
          keyPoints: [
            'Poin utama pertama yang perlu dipahami.',
            'Hubungan konsep dengan konteks soal SKD.',
            'Tips membedakan pengecoh saat ujian.',
          ],
          example: {
            title: 'Contoh penerapan',
            body: 'Tambahkan studi kasus singkat atau contoh soal penerapan di sini.',
          },
        },
        scenes,
      };
    }

  const questionAndExplanation =
    qType === 'arithmetic'
      ? {
          question: {
            type: 'arithmetic' as const,
            text: 'Berapakah 20% dari 150?',
            expression: '20% × 150',
            options: [
              {label: 'A', value: 20},
              {label: 'B', value: 25},
              {label: 'C', value: 30},
              {label: 'D', value: 35},
              {label: 'E', value: 40},
            ],
            correctAnswer: 'C',
            expectedResult: 30,
          },
          explanation: {
            type: 'arithmetic' as const,
            result: 30,
            steps: ['Ubah 20% menjadi 20/100 atau 1/5.', 'Hitung 150 dibagi 5.', 'Hasilnya adalah 30.'],
            keyTakeaway: 'Ubah persentase umum menjadi pecahan sederhana agar lebih cepat dihitung.',
          },
        }
      : qType === 'analogy'
        ? {
            question: {
              type: 'analogy' as const,
              text:
                params.category === 'TWK'
                  ? 'Manakah perilaku yang paling mencerminkan sila ke-2 Pancasila dalam pelayanan publik?'
                  : params.category === 'TKP'
                    ? 'Ketika rekan kerja kesulitan memenuhi target tim menjelang tenggat, sikap terbaik Anda adalah...'
                    : 'PAGI : FAJAR = SENJA : ...',
              options:
                params.category === 'TIU'
                  ? [
                      {label: 'A', value: 'Siang'},
                      {label: 'B', value: 'Malam'},
                      {label: 'C', value: 'Magrib'},
                      {label: 'D', value: 'Terang'},
                      {label: 'E', value: 'Gelap'},
                    ]
                  : [
                      {label: 'A', value: 'Opsi jawaban A'},
                      {label: 'B', value: 'Opsi jawaban B'},
                      {label: 'C', value: 'Opsi jawaban C (Tepat)'},
                      {label: 'D', value: 'Opsi jawaban D'},
                      {label: 'E', value: 'Opsi jawaban E'},
                    ],
              correctAnswer: 'C',
            },
            explanation: {
              type: 'analogy' as const,
              steps: [
                'Identifikasi kata kunci atau hubungan utama pada soal.',
                'Eliminasi opsi pengecoh yang cakupannya terlalu luas atau tidak setara.',
              ],
              keyTakeaway: 'Pastikan hubungan konsep antara soal dan jawaban benar-benar setara.',
            },
          }
        : {
          question: {
            type: 'number-sequence' as const,
            text: 'Berapa angka berikutnya?',
            numbers: [3, 6, 11, 18, 27],
            options: [
              {label: 'A', value: 34},
              {label: 'B', value: 36},
              {label: 'C', value: 38},
              {label: 'D', value: 40},
              {label: 'E', value: 42},
            ],
            correctAnswer: 'C',
          },
          explanation: {
            type: 'number-sequence' as const,
            differences: [3, 5, 7, 9],
            nextDifference: 11,
            result: 38,
            steps: [
              'Cari selisih antar angka: +3, +5, +7, +9.',
              'Selisih bertambah +2 secara konsisten.',
              'Tambahkan +11 ke angka terakhir: 27 + 11 = 38.',
            ],
            keyTakeaway: 'Periksa konsistensi selisih hingga akhir deret sebelum memilih jawaban.',
          },
        };

  const scenes = [
    {
      id: 'hook',
      type: 'hook' as const,
      durationInFrames: 150,
      transitionToNextFrames: 8,
      transitionType: 'fade' as const,
      props: {
        headline: 'SOAL INI TERLIHAT MUDAH',
        highlight: 'TAPI SERING MENJEBAK',
        supportingText: 'Coba jawab sebelum pembahasan!',
      },
    },
    {
      id: 'question',
      type: 'question' as const,
      durationInFrames: 180,
      transitionToNextFrames: 8,
      transitionType: 'fade' as const,
      props: {
        prompt: qType === 'analogy' ? questionAndExplanation.question.text : 'Berikutnya berapa?',
        visualizer: qType,
      },
    },
    {
      id: 'options',
      type: 'options' as const,
      durationInFrames: 180,
      transitionToNextFrames: 8,
      transitionType: 'fade' as const,
      props: {instruction: 'Pilih sekarang!', stagger: true},
    },
    {
      id: 'explanation',
      type: 'explanation' as const,
      durationInFrames: 300,
      transitionToNextFrames: 8,
      transitionType: 'fade' as const,
      props: {visualizer: qType, showDifferences: qType === 'number-sequence', showStepByStep: true},
    },
    {
      id: 'answer',
      type: 'answer-reveal' as const,
      durationInFrames: 150,
      transitionToNextFrames: 9,
      transitionType: 'fade' as const,
      props: {showConfetti: true, showKeyTakeaway: true},
    },
    {
      id: 'cta',
      type: 'cta' as const,
      durationInFrames: 180,
      transitionToNextFrames: 0,
      transitionType: 'fade' as const,
      props: {
        headline: 'Mau latihan?',
        offer: '110 soal Tryout Gratis BedahSKD',
        categories: ['TWK', 'TIU', 'TKP'],
        durationText: '100 menit',
        benefit: 'Dapatkan peta kelemahanmu.',
        ctaLabel: 'Link di bio, gratis!',
        website: 'bedahskd.online',
        instagram: '@bedahskd.cpns',
      },
    },
  ];

  return {
    ...base,
    video: {...base.video, expectedDurationInFrames: calculateDurationInFrames(scenes)},
    ...questionAndExplanation,
    scenes,
  };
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

export async function listReelSourceFiles(projectRoot: string): Promise<ReelSourceItem[]> {
  const reelsDir = path.join(projectRoot, 'reels');
  if (!existsSync(reelsDir)) return [];
  const entries = (await readdir(reelsDir, {withFileTypes: true}))
    .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
    .map((entry) => entry.name)
    .sort();
  const existing = await discoverContentFiles(projectRoot);
  const existingIds = new Set(existing.map((item) => item.id));

  const items: ReelSourceItem[] = [];
  for (const fileName of entries) {
    try {
      const raw = JSON.parse(await readFile(path.join(reelsDir, fileName), 'utf8'));
      const parsed = ReelConfigSchema.safeParse(raw);
      if (!parsed.success) continue;
      const source = parsed.data;
      const voiceCacheDir = path.join(projectRoot, 'out', `voice-a-${source.id}`);
      const hasCachedVoice = existsSync(path.join(voiceCacheDir, 'voiceover.wav'));
      items.push({
        fileName,
        id: source.id,
        subtes: source.subtes,
        topik: source.topik,
        soal: source.soal,
        hasCachedVoice,
        alreadyImported: existingIds.has(source.id),
      });
    } catch {
      // Skip malformed reel JSON files.
    }
  }
  return items;
}

export async function importReelJsonToContent(
  projectRoot: string,
  fileName: string,
): Promise<{id: string; config: VideoConfig}> {
  const safeFile = path.basename(fileName.trim());
  if (!safeFile.endsWith('.json')) {
    throw new Error('File reel harus berekstensi .json.');
  }
  const sourcePath = resolveSafeSubpath(path.join(projectRoot, 'reels'), safeFile);
  if (!existsSync(sourcePath)) {
    throw new Error(`File reel tidak ditemukan: reels/${safeFile}`);
  }
  const source = ReelConfigSchema.parse(JSON.parse(await readFile(sourcePath, 'utf8')));
  const id = assertValidSlug(source.id);
  const categoryFolder = source.subtes.toLowerCase();
  const targetDir = path.join(projectRoot, 'content', categoryFolder, id);
  const targetFile = path.join(targetDir, 'content.json');
  if (existsSync(targetFile)) {
    throw new Error(`Proyek "${id}" sudah ada di content/${categoryFolder}/${id}/content.json.`);
  }

  const voiceCacheDir = path.join(projectRoot, 'out', `voice-a-${id}`);
  const publicAudioDir = path.join(projectRoot, 'public', 'content', id, 'audio');
  const cachedLines = source.narasi.map((_, idx) => path.join(voiceCacheDir, `line${idx + 1}.wav`));
  const cachedVo = path.join(voiceCacheDir, 'voiceover.wav');

  let durations: number[];
  let voiceoverRel: string | undefined;
  if (cachedLines.every(existsSync) && existsSync(cachedVo)) {
    durations = await Promise.all(
      cachedLines.map(async (file) => {
        const {stdout} = await execFileAsync('ffprobe', [
          '-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file,
        ]);
        return Math.max(2, Number(stdout.trim()) || 4);
      }),
    );
    await mkdir(publicAudioDir, {recursive: true});
    await copyFile(cachedVo, path.join(publicAudioDir, 'voiceover.wav'));
    voiceoverRel = `content/${id}/audio/voiceover.wav`;
  } else {
    // Estimate natural speaking pace (~2.3 words/sec) when Voice A hasn't been synthesized yet.
    durations = source.narasi.map((line) => {
      const words = line.trim().split(/\s+/).filter(Boolean).length;
      return Math.max(3.8, Number((words / 2.3).toFixed(2)));
    });
  }

  const defaultBgMusic = 'content/tiu-deret-angka-001/audio/background-music.wav';
  const hasBgMusic = existsSync(path.join(projectRoot, 'public', defaultBgMusic));
  const v2Config = buildV2ReelConfig(source, {
    voiceover: voiceoverRel ?? '',
    backgroundMusic: hasBgMusic ? defaultBgMusic : '',
    durations,
  });

  const srtRel = `content/${categoryFolder}/${id}/captions.srt`;
  const srtAbs = path.join(targetDir, 'captions.srt');
  await mkdir(targetDir, {recursive: true});
  await writeFile(srtAbs, serializeSrt(v2Config.captions.cues), 'utf8');

  const finalConfig: VideoConfig = {
    ...v2Config,
    status: 'draft',
    audio: {
      ...v2Config.audio,
      voiceover: voiceoverRel,
      backgroundMusic: hasBgMusic ? defaultBgMusic : undefined,
    },
    captions: {
      ...v2Config.captions,
      source: srtRel,
    },
    editorialNotes: [
      `Diimpor dari reels/${safeFile}.`,
      ...(voiceoverRel ? ['Audio Voice A dari cache out/ ikut disalin ke folder publik proyek.'] : ['Belum ada file voiceover; unggah atau pilih audio di tab Audio & Subtitle.']),
    ],
  };

  await writeFile(targetFile, `${JSON.stringify(finalConfig, null, 2)}\n`, 'utf8');
  return {id, config: finalConfig};
}
