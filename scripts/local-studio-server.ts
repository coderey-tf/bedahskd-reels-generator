import {execFile, spawn} from 'node:child_process';
import {existsSync, readFileSync} from 'node:fs';
import {copyFile, mkdir, readdir, readFile, stat, writeFile} from 'node:fs/promises';
import http, {type IncomingMessage, type ServerResponse} from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
import {z} from 'zod';
import {VideoConfigSchema, type VideoConfig} from '../src/schemas/video.schema';
import {
  assertValidSlug,
  createStarterTemplateConfig,
  discoverContentFiles,
  importReelJsonToContent,
  listPublicAudioAssets,
  listReelSourceFiles,
  readStudioPreferences,
  resolveSafeOutputDir,
  resolveSafeSubpath,
  saveProjectAudioFile,
  writeStudioPreferences,
  type DiscoveredContentFile,
} from './lib/local-fs';
import {parseSrt, serializeSrt} from './lib/srt.mjs';
import {validateProjectPayload} from './lib/studio-validation';

const execFileAsync = promisify(execFile);

const MAX_JSON_BYTES = 2 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.aac': 'audio/aac',
  '.ogg': 'audio/ogg',
  '.mp4': 'video/mp4',
  '.srt': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

export type RenderState = 'unrendered' | 'rendered_passed' | 'rendered_failed' | 'rendered_stale' | 'rendered';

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

const CreateProjectBodySchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  category: z.enum(['TIU', 'TWK', 'TKP']),
  topic: z.string().min(1),
  template: z.enum(['question-breakdown', 'concept-explainer']),
  questionType: z.enum(['number-sequence', 'arithmetic', 'analogy']).optional(),
});

const ImportReelBodySchema = z.object({
  fileName: z.string().min(1),
});

const DuplicateProjectBodySchema = z.object({
  newId: z.string().min(1),
  newTitle: z.string().min(1).optional(),
  copyAudio: z.boolean().optional().default(true),
});

const SaveProjectBodySchema = z.object({
  config: z.unknown(),
  srtText: z.string().optional(),
  outputDir: z.string().optional(),
  confirmOverwrite: z.boolean().default(false),
});

const ArchiveBodySchema = z.object({
  archived: z.boolean(),
});

const ValidateBodySchema = z.object({
  config: z.unknown(),
  srtText: z.string().optional(),
});

const UploadAudioBodySchema = z.object({
  fileName: z.string().min(1),
  base64Data: z.string().min(1),
});

const RenderBodySchema = z.object({
  mode: z.enum(['preview', 'final']),
  outputDir: z.string().optional(),
  confirmOverwrite: z.boolean().default(false),
  crf: z.number().int().min(1).max(51).optional(),
  bitrate: z.string().optional(),
});

const ExportBodySchema = z.object({
  outputDir: z.string().optional(),
});

const OpenFolderBodySchema = z.object({
  outputDir: z.string().optional(),
  contentId: z.string().optional(),
});

const PreferencesBodySchema = z.object({
  defaultOutputRoot: z.string().min(1),
});

function isLoopbackHostHeader(host: string | undefined): boolean {
  if (!host) return false;
  return /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host.trim());
}

function isAllowedOriginHeader(origin: string | undefined): boolean {
  if (!origin) return true;
  return /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin.trim());
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

async function readJsonBody(req: IncomingMessage, maxBytes = MAX_JSON_BYTES): Promise<unknown> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > maxBytes) {
      throw new Error(`Payload melebihi batas ukuran (${Math.round(maxBytes / (1024 * 1024))} MB).`);
    }
    chunks.push(buf);
  }
  const text = Buffer.concat(chunks).toString('utf8').trim();
  if (!text) return {};
  return JSON.parse(text);
}

async function runNodeScript(projectRoot: string, args: string[]): Promise<string> {
  const tsxCli = path.join(projectRoot, 'node_modules', 'tsx', 'dist', 'cli.mjs');
  const scriptPath = args[0];
  const isTs = scriptPath.endsWith('.ts');
  const execArgs = isTs ? [tsxCli, ...args] : args;
  const {stdout, stderr} = await execFileAsync(process.execPath, execArgs, {
    cwd: projectRoot,
    maxBuffer: 8 * 1024 * 1024,
  });
  return [stdout, stderr].filter(Boolean).join('\n');
}

async function rebuildContentRegistry(projectRoot: string): Promise<void> {
  await runNodeScript(projectRoot, [path.join('scripts', 'generate-content-registry.mjs')]);
}

async function safeReadJsonFile(filePath: string): Promise<Record<string, unknown> | null> {
  if (!existsSync(filePath)) return null;
  try {
    return JSON.parse(await readFile(filePath, 'utf8')) as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function buildProjectSummary(
  projectRoot: string,
  entry: DiscoveredContentFile,
  prefs: Awaited<ReturnType<typeof readStudioPreferences>>,
) {
  const raw = JSON.parse(await readFile(entry.contentFile, 'utf8')) as Record<string, unknown>;
  const captionsObj = (raw.captions as Record<string, unknown> | undefined) ?? {};
  let srtText = '';
  let latestSourceMtimeMs = entry.mtimeMs;
  if (typeof captionsObj.source === 'string' && captionsObj.source.trim()) {
    try {
      const srtPath = resolveSafeSubpath(projectRoot, captionsObj.source);
      if (existsSync(srtPath)) {
        srtText = await readFile(srtPath, 'utf8');
        const srtStat = await stat(srtPath);
        latestSourceMtimeMs = Math.max(latestSourceMtimeMs, srtStat.mtimeMs);
        captionsObj.cues = parseSrt(srtText);
      }
    } catch {
      // Captured cleanly in validation payload.
    }
  }
  raw.captions = captionsObj;

  const validation = validateProjectPayload({projectRoot, rawConfig: raw, inlineSrtText: srtText || undefined});
  const parsed = VideoConfigSchema.safeParse(raw);
  const config = (parsed.success ? parsed.data : raw) as VideoConfig;

  const customDir = prefs.projectOutputDirs[entry.id];
  const fallbackOut = path.join(prefs.defaultOutputRoot || 'dist', entry.id);
  const {relativeDir, absoluteDir} = resolveSafeOutputDir(projectRoot, customDir || fallbackOut, entry.id);

  const manifest = await safeReadJsonFile(path.join(absoluteDir, 'render-manifest.json'));
  const qualityReport = await safeReadJsonFile(path.join(absoluteDir, 'quality-report.json'));
  const previewQualityReport = await safeReadJsonFile(path.join(absoluteDir, 'preview-quality-report.json'));
  const hasVideo = existsSync(path.join(absoluteDir, 'video.mp4'));
  const hasPreviewVideo = existsSync(path.join(absoluteDir, 'preview-video.mp4'));
  const hasThumbnail = existsSync(path.join(absoluteDir, 'thumbnail.png'));

  let renderState: RenderState = 'unrendered';
  const renderedAt = typeof manifest?.renderedAt === 'string' ? manifest.renderedAt : null;
  if (hasVideo) {
    const renderedMs = renderedAt ? Date.parse(renderedAt) : 0;
    if (renderedMs > 0 && latestSourceMtimeMs > renderedMs + 1500) {
      renderState = 'rendered_stale';
    } else if (qualityReport?.passed === true) {
      renderState = 'rendered_passed';
    } else if (qualityReport?.passed === false) {
      renderState = 'rendered_failed';
    } else {
      renderState = 'rendered';
    }
  }

  let durationFrames = config.video?.expectedDurationInFrames ?? 0;
  if (validation.timeline) durationFrames = validation.timeline.totalDurationInFrames;

  return {
    id: entry.id,
    title: String(raw.title ?? entry.id),
    category: String(raw.category ?? 'TIU'),
    topic: String(raw.topic ?? ''),
    template: String(raw.template ?? 'question-breakdown'),
    questionType: (raw.question as {type?: string} | undefined)?.type ?? null,
    status: String(raw.status ?? 'draft'),
    archived: Boolean(raw.archived),
    durationFrames,
    durationSec: Number((durationFrames / Math.max(1, config.video?.fps ?? 30)).toFixed(2)),
    fps: config.video?.fps ?? 30,
    outputDir: relativeDir,
    renderState,
    renderedAt,
    hasVideo,
    hasPreviewVideo,
    hasThumbnail,
    thumbnailUrl: hasThumbnail
      ? `/api/projects/${entry.id}/artifact?file=thumbnail.png&outDir=${encodeURIComponent(relativeDir)}&t=${Date.now()}`
      : null,
    qaPassed: typeof qualityReport?.passed === 'boolean' ? qualityReport.passed : null,
    validation,
    relativeContentPath: entry.relativeContentPath,
    config,
    srtText,
    manifest,
    qualityReport,
    previewQualityReport,
  };
}

function serveStaticFile(res: ServerResponse, filePath: string, rangeHeader?: string): void {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';
  const data = readFileSync(filePath);
  if (rangeHeader && ext === '.mp4') {
    const match = rangeHeader.match(/bytes=(\d+)-(\d*)/);
    if (match) {
      const start = Number(match[1]);
      const end = match[2] ? Math.min(data.length - 1, Number(match[2])) : data.length - 1;
      if (start < data.length && end >= start) {
        const slice = data.subarray(start, end + 1);
        res.writeHead(206, {
          'Content-Type': contentType,
          'Content-Range': `bytes ${start}-${end}/${data.length}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': slice.length,
        });
        res.end(slice);
        return;
      }
    }
  }
  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': data.length,
    ...(ext === '.mp4' ? {'Accept-Ranges': 'bytes'} : {}),
  });
  res.end(data);
}

export function createStudioServer(projectRoot = process.cwd()) {
  const jobs = new Map<string, StudioJob>();
  const jobListeners = new Map<string, Set<ServerResponse>>();
  const studioDistDir = path.join(projectRoot, 'dist-studio');
  const publicDir = path.join(projectRoot, 'public');

  function emitJobUpdate(job: StudioJob) {
    const listeners = jobListeners.get(job.id);
    if (!listeners) return;
    const payload = `data: ${JSON.stringify(job)}\n\n`;
    for (const client of listeners) {
      client.write(payload);
    }
  }

  function startBackgroundJob(params: {
    contentId: string;
    kind: StudioJob['kind'];
    outputDir: string;
    scriptArgs: string[];
  }): StudioJob {
    const id = `job-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const job: StudioJob = {
      id,
      contentId: params.contentId,
      kind: params.kind,
      outputDir: params.outputDir,
      status: 'running',
      progress: 0,
      logs: [],
      startedAt: new Date().toISOString(),
    };
    jobs.set(id, job);

    const tsxCli = path.join(projectRoot, 'node_modules', 'tsx', 'dist', 'cli.mjs');
    const child = spawn(process.execPath, [tsxCli, ...params.scriptArgs], {
      cwd: projectRoot,
      env: process.env,
    });

    const appendLine = (rawLine: string) => {
      const line = rawLine.trim();
      if (!line) return;
      const pctMatch = line.match(/Render progress:\s*([0-9.]+)%/);
      if (pctMatch) {
        job.progress = Math.min(100, Number(pctMatch[1]));
      } else {
        job.logs.push(line);
        if (job.logs.length > 500) job.logs.shift();
      }
      emitJobUpdate(job);
    };

    let stdoutBuf = '';
    child.stdout.on('data', (chunk: Buffer) => {
      stdoutBuf += chunk.toString('utf8');
      const parts = stdoutBuf.split(/\r?\n|\r/);
      stdoutBuf = parts.pop() ?? '';
      for (const p of parts) appendLine(p);
    });
    let stderrBuf = '';
    child.stderr.on('data', (chunk: Buffer) => {
      stderrBuf += chunk.toString('utf8');
      const parts = stderrBuf.split(/\r?\n|\r/);
      stderrBuf = parts.pop() ?? '';
      for (const p of parts) appendLine(p);
    });

    child.on('close', (code) => {
      if (stdoutBuf.trim()) appendLine(stdoutBuf);
      if (stderrBuf.trim()) appendLine(stderrBuf);
      job.finishedAt = new Date().toISOString();
      if (code === 0) {
        job.status = 'succeeded';
        job.progress = 100;
      } else {
        job.status = 'failed';
        job.error = `Proses berakhir dengan kode ${code ?? 'unknown'}.`;
      }
      emitJobUpdate(job);
    });

    child.on('error', (error) => {
      job.status = 'failed';
      job.finishedAt = new Date().toISOString();
      job.error = error.message;
      job.logs.push(error.message);
      emitJobUpdate(job);
    });

    return job;
  }

  return http.createServer(async (req, res) => {
    try {
      if (!isLoopbackHostHeader(req.headers.host) || !isAllowedOriginHeader(req.headers.origin)) {
        sendJson(res, 403, {error: 'Akses ditolak: Studio hanya melayani koneksi lokal (localhost/127.0.0.1).'});
        return;
      }

      const url = new URL(req.url ?? '/', `http://${req.headers.host}`);
      const pathname = url.pathname;
      const method = (req.method ?? 'GET').toUpperCase();

      if (method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
      }

      if (pathname === '/api/preferences') {
        if (method === 'GET') {
          sendJson(res, 200, await readStudioPreferences(projectRoot));
          return;
        }
        if (method === 'PUT') {
          const body = PreferencesBodySchema.parse(await readJsonBody(req));
          resolveSafeOutputDir(projectRoot, body.defaultOutputRoot, 'sample-check');
          const prefs = await readStudioPreferences(projectRoot);
          prefs.defaultOutputRoot = body.defaultOutputRoot.trim().replace(/^[/\\]+/, '');
          await writeStudioPreferences(projectRoot, prefs);
          sendJson(res, 200, prefs);
          return;
        }
      }

      if (pathname === '/api/projects' && method === 'GET') {
        const prefs = await readStudioPreferences(projectRoot);
        const discovered = await discoverContentFiles(projectRoot);
        const projects = await Promise.all(discovered.map((entry) => buildProjectSummary(projectRoot, entry, prefs)));
        sendJson(res, 200, {projects, defaultOutputRoot: prefs.defaultOutputRoot});
        return;
      }

      if (pathname === '/api/reels-sources' && method === 'GET') {
        const items = await listReelSourceFiles(projectRoot);
        sendJson(res, 200, {items});
        return;
      }

      if (pathname === '/api/reels-import' && method === 'POST') {
        const body = ImportReelBodySchema.parse(await readJsonBody(req));
        const imported = await importReelJsonToContent(projectRoot, body.fileName);
        await rebuildContentRegistry(projectRoot);
        sendJson(res, 201, imported);
        return;
      }

      if (pathname === '/api/projects' && method === 'POST') {
        const body = CreateProjectBodySchema.parse(await readJsonBody(req));
        const safeId = assertValidSlug(body.id);
        const discovered = await discoverContentFiles(projectRoot);
        if (discovered.some((item) => item.id === safeId)) {
          sendJson(res, 409, {error: `Proyek dengan ID "${safeId}" sudah ada.`});
          return;
        }
        const config = createStarterTemplateConfig(body);
        const catFolder = body.category.toLowerCase();
        const targetDir = path.join(projectRoot, 'content', catFolder, safeId);
        await mkdir(targetDir, {recursive: true});
        await mkdir(path.join(projectRoot, 'public', 'content', safeId, 'audio'), {recursive: true});
        const starterSrt = serializeSrt([
          {index: 1, startMs: 200, endMs: 2400, text: config.title},
        ]);
        await writeFile(path.join(targetDir, 'captions.srt'), starterSrt, 'utf8');
        await writeFile(path.join(targetDir, 'content.json'), `${JSON.stringify(config, null, 2)}\n`, 'utf8');
        await rebuildContentRegistry(projectRoot);
        sendJson(res, 201, {id: safeId, config});
        return;
      }

      const projectMatch = pathname.match(/^\/api\/projects\/([a-z0-9-]+)(?:\/([a-z-]+))?$/);
      if (projectMatch) {
        const contentId = assertValidSlug(projectMatch[1]);
        const action = projectMatch[2];
        const discovered = await discoverContentFiles(projectRoot);
        const targetEntry = discovered.find((item) => item.id === contentId);
        if (!targetEntry) {
          sendJson(res, 404, {error: `Proyek "${contentId}" tidak ditemukan.`});
          return;
        }
        const prefs = await readStudioPreferences(projectRoot);

        if (!action && method === 'GET') {
          const summary = await buildProjectSummary(projectRoot, targetEntry, prefs);
          const audioFiles = await listPublicAudioAssets(projectRoot, contentId);
          sendJson(res, 200, {...summary, audioFiles});
          return;
        }

        if (!action && method === 'PUT') {
          const body = SaveProjectBodySchema.parse(await readJsonBody(req));
          if (!body.confirmOverwrite) {
            sendJson(res, 409, {
              needsOverwriteConfirmation: true,
              error: 'Konfirmasi diperlukan sebelum menimpa content.json dan captions.srt.',
            });
            return;
          }

          const validation = validateProjectPayload({
            projectRoot,
            rawConfig: body.config,
            inlineSrtText: body.srtText,
          });
          const parsed = VideoConfigSchema.safeParse(body.config);
          if (!parsed.success) {
            sendJson(res, 400, {
              error: 'Konfigurasi konten tidak valid menurut schema Zod.',
              issues: validation.issues,
            });
            return;
          }

          const nextConfig: VideoConfig = {...parsed.data, id: contentId};
          if (typeof body.srtText === 'string') {
            const cues = body.srtText.trim() ? parseSrt(body.srtText) : [];
            const captionPath = nextConfig.captions.source
              ? resolveSafeSubpath(projectRoot, nextConfig.captions.source)
              : path.join(targetEntry.contentDir, 'captions.srt');
            await mkdir(path.dirname(captionPath), {recursive: true});
            await writeFile(captionPath, cues.length ? serializeSrt(cues) : '', 'utf8');
            nextConfig.captions = {
              ...nextConfig.captions,
              source: path.relative(projectRoot, captionPath).split(path.sep).join('/'),
              cues,
            };
          }

          const toWrite = {...nextConfig} as Record<string, unknown>;
          if (nextConfig.captions.source) {
            toWrite.captions = {
              source: nextConfig.captions.source,
              style: nextConfig.captions.style,
              enabled: nextConfig.captions.enabled,
              position: nextConfig.captions.position,
            };
          }
          await writeFile(targetEntry.contentFile, `${JSON.stringify(toWrite, null, 2)}\n`, 'utf8');

          const hashtags = nextConfig.social.hashtags.join(' ');
          const socialTxt = [nextConfig.social.caption.trim(), hashtags].filter(Boolean).join('\n\n') + '\n';
          await writeFile(path.join(targetEntry.contentDir, 'social-caption.txt'), socialTxt, 'utf8');

          if (body.outputDir !== undefined) {
            const {relativeDir} = resolveSafeOutputDir(projectRoot, body.outputDir, contentId);
            prefs.projectOutputDirs[contentId] = relativeDir;
            await writeStudioPreferences(projectRoot, prefs);
          }

          await rebuildContentRegistry(projectRoot);
          const refreshed = await buildProjectSummary(projectRoot, targetEntry, prefs);
          sendJson(res, 200, refreshed);
          return;
        }

        if (action === 'duplicate' && method === 'POST') {
          const body = DuplicateProjectBodySchema.parse(await readJsonBody(req));
          const newId = assertValidSlug(body.newId);
          if (discovered.some((item) => item.id === newId)) {
            sendJson(res, 409, {error: `Slug "${newId}" sudah dipakai proyek lain.`});
            return;
          }

          const rawOrig = JSON.parse(await readFile(targetEntry.contentFile, 'utf8')) as Record<string, unknown>;
          const newDir = path.join(projectRoot, 'content', targetEntry.categoryFolder, newId);
          await mkdir(newDir, {recursive: true});
          await mkdir(path.join(projectRoot, 'public', 'content', newId, 'audio'), {recursive: true});

          const cloned: Record<string, unknown> = structuredClone(rawOrig);
          cloned.id = newId;
          cloned.status = 'draft';
          cloned.archived = false;
          cloned.title = body.newTitle?.trim() || `${String(rawOrig.title ?? newId)} (Salinan)`;

          const captionsObj = (cloned.captions as Record<string, unknown> | undefined) ?? {};
          if (typeof captionsObj.source === 'string' && captionsObj.source.trim()) {
            const origSrt = resolveSafeSubpath(projectRoot, captionsObj.source);
            if (existsSync(origSrt)) {
              await copyFile(origSrt, path.join(newDir, 'captions.srt'));
              captionsObj.source = path
                .relative(projectRoot, path.join(newDir, 'captions.srt'))
                .split(path.sep)
                .join('/');
            }
          }
          cloned.captions = captionsObj;

          if (body.copyAudio) {
            const origAudioDir = path.join(projectRoot, 'public', 'content', contentId, 'audio');
            const newAudioDir = path.join(projectRoot, 'public', 'content', newId, 'audio');
            if (existsSync(origAudioDir)) {
              const files = await readdir(origAudioDir);
              for (const f of files) {
                await copyFile(path.join(origAudioDir, f), path.join(newAudioDir, f));
              }
            }
            const audioObj = (cloned.audio as Record<string, unknown> | undefined) ?? {};
            for (const key of ['voiceover', 'backgroundMusic', 'referenceMix']) {
              if (typeof audioObj[key] === 'string' && audioObj[key]!.startsWith(`content/${contentId}/`)) {
                audioObj[key] = audioObj[key]!.replace(`content/${contentId}/`, `content/${newId}/`);
              }
            }
            if (Array.isArray(audioObj.soundEffects)) {
              audioObj.soundEffects = audioObj.soundEffects.map((sfx: Record<string, unknown>) =>
                typeof sfx.src === 'string' && sfx.src.startsWith(`content/${contentId}/`)
                  ? {...sfx, src: sfx.src.replace(`content/${contentId}/`, `content/${newId}/`)}
                  : sfx,
              );
            }
            cloned.audio = audioObj;
          }

          await writeFile(path.join(newDir, 'content.json'), `${JSON.stringify(cloned, null, 2)}\n`, 'utf8');
          const origSocial = path.join(targetEntry.contentDir, 'social-caption.txt');
          if (existsSync(origSocial)) {
            await copyFile(origSocial, path.join(newDir, 'social-caption.txt'));
          }
          await rebuildContentRegistry(projectRoot);
          sendJson(res, 201, {id: newId, config: cloned});
          return;
        }

        if (action === 'archive' && method === 'POST') {
          const body = ArchiveBodySchema.parse(await readJsonBody(req));
          const raw = JSON.parse(await readFile(targetEntry.contentFile, 'utf8')) as Record<string, unknown>;
          raw.archived = body.archived;
          await writeFile(targetEntry.contentFile, `${JSON.stringify(raw, null, 2)}\n`, 'utf8');
          await rebuildContentRegistry(projectRoot);
          sendJson(res, 200, {id: contentId, archived: body.archived});
          return;
        }

        if (action === 'validate' && method === 'POST') {
          const body = ValidateBodySchema.parse(await readJsonBody(req));
          const result = validateProjectPayload({
            projectRoot,
            rawConfig: body.config,
            inlineSrtText: body.srtText,
          });
          sendJson(res, 200, result);
          return;
        }

        if (action === 'upload-audio' && method === 'POST') {
          const body = UploadAudioBodySchema.parse(await readJsonBody(req, MAX_UPLOAD_BYTES + 1024 * 1024));
          const cleaned = body.base64Data.replace(/^data:[^;]+;base64,/, '');
          const buffer = Buffer.from(cleaned, 'base64');
          if (buffer.length > MAX_UPLOAD_BYTES) {
            sendJson(res, 413, {error: 'Ukuran file audio melebihi batas 50 MB.'});
            return;
          }
          const relativePath = await saveProjectAudioFile(projectRoot, contentId, body.fileName, buffer);
          const audioFiles = await listPublicAudioAssets(projectRoot, contentId);
          sendJson(res, 201, {relativePath, audioFiles});
          return;
        }

        if (action === 'export' && method === 'POST') {
          const body = ExportBodySchema.parse(await readJsonBody(req));
          const preferred = prefs.projectOutputDirs[contentId] || path.join(prefs.defaultOutputRoot || 'dist', contentId);
          const {relativeDir} = resolveSafeOutputDir(projectRoot, body.outputDir ?? preferred, contentId);
          const outputLog = await runNodeScript(projectRoot, [
            path.join('scripts', 'export-content.ts'),
            '--content',
            contentId,
            '--out-dir',
            relativeDir,
          ]);
          sendJson(res, 200, {outputDir: relativeDir, log: outputLog});
          return;
        }

        if (action === 'render' && method === 'POST') {
          const body = RenderBodySchema.parse(await readJsonBody(req));
          const summary = await buildProjectSummary(projectRoot, targetEntry, prefs);
          if (!summary.validation.valid) {
            sendJson(res, 400, {
              error: 'Konten belum valid. Perbaiki error validasi terlebih dahulu sebelum merender.',
              issues: summary.validation.issues,
            });
            return;
          }
          const preferred = prefs.projectOutputDirs[contentId] || path.join(prefs.defaultOutputRoot || 'dist', contentId);
          const {relativeDir, absoluteDir} = resolveSafeOutputDir(projectRoot, body.outputDir ?? preferred, contentId);
          const targetFile = path.join(absoluteDir, body.mode === 'preview' ? 'preview-video.mp4' : 'video.mp4');
          if (body.mode === 'final' && existsSync(targetFile) && !body.confirmOverwrite) {
            sendJson(res, 409, {
              needsOverwriteConfirmation: true,
              existingPath: relativeDir,
              error: `Hasil render final sudah ada di "${relativeDir}/video.mp4". Konfirmasi diperlukan untuk menimpa.`,
            });
            return;
          }

          if (body.outputDir) {
            prefs.projectOutputDirs[contentId] = relativeDir;
            await writeStudioPreferences(projectRoot, prefs);
          }

          const scriptArgs = [path.join('scripts', 'render-content.ts'), '--content', contentId, '--out-dir', relativeDir];
          if (body.mode === 'preview') scriptArgs.push('--preview');
          if (body.confirmOverwrite && body.mode === 'final') scriptArgs.push('--overwrite');
          if (body.crf !== undefined) scriptArgs.push('--crf', String(body.crf));
          else if (body.bitrate) scriptArgs.push('--bitrate', body.bitrate);

          const job = startBackgroundJob({
            contentId,
            kind: body.mode,
            outputDir: relativeDir,
            scriptArgs,
          });
          sendJson(res, 202, {job});
          return;
        }

        if (action === 'qa' && method === 'POST') {
          const body = ExportBodySchema.parse(await readJsonBody(req));
          const preferred = prefs.projectOutputDirs[contentId] || path.join(prefs.defaultOutputRoot || 'dist', contentId);
          const {relativeDir, absoluteDir} = resolveSafeOutputDir(projectRoot, body.outputDir ?? preferred, contentId);
          if (!existsSync(path.join(absoluteDir, 'video.mp4'))) {
            sendJson(res, 404, {error: `File "${relativeDir}/video.mp4" belum dirender.`});
            return;
          }
          const job = startBackgroundJob({
            contentId,
            kind: 'qa',
            outputDir: relativeDir,
            scriptArgs: [path.join('scripts', 'quality-check.ts'), '--content', contentId, '--out-dir', relativeDir],
          });
          sendJson(res, 202, {job});
          return;
        }

        if (action === 'artifact' && method === 'GET') {
          const requestedFile = url.searchParams.get('file') ?? '';
          const outDirParam = url.searchParams.get('outDir') ?? undefined;
          const allowedFiles = new Set([
            'thumbnail.png',
            'video.mp4',
            'preview-video.mp4',
            'quality-report.json',
            'preview-quality-report.json',
            'render-manifest.json',
            'captions.srt',
            'social-caption.txt',
          ]);
          if (!allowedFiles.has(requestedFile)) {
            sendJson(res, 403, {error: 'Akses file output tidak diizinkan.'});
            return;
          }
          const preferred = prefs.projectOutputDirs[contentId] || path.join(prefs.defaultOutputRoot || 'dist', contentId);
          const {absoluteDir} = resolveSafeOutputDir(projectRoot, outDirParam || preferred, contentId);
          const artifactPath = resolveSafeSubpath(absoluteDir, requestedFile);
          if (!existsSync(artifactPath)) {
            sendJson(res, 404, {error: `Artifact "${requestedFile}" belum tersedia.`});
            return;
          }
          serveStaticFile(res, artifactPath, req.headers.range);
          return;
        }
      }

      const jobMatch = pathname.match(/^\/api\/jobs\/([a-z0-9-]+)(?:\/(stream))?$/);
      if (jobMatch && method === 'GET') {
        const job = jobs.get(jobMatch[1]);
        if (!job) {
          sendJson(res, 404, {error: 'Job tidak ditemukan.'});
          return;
        }
        if (jobMatch[2] === 'stream') {
          res.writeHead(200, {
            'Content-Type': 'text/event-stream; charset=utf-8',
            'Cache-Control': 'no-cache',
            Connection: 'keep-alive',
          });
          res.write(`data: ${JSON.stringify(job)}\n\n`);
          if (job.status !== 'running') {
            res.end();
            return;
          }
          const set = jobListeners.get(job.id) ?? new Set<ServerResponse>();
          set.add(res);
          jobListeners.set(job.id, set);
          req.on('close', () => {
            set.delete(res);
          });
          return;
        }
        sendJson(res, 200, job);
        return;
      }

      if (pathname === '/api/system/open-folder' && method === 'POST') {
        const body = OpenFolderBodySchema.parse(await readJsonBody(req));
        const contentId = body.contentId ? assertValidSlug(body.contentId) : 'studio-output';
        const {absoluteDir, relativeDir} = resolveSafeOutputDir(projectRoot, body.outputDir, contentId);
        await mkdir(absoluteDir, {recursive: true});
        if (process.platform === 'win32') {
          spawn('explorer.exe', [absoluteDir], {detached: true, stdio: 'ignore'}).unref();
        } else if (process.platform === 'darwin') {
          spawn('open', [absoluteDir], {detached: true, stdio: 'ignore'}).unref();
        } else {
          spawn('xdg-open', [absoluteDir], {detached: true, stdio: 'ignore'}).unref();
        }
        sendJson(res, 200, {opened: relativeDir});
        return;
      }

      if (pathname.startsWith('/api/')) {
        sendJson(res, 404, {error: `Endpoint API tidak dikenal: ${pathname}`});
        return;
      }

      // Serve public/ assets (used by Remotion staticFile() during live preview playback).
      const relRequest = decodeURIComponent(pathname).replace(/^\/+/, '');
      if (relRequest) {
        try {
          const publicCandidate = resolveSafeSubpath(publicDir, relRequest);
          if (existsSync(publicCandidate)) {
            const st = await stat(publicCandidate);
            if (st.isFile()) {
              serveStaticFile(res, publicCandidate, req.headers.range);
              return;
            }
          }
        } catch {
          // Fall through to studio static UI lookup.
        }
      }

      if (existsSync(studioDistDir)) {
        const uiTarget = relRequest
          ? resolveSafeSubpath(studioDistDir, relRequest)
          : path.join(studioDistDir, 'index.html');
        if (existsSync(uiTarget) && (await stat(uiTarget)).isFile()) {
          serveStaticFile(res, uiTarget);
          return;
        }
        const indexHtml = path.join(studioDistDir, 'index.html');
        if (existsSync(indexHtml)) {
          serveStaticFile(res, indexHtml);
          return;
        }
      }

      sendJson(res, 404, {
        error: 'Bundle UI belum dibuat. Jalankan `pnpm run build:ui` atau jalankan mode dev via `pnpm run dev:ui`.',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const status =
        error instanceof z.ZodError
          ? 400
          : /tidak valid|tidak aman|keluar dari|tidak diizinkan|melebihi/i.test(message)
            ? 400
            : 500;
      sendJson(res, status, {error: message});
    }
  });
}

const isEntrypoint =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isEntrypoint) {
  const portFlag = process.argv.indexOf('--port');
  const port = portFlag >= 0 ? Number(process.argv[portFlag + 1]) : Number(process.env.STUDIO_PORT ?? 4173);
  const projectRoot = process.cwd();
  const server = createStudioServer(projectRoot);
  server.listen(port, '127.0.0.1', () => {
    console.log(`BedahSKD Studio lokal aktif di http://127.0.0.1:${port} (loopback only)`);
  });
}
