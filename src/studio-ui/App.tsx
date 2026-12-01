import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import type {PlayerRef} from '@remotion/player';
import {buildTimeline} from '../engine/timeline/timeline.mjs';
import {VideoConfigSchema, type CaptionCue, type VideoConfig} from '../schemas/video.schema';
import {studioApi} from './api';
import {AudioCaptionsTab} from './components/AudioCaptionsTab';
import {CtaSocialTab} from './components/CtaSocialTab';
import {GeneralContentTab} from './components/GeneralContentTab';
import {PreviewPanel} from './components/PreviewPanel';
import {ProjectLibraryPage} from './components/ProjectLibraryPage';
import {RenderQaDrawer} from './components/RenderQaDrawer';
import {TimelineScenesTab} from './components/TimelineScenesTab';
import {issuesForPrefix, type ProjectSummary, type StudioFieldIssue, type StudioJob, type ValidationResult} from './types';

type EditorTab = 'content' | 'timeline' | 'audio' | 'cta';

interface ConfirmDialogState {
  title: string;
  body: string;
  confirmLabel: string;
  onConfirm: () => Promise<void> | void;
}

function readHashProjectId(): string | null {
  const m = window.location.hash.match(/^#project=([a-z0-9-]+)$/);
  return m ? m[1] : null;
}

export const App: React.FC = () => {
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [defaultOutputRoot, setDefaultOutputRoot] = useState('dist');
  const [activeId, setActiveId] = useState<string | null>(() => readHashProjectId());
  const [activeProject, setActiveProject] = useState<ProjectSummary | null>(null);
  const [draftConfig, setDraftConfig] = useState<VideoConfig | null>(null);
  const [draftSrt, setDraftSrt] = useState('');
  const [draftOutputDir, setDraftOutputDir] = useState('');
  const [dirty, setDirty] = useState(false);
  const [tab, setTab] = useState<EditorTab>('content');
  const [subtitlePreview, setSubtitlePreview] = useState(true);
  const [serverValidation, setServerValidation] = useState<ValidationResult | null>(null);
  const [activeJob, setActiveJob] = useState<StudioJob | null>(null);
  const [toast, setToast] = useState<{text: string; tone: 'info' | 'error'} | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const [loading, setLoading] = useState(true);

  const playerRef = useRef<PlayerRef>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  const notify = useCallback((text: string, tone: 'info' | 'error' = 'info') => {
    setToast({text, tone});
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  const loadProjects = useCallback(async () => {
    try {
      const data = await studioApi.listProjects();
      setProjects(data.projects);
      setDefaultOutputRoot(data.defaultOutputRoot);
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error), 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  const openProject = useCallback(
    async (id: string) => {
      try {
        const detail = await studioApi.getProject(id);
        setActiveId(id);
        window.location.hash = `#project=${id}`;
        setActiveProject(detail);
        setDraftConfig(detail.config);
        setDraftSrt(detail.srtText);
        setDraftOutputDir(detail.outputDir);
        setSubtitlePreview(detail.config.captions.enabled);
        setServerValidation(detail.validation);
        setDirty(false);
      } catch (error) {
        notify(error instanceof Error ? error.message : String(error), 'error');
      }
    },
    [notify],
  );

  useEffect(() => {
    void loadProjects();
    const initial = readHashProjectId();
    if (initial) void openProject(initial);
  }, [loadProjects, openProject]);

  useEffect(() => {
    const onHash = () => {
      const id = readHashProjectId();
      if (!id) {
        setActiveId(null);
        setActiveProject(null);
        setDraftConfig(null);
      } else if (id !== activeId) {
        void openProject(id);
      }
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [activeId, openProject]);

  useEffect(() => {
    return () => {
      eventSourceRef.current?.close();
    };
  }, []);

  const liveValidation = useMemo<ValidationResult>(() => {
    if (!draftConfig) {
      return {valid: true, issues: [], warnings: [], timeline: null, missingAssets: []};
    }
    const issues: StudioFieldIssue[] = [];
    const warnings: string[] = [];
    const parsed = VideoConfigSchema.safeParse(draftConfig);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        issues.push({path: issue.path.join('.') || '(root)', message: issue.message});
      }
    }
    let timeline: ValidationResult['timeline'] = null;
    try {
      timeline = buildTimeline(draftConfig.scenes) as unknown as ValidationResult['timeline'];
    } catch (err) {
      issues.push({path: 'scenes', message: err instanceof Error ? err.message : String(err)});
    }
    if (serverValidation?.missingAssets?.length) {
      for (const m of serverValidation.missingAssets) {
        if (
          m === draftConfig.audio.voiceover ||
          m === draftConfig.audio.backgroundMusic ||
          draftConfig.audio.soundEffects.some((s) => s.src === m)
        ) {
          issues.push({path: 'audio', message: `Aset audio belum tersedia di public/: ${m}`});
        }
      }
    }
    if (draftConfig.status !== 'approved') {
      warnings.push(`Status editorial "${draftConfig.status}" (render tidak otomatis menyetujui publikasi).`);
    }
    return {
      valid: issues.length === 0,
      issues,
      warnings,
      timeline,
      missingAssets: serverValidation?.missingAssets ?? [],
    };
  }, [draftConfig, serverValidation]);

  const updateConfig = (next: VideoConfig) => {
    setDraftConfig(next);
    setDirty(true);
  };

  const handleSave = async () => {
    if (!activeProject || !draftConfig) return;
    setConfirmDialog({
      title: 'Konfirmasi Simpan ke File Sumber',
      body: `Simpan perubahan ke "${activeProject.relativeContentPath}" dan file subtitle terkait? Aksi ini menimpa konfigurasi tersimpan sebelumnya.`,
      confirmLabel: 'Ya, Simpan Perubahan',
      onConfirm: async () => {
        setConfirmDialog(null);
        try {
          const saved = await studioApi.saveProject(activeProject.id, {
            config: draftConfig,
            srtText: draftSrt,
            outputDir: draftOutputDir,
            confirmOverwrite: true,
          });
          setActiveProject(saved);
          setDraftConfig(saved.config);
          setDraftSrt(saved.srtText);
          setDraftOutputDir(saved.outputDir);
          setServerValidation(saved.validation);
          setDirty(false);
          await loadProjects();
          notify(`Proyek "${saved.id}" tersimpan dan registry diperbarui.`);
        } catch (error) {
          const err = error as Error & {payload?: {issues?: StudioFieldIssue[]}};
          if (err.payload?.issues) {
            setServerValidation({
              valid: false,
              issues: err.payload.issues,
              warnings: [],
              timeline: liveValidation.timeline,
              missingAssets: [],
            });
          }
          notify(err.message, 'error');
        }
      },
    });
  };

  const handleServerValidate = async () => {
    if (!activeProject || !draftConfig) return;
    try {
      const res = await studioApi.validateProject(activeProject.id, draftConfig, draftSrt);
      setServerValidation(res);
      notify(res.valid ? 'Validasi berhasil: semua field, timeline, aset, dan SRT valid.' : `Ditemukan ${res.issues.length} masalah validasi.`, res.valid ? 'info' : 'error');
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error), 'error');
    }
  };

  const subscribeJob = (job: StudioJob) => {
    setActiveJob(job);
    eventSourceRef.current?.close();
    const es = new EventSource(`/api/jobs/${job.id}/stream`);
    eventSourceRef.current = es;
    es.onmessage = (event) => {
      const updated = JSON.parse(event.data) as StudioJob;
      setActiveJob(updated);
      if (updated.status !== 'running') {
        es.close();
        void openProject(updated.contentId);
        void loadProjects();
        notify(
          updated.status === 'succeeded'
            ? `Proses ${updated.kind} selesai (${updated.outputDir}).`
            : `Proses ${updated.kind} gagal: ${updated.error ?? 'periksa log'}`,
          updated.status === 'succeeded' ? 'info' : 'error',
        );
      }
    };
    es.onerror = () => {
      es.close();
    };
  };

  const startRenderFlow = async (mode: 'preview' | 'final', confirmOverwrite = false) => {
    if (!activeProject) return;
    if (dirty) {
      notify('Simpan perubahan terlebih dahulu agar hasil render MP4 sesuai dengan editor.', 'error');
      return;
    }
    try {
      const res = await studioApi.startRender(activeProject.id, {
        mode,
        outputDir: draftOutputDir,
        confirmOverwrite,
      });
      subscribeJob(res.job);
    } catch (error) {
      const err = error as Error & {statusCode?: number; payload?: {needsOverwriteConfirmation?: boolean}};
      if (err.statusCode === 409 && err.payload?.needsOverwriteConfirmation) {
        setConfirmDialog({
          title: 'Timpa Hasil Render Final?',
          body: `File "${draftOutputDir}/video.mp4" sudah ada. Lanjutkan menimpa hasil render final sebelumnya?`,
          confirmLabel: 'Timpa & Render Ulang',
          onConfirm: async () => {
            setConfirmDialog(null);
            await startRenderFlow('final', true);
          },
        });
        return;
      }
      notify(err.message, 'error');
    }
  };

  const handleRunQa = async () => {
    if (!activeProject) return;
    try {
      const res = await studioApi.startQa(activeProject.id, draftOutputDir);
      subscribeJob(res.job);
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error), 'error');
    }
  };

  const handleExportConfigAndPackage = async () => {
    if (!activeProject) return;
    try {
      const res = await studioApi.exportProject(activeProject.id, draftOutputDir);
      notify(`Ekspor SRT & social caption selesai ke "${res.outputDir}".`);
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error), 'error');
    }
  };

  const handleUploadAudio = async (file: File, targetField: 'voiceover' | 'backgroundMusic') => {
    if (!activeProject || !draftConfig) return;
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ''));
        reader.onerror = () => reject(new Error('Gagal membaca file audio lokal.'));
        reader.readAsDataURL(file);
      });
      const res = await studioApi.uploadAudio(activeProject.id, file.name, base64);
      setActiveProject({...activeProject, audioFiles: res.audioFiles});
      updateConfig({
        ...draftConfig,
        audio: {...draftConfig.audio, [targetField]: res.relativePath},
      });
      notify(`Audio disimpan ke public/${res.relativePath}.`);
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error), 'error');
    }
  };

  const tabIssueCount = (prefixes: string[]) =>
    prefixes.reduce((sum, p) => sum + issuesForPrefix(liveValidation.issues, p).length, 0);

  return (
    <div className="studio-shell">
      <header className="studio-topbar">
        <div className="brand-lockup">
          <img
            src="/brand/mascot/maskot-bedah.webp"
            alt="BedahSKD"
            width={30}
            height={30}
            style={{objectFit: 'contain'}}
          />
          <span className="brand-dot" />
          <div>
            <div style={{fontWeight: 800, fontSize: 15, letterSpacing: 0.4}}>
              <span style={{color: 'var(--accent-cyan)'}}>BEDAH</span>SKD REELS STUDIO
            </div>
            <div style={{fontSize: 11, color: 'var(--text-muted)'}}>Internal Local Generator • 127.0.0.1</div>
          </div>
          {activeProject ? (
            <>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  if (dirty) {
                    setConfirmDialog({
                      title: 'Tinggalkan Perubahan Belum Disimpan?',
                      body: 'Perubahan di editor belum disimpan ke disk. Tetap kembali ke Daftar Proyek?',
                      confirmLabel: 'Kembali Tanpa Simpan',
                      onConfirm: () => {
                        setConfirmDialog(null);
                        window.location.hash = '';
                      },
                    });
                    return;
                  }
                  window.location.hash = '';
                }}
              >
                ← Semua Proyek
              </button>
              <span className="mono" style={{fontSize: 12, color: 'var(--accent-cyan)'}}>
                {activeProject.id}
              </span>
              {dirty ? <span className="badge badge-gold">Belum Disimpan</span> : null}
            </>
          ) : null}
        </div>

        {activeProject && draftConfig ? (
          <div style={{display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap'}}>
            <div style={{display: 'inline-flex', alignItems: 'center', gap: 6}}>
              <span className="field-label">Editorial:</span>
              <select
                className="select"
                style={{width: 120, padding: '5px 8px'}}
                value={draftConfig.status}
                onChange={(e) =>
                  updateConfig({...draftConfig, status: e.target.value as 'draft' | 'review' | 'approved'})
                }
              >
                <option value="draft">Draft</option>
                <option value="review">Review</option>
                <option value="approved">Approved</option>
              </select>
            </div>
            <span className={`badge ${activeProject.hasVideo ? 'badge-pass' : ''}`}>
              {activeProject.hasVideo ? 'Rendered' : 'Belum Dirender'}
            </span>
            <button type="button" className="btn btn-sm" onClick={handleExportConfigAndPackage}>
              Ekspor SRT/Sosial
            </button>
            <button type="button" className="btn btn-cyan btn-sm" onClick={handleSave}>
              Simpan Perubahan
            </button>
          </div>
        ) : null}
      </header>

      {toast ? (
        <div
          style={{
            position: 'fixed',
            bottom: 18,
            right: 18,
            zIndex: 90,
            padding: '10px 14px',
            borderRadius: 10,
            background: toast.tone === 'error' ? '#3b121c' : '#0b2b4a',
            border: `1px solid ${toast.tone === 'error' ? 'var(--status-fail)' : 'var(--accent-cyan)'}`,
            color: 'var(--text-primary)',
            maxWidth: 420,
            boxShadow: '0 10px 28px rgba(0,0,0,0.45)',
          }}
        >
          {toast.text}
        </div>
      ) : null}

      {loading ? (
        <div style={{padding: 40, color: 'var(--text-muted)'}}>Memuat daftar proyek lokal...</div>
      ) : !activeProject || !draftConfig ? (
        <ProjectLibraryPage
          projects={projects}
          defaultOutputRoot={defaultOutputRoot}
          onRefresh={loadProjects}
          onOpenProject={openProject}
          onNotify={notify}
        />
      ) : (
        <div className="workspace-grid">
          {/* Left Pane: Schema-Driven Editor */}
          <div className="panel workspace-pane">
            <div className="tab-strip">
              <button
                type="button"
                className={`tab-btn ${tab === 'content' ? 'active' : ''}`}
                onClick={() => setTab('content')}
              >
                Konten ({tabIssueCount(['title', 'topic', 'question', 'explanation', 'concept'])})
              </button>
              <button
                type="button"
                className={`tab-btn ${tab === 'timeline' ? 'active' : ''}`}
                onClick={() => setTab('timeline')}
              >
                Timeline &amp; Scene ({tabIssueCount(['scenes'])})
              </button>
              <button
                type="button"
                className={`tab-btn ${tab === 'audio' ? 'active' : ''}`}
                onClick={() => setTab('audio')}
              >
                Audio &amp; Subtitle ({tabIssueCount(['audio', 'captions'])})
              </button>
              <button
                type="button"
                className={`tab-btn ${tab === 'cta' ? 'active' : ''}`}
                onClick={() => setTab('cta')}
              >
                CTA &amp; Sosial
              </button>
            </div>

            <div className="pane-scroll">
              {tab === 'content' ? (
                <GeneralContentTab config={draftConfig} issues={liveValidation.issues} onChange={updateConfig} />
              ) : null}
              {tab === 'timeline' ? (
                <TimelineScenesTab
                  config={draftConfig}
                  issues={liveValidation.issues}
                  onChange={updateConfig}
                  onJumpToFrame={(f) => playerRef.current?.seekTo(f)}
                />
              ) : null}
              {tab === 'audio' ? (
                <AudioCaptionsTab
                  config={draftConfig}
                  srtText={draftSrt}
                  audioFiles={activeProject.audioFiles ?? []}
                  issues={liveValidation.issues}
                  onChangeConfig={updateConfig}
                  onChangeSrtText={(nextSrt, cues: CaptionCue[]) => {
                    setDraftSrt(nextSrt);
                    updateConfig({
                      ...draftConfig,
                      captions: {...draftConfig.captions, cues},
                    });
                  }}
                  onUploadAudio={handleUploadAudio}
                  onNotify={notify}
                />
              ) : null}
              {tab === 'cta' ? (
                <CtaSocialTab
                  config={draftConfig}
                  onChange={updateConfig}
                  onJumpToFrame={(f) => playerRef.current?.seekTo(f)}
                />
              ) : null}
            </div>
          </div>

          {/* Center Pane: Primary 9:16 Live Preview */}
          <PreviewPanel
            config={draftConfig}
            playerRef={playerRef}
            subtitleEnabled={subtitlePreview}
            onToggleSubtitle={(enabled) => setSubtitlePreview(enabled)}
          />

          {/* Right Pane: Render Progress, Output & FFprobe QA */}
          <RenderQaDrawer
            project={activeProject}
            validation={liveValidation}
            outputDir={draftOutputDir}
            onChangeOutputDir={(next) => {
              setDraftOutputDir(next);
              setDirty(true);
            }}
            activeJob={activeJob}
            onRunValidate={() => void handleServerValidate()}
            onRunPreviewRender={() => void startRenderFlow('preview')}
            onRunFinalRender={() => void startRenderFlow('final', false)}
            onRunQaCheck={() => void handleRunQa()}
            onOpenOutputFolder={() =>
              void studioApi.openFolder(activeProject.id, draftOutputDir).catch((e) => notify(String(e), 'error'))
            }
          />
        </div>
      )}

      {confirmDialog ? (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div style={{fontSize: 16, fontWeight: 800}}>{confirmDialog.title}</div>
            <div style={{fontSize: 13, color: 'var(--text-soft)'}}>{confirmDialog.body}</div>
            <div style={{display: 'flex', justifyContent: 'flex-end', gap: 8}}>
              <button type="button" className="btn" onClick={() => setConfirmDialog(null)}>
                Batal
              </button>
              <button type="button" className="btn btn-gold" onClick={() => void confirmDialog.onConfirm()}>
                {confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
