import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import type {AddressInfo} from 'node:net';
import os from 'node:os';
import path from 'node:path';
import {afterAll, beforeAll, describe, expect, it} from 'vitest';
import {resolveSafeOutputDir, resolveSafeSubpath} from '../../scripts/lib/local-fs';
import {validateProjectPayload} from '../../scripts/lib/studio-validation';
import {createStudioServer} from '../../scripts/local-studio-server';

describe('local studio filesystem guards & loopback API', () => {
  let tmpRoot = '';
  let server: ReturnType<typeof createStudioServer>;
  let baseUrl = '';

  beforeAll(async () => {
    tmpRoot = mkdtempSync(path.join(os.tmpdir(), 'bedahskd-studio-test-'));
    mkdirSync(path.join(tmpRoot, 'content', 'tiu', 'tiu-sample-001'), {recursive: true});
    mkdirSync(path.join(tmpRoot, 'public', 'content', 'tiu-sample-001', 'audio'), {recursive: true});
    mkdirSync(path.join(tmpRoot, 'scripts'), {recursive: true});
    mkdirSync(path.join(tmpRoot, 'node_modules', 'tsx', 'dist'), {recursive: true});

    // Minimal generator stub so save/create/duplicate registry rebuild succeeds quickly in isolated temp root.
    writeFileSync(path.join(tmpRoot, 'scripts', 'generate-content-registry.mjs'), 'process.exit(0);\n', 'utf8');

    const sampleContent = {
      schemaVersion: '1.0.0',
      id: 'tiu-sample-001',
      status: 'draft',
      title: 'Sample Deret',
      category: 'TIU',
      topic: 'Deret Angka',
      template: 'question-breakdown',
      video: {width: 1080, height: 1920, fps: 30, expectedDurationInFrames: 1099},
      brand: {theme: 'bedahskd', mascot: true, progressBar: true},
      audio: {voiceoverVolume: 1, musicVolume: 0.12, ducking: true, soundEffects: []},
      question: {
        type: 'number-sequence',
        text: 'Berapa angka berikutnya?',
        numbers: [2, 5, 10, 17, 26],
        options: [
          {label: 'A', value: 33},
          {label: 'B', value: 35},
          {label: 'C', value: 37},
          {label: 'D', value: 39},
          {label: 'E', value: 41},
        ],
        correctAnswer: 'C',
      },
      explanation: {
        type: 'number-sequence',
        differences: [3, 5, 7, 9],
        nextDifference: 11,
        result: 37,
        steps: ['Cari selisihnya.', 'Tambah 11 = 37.'],
        keyTakeaway: 'Pola konsisten.',
      },
      scenes: [
        {id: 'hook', type: 'hook', durationInFrames: 150, transitionToNextFrames: 8, props: {}},
        {id: 'question', type: 'question', durationInFrames: 180, transitionToNextFrames: 8, props: {}},
        {id: 'options', type: 'options', durationInFrames: 180, transitionToNextFrames: 8, props: {}},
        {id: 'explanation', type: 'explanation', durationInFrames: 300, transitionToNextFrames: 8, props: {}},
        {id: 'answer', type: 'answer-reveal', durationInFrames: 150, transitionToNextFrames: 9, props: {}},
        {id: 'cta', type: 'cta', durationInFrames: 180, transitionToNextFrames: 0, props: {website: 'bedahskd.online'}},
      ],
      captions: {source: 'content/tiu/tiu-sample-001/captions.srt', style: 'sentence', enabled: true, position: 'lower'},
      social: {caption: 'Tes', hashtags: ['#BedahSKD'], website: 'bedahskd.online', instagram: '@bedahskd.cpns'},
      editorialNotes: ['Draft test'],
    };

    writeFileSync(
      path.join(tmpRoot, 'content', 'tiu', 'tiu-sample-001', 'content.json'),
      JSON.stringify(sampleContent, null, 2),
      'utf8',
    );
    writeFileSync(
      path.join(tmpRoot, 'content', 'tiu', 'tiu-sample-001', 'captions.srt'),
      '1\n00:00:00,200 --> 00:00:02,200\nDeret ini mudah.\n',
      'utf8',
    );

    server = createStudioServer(tmpRoot);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    rmSync(tmpRoot, {recursive: true, force: true});
  });

  it('blocks path traversal and protected source directories', () => {
    expect(() => resolveSafeSubpath(tmpRoot, '../../etc/passwd')).toThrow();
    expect(() => resolveSafeOutputDir(tmpRoot, 'src/hacked', 'tiu-sample-001')).toThrow();
    expect(() => resolveSafeOutputDir(tmpRoot, 'content/tiu', 'tiu-sample-001')).toThrow();
    const validOut = resolveSafeOutputDir(tmpRoot, 'dist/custom-batch', 'tiu-sample-001');
    expect(validOut.relativeDir).toBe('dist/custom-batch');
  });

  it('rejects non-loopback Origin requests with HTTP 403', async () => {
    const res = await fetch(`${baseUrl}/api/projects`, {
      headers: {Origin: 'https://evil.example.com'},
    });
    expect(res.status).toBe(403);
  });

  it('lists, validates, requires save overwrite confirmation, duplicates, and archives projects', async () => {
    const listRes = await fetch(`${baseUrl}/api/projects`);
    expect(listRes.status).toBe(200);
    const listJson = (await listRes.json()) as {projects: Array<{id: string; status: string; durationFrames: number}>};
    expect(listJson.projects).toHaveLength(1);
    expect(listJson.projects[0].id).toBe('tiu-sample-001');
    expect(listJson.projects[0].durationFrames).toBe(1099);

    const detailRes = await fetch(`${baseUrl}/api/projects/tiu-sample-001`);
    const detail = (await detailRes.json()) as {config: Record<string, unknown>; srtText: string};

    // Save without confirmOverwrite returns 409 conflict.
    const blockedSave = await fetch(`${baseUrl}/api/projects/tiu-sample-001`, {
      method: 'PUT',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({config: detail.config, srtText: detail.srtText, confirmOverwrite: false}),
    });
    expect(blockedSave.status).toBe(409);

    // Duplicate sample project cleanly.
    const dupRes = await fetch(`${baseUrl}/api/projects/tiu-sample-001/duplicate`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({newId: 'tiu-sample-002', copyAudio: false}),
    });
    expect(dupRes.status).toBe(201);

    // Archive duplicated project.
    const arcRes = await fetch(`${baseUrl}/api/projects/tiu-sample-002/archive`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({archived: true}),
    });
    expect(arcRes.status).toBe(200);

    // Validation detects SRT ordering error and mismatched answer cleanly.
    const badConfig = structuredClone(detail.config) as {question: {correctAnswer: string}};
    badConfig.question.correctAnswer = 'A';
    const val = validateProjectPayload({
      projectRoot: tmpRoot,
      rawConfig: badConfig,
      inlineSrtText: '1\n00:00:04,000 --> 00:00:05,000\nCue 1\n\n2\n00:00:02,000 --> 00:00:03,000\nCue 2\n',
    });
    expect(val.valid).toBe(false);
    expect(val.issues.some((i) => i.path === 'question.correctAnswer')).toBe(true);
    expect(val.issues.some((i) => i.path === 'captions.cues')).toBe(true);
  });

  it('creates verbal/text (analogy) projects and lists reels sources safely', async () => {
    const createRes = await fetch(`${baseUrl}/api/projects`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        id: 'twk-pancasila-001',
        title: 'Bedah Soal Pancasila',
        category: 'TWK',
        topic: 'Pengamalan Pancasila',
        template: 'question-breakdown',
        questionType: 'analogy',
      }),
    });
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as {id: string; config: {question: {type: string}; category: string}};
    expect(created.id).toBe('twk-pancasila-001');
    expect(created.config.category).toBe('TWK');
    expect(created.config.question.type).toBe('analogy');

    const reelsRes = await fetch(`${baseUrl}/api/reels-sources`);
    expect(reelsRes.status).toBe(200);
    const reelsJson = (await reelsRes.json()) as {items: unknown[]};
    expect(Array.isArray(reelsJson.items)).toBe(true);
  });
});
