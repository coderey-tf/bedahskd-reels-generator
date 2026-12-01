import React, {useMemo, useState} from 'react';
import {studioApi, type ReelSourceItem} from '../api';
import type {ProjectSummary, RenderState} from '../types';

interface ProjectLibraryPageProps {
  projects: ProjectSummary[];
  defaultOutputRoot: string;
  onRefresh: () => Promise<void>;
  onOpenProject: (id: string) => void;
  onNotify: (message: string, tone?: 'info' | 'error') => void;
}

const RENDER_LABELS: Record<RenderState, {label: string; cls: string}> = {
  unrendered: {label: 'Belum Dirender', cls: 'badge'},
  rendered: {label: 'Rendered', cls: 'badge badge-blue'},
  rendered_stale: {label: 'Rendered • Perlu Render Ulang', cls: 'badge badge-gold'},
  rendered_passed: {label: 'Rendered • QA Passed', cls: 'badge badge-pass'},
  rendered_failed: {label: 'Rendered • QA Failed', cls: 'badge badge-fail'},
};

export const ProjectLibraryPage: React.FC<ProjectLibraryPageProps> = ({
  projects,
  defaultOutputRoot,
  onRefresh,
  onOpenProject,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [templateFilter, setTemplateFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [renderFilter, setRenderFilter] = useState('ALL');
  const [showArchived, setShowArchived] = useState(false);
  const [outputRootDraft, setOutputRootDraft] = useState(defaultOutputRoot);
  const [busy, setBusy] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [newId, setNewId] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<'TIU' | 'TWK' | 'TKP'>('TIU');
  const [newTopic, setNewTopic] = useState('Deret Angka');
  const [newTemplate, setNewTemplate] = useState<'question-breakdown' | 'concept-explainer'>('question-breakdown');
  const [newQuestionType, setNewQuestionType] = useState<'number-sequence' | 'arithmetic' | 'analogy'>('number-sequence');

  const [importOpen, setImportOpen] = useState(false);
  const [reelSources, setReelSources] = useState<ReelSourceItem[]>([]);

  const [dupTarget, setDupTarget] = useState<ProjectSummary | null>(null);
  const [dupId, setDupId] = useState('');
  const [dupTitle, setDupTitle] = useState('');
  const [dupCopyAudio, setDupCopyAudio] = useState(true);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((project) => {
      if (!showArchived && project.archived) return false;
      if (categoryFilter !== 'ALL' && project.category !== categoryFilter) return false;
      if (templateFilter !== 'ALL' && project.template !== templateFilter) return false;
      if (statusFilter !== 'ALL' && project.status !== statusFilter) return false;
      if (renderFilter !== 'ALL' && project.renderState !== renderFilter) return false;
      if (q) {
        const hay = `${project.id} ${project.title} ${project.topic}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [projects, showArchived, categoryFilter, templateFilter, statusFilter, renderFilter, search]);

  async function handleSaveOutputRoot() {
    try {
      setBusy(true);
      await studioApi.updateDefaultOutputRoot(outputRootDraft);
      await onRefresh();
      onNotify(`Folder output default diperbarui ke "${outputRootDraft}".`);
    } catch (error) {
      onNotify(error instanceof Error ? error.message : String(error), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateSubmit(event: React.FormEvent) {
    event.preventDefault();
    try {
      setBusy(true);
      const created = await studioApi.createProject({
        id: newId,
        title: newTitle,
        category: newCategory,
        topic: newTopic,
        template: newTemplate,
        questionType: newTemplate === 'question-breakdown' ? newQuestionType : undefined,
      });
      setCreateOpen(false);
      setNewId('');
      setNewTitle('');
      await onRefresh();
      onNotify(`Proyek "${created.id}" berhasil dibuat.`);
      onOpenProject(created.id);
    } catch (error) {
      onNotify(error instanceof Error ? error.message : String(error), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleDuplicateSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!dupTarget) return;
    try {
      setBusy(true);
      const created = await studioApi.duplicateProject(dupTarget.id, {
        newId: dupId,
        newTitle: dupTitle.trim() || undefined,
        copyAudio: dupCopyAudio,
      });
      setDupTarget(null);
      await onRefresh();
      onNotify(`Proyek diduplikasi menjadi "${created.id}".`);
      onOpenProject(created.id);
    } catch (error) {
      onNotify(error instanceof Error ? error.message : String(error), 'error');
    } finally {
      setBusy(false);
    }
  }

  function handleDownloadConfig(project: ProjectSummary) {
    const blob = new Blob([`${JSON.stringify(project.config, null, 2)}\n`], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${project.id}-content.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function handleOpenImportModal() {
    try {
      setBusy(true);
      const data = await studioApi.listReelSources();
      setReelSources(data.items);
      setImportOpen(true);
    } catch (error) {
      onNotify(error instanceof Error ? error.message : String(error), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleImportReel(item: ReelSourceItem) {
    try {
      setBusy(true);
      const created = await studioApi.importReelSource(item.fileName);
      setImportOpen(false);
      await onRefresh();
      onNotify(`Berhasil mengimpor "${item.fileName}" ke workspace Studio.`);
      onOpenProject(created.id);
    } catch (error) {
      onNotify(error instanceof Error ? error.message : String(error), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleArchive(project: ProjectSummary) {
    try {
      setBusy(true);
      await studioApi.archiveProject(project.id, !project.archived);
      await onRefresh();
      onNotify(project.archived ? `"${project.id}" dipulihkan dari arsip.` : `"${project.id}" diarsipkan.`);
    } catch (error) {
      onNotify(error instanceof Error ? error.message : String(error), 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="library-container">
      {/* Compact Workspace Header */}
      <div
        className="panel"
        style={{
          padding: 16,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
        }}
      >
        <div>
          <div style={{fontSize: 18, fontWeight: 800}}>Daftar Proyek Reels</div>
          <div style={{fontSize: 13, color: 'var(--text-muted)'}}>
            Referensi brand <span style={{color: 'var(--accent-cyan)'}}>bedahskd.online</span> • Penyimpanan &amp; render
            100% lokal di workstation
          </div>
        </div>
        <div style={{display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap'}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 6}}>
            <span className="field-label">Folder Output Default:</span>
            <input
              className="input mono"
              style={{width: 150}}
              value={outputRootDraft}
              onChange={(e) => setOutputRootDraft(e.target.value)}
            />
            <button type="button" className="btn btn-sm" disabled={busy} onClick={handleSaveOutputRoot}>
              Simpan Path
            </button>
          </div>
          <button type="button" className="btn" disabled={busy} onClick={handleOpenImportModal}>
            Impor dari reels/
          </button>
          <button
            type="button"
            className="btn btn-gold"
            onClick={() => {
              setCreateOpen(true);
            }}
          >
            + Buat Reels Baru
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div
        className="panel"
        style={{
          padding: 12,
          display: 'grid',
          gridTemplateColumns: 'minmax(200px, 1.5fr) repeat(4, minmax(130px, 1fr)) auto',
          gap: 10,
          alignItems: 'center',
        }}
      >
        <input
          className="input"
          placeholder="Cari ID, judul, atau topik..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select className="select" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="ALL">Semua Kategori</option>
          <option value="TIU">TIU</option>
          <option value="TWK">TWK</option>
          <option value="TKP">TKP</option>
        </select>
        <select className="select" value={templateFilter} onChange={(e) => setTemplateFilter(e.target.value)}>
          <option value="ALL">Semua Template</option>
          <option value="question-breakdown">Question Breakdown</option>
          <option value="concept-explainer">Concept Explainer</option>
        </select>
        <select className="select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="ALL">Semua Status Editorial</option>
          <option value="draft">Draft</option>
          <option value="review">Review</option>
          <option value="approved">Approved</option>
        </select>
        <select className="select" value={renderFilter} onChange={(e) => setRenderFilter(e.target.value)}>
          <option value="ALL">Semua Status Render</option>
          <option value="unrendered">Belum Dirender</option>
          <option value="rendered_passed">QA Passed</option>
          <option value="rendered_stale">Perlu Render Ulang</option>
          <option value="rendered_failed">QA Failed</option>
        </select>
        <label style={{display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer'}}>
          <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
          <span>Arsip</span>
        </label>
      </div>

      {/* Project Grid */}
      {filtered.length === 0 ? (
        <div
          className="panel"
          style={{
            padding: 36,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 10,
            color: 'var(--text-muted)',
          }}
        >
          <img src="/brand/mascot/maskot-bedah.webp" alt="BedahSKD Mascot" width={54} height={54} style={{objectFit: 'contain'}} />
          <div>Tidak ada proyek yang cocok dengan filter saat ini.</div>
        </div>
      ) : (
        <div className="project-grid">
          {filtered.map((project) => {
            const renderMeta = RENDER_LABELS[project.renderState];
            const editorialCls =
              project.status === 'approved'
                ? 'badge badge-pass'
                : project.status === 'review'
                  ? 'badge badge-gold'
                  : 'badge';

            return (
              <div key={project.id} className="project-card" style={{opacity: project.archived ? 0.65 : 1}}>
                <div className="project-thumb">
                  {project.thumbnailUrl ? (
                    <img src={project.thumbnailUrl} alt={project.title} />
                  ) : (
                    <>
                      <span className="badge badge-cyan" style={{marginBottom: 6}}>
                        {project.category}
                      </span>
                      <div style={{fontSize: 11, color: 'var(--text-muted)'}}>9:16 • {project.durationSec}s</div>
                    </>
                  )}
                </div>

                <div style={{flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8}}>
                  <div style={{display: 'flex', flexDirection: 'column', gap: 6}}>
                    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8}}>
                      <div style={{fontWeight: 700, fontSize: 15, overflow: 'hidden', textOverflow: 'ellipsis'}}>
                        {project.title}
                      </div>
                      {project.archived ? <span className="badge badge-fail">Arsip</span> : null}
                    </div>
                    <div className="mono" style={{fontSize: 12, color: 'var(--accent-cyan)'}}>
                      {project.id}
                    </div>

                    <div style={{display: 'flex', flexWrap: 'wrap', gap: 5}}>
                      <span className="badge badge-cyan">{project.category}</span>
                      <span className="badge">
                        {project.template === 'question-breakdown'
                          ? `Question (${project.questionType ?? '-'})`
                          : 'Concept'}
                      </span>
                      <span className={editorialCls}>Editorial: {project.status}</span>
                      <span className={renderMeta.cls}>{renderMeta.label}</span>
                    </div>

                    <div style={{fontSize: 12, color: 'var(--text-muted)'}}>
                      Durasi: <strong className="mono">{project.durationSec}s</strong> ({project.durationFrames} frame @{' '}
                      {project.fps} FPS)
                      <br />
                      Output: <span className="mono">{project.outputDir}</span>
                      <br />
                      Render terakhir:{' '}
                      {project.renderedAt ? new Date(project.renderedAt).toLocaleString('id-ID') : 'Belum pernah'}
                    </div>
                  </div>

                  <div style={{display: 'flex', flexWrap: 'wrap', gap: 6}}>
                    <button type="button" className="btn btn-cyan btn-sm" onClick={() => onOpenProject(project.id)}>
                      Buka
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => {
                        setDupTarget(project);
                        setDupId(`${project.id}-copy`);
                        setDupTitle(`${project.title} (Salinan)`);
                        setDupCopyAudio(true);
                      }}
                    >
                      Duplikasi
                    </button>
                    <button type="button" className="btn btn-sm" onClick={() => handleDownloadConfig(project)}>
                      Ekspor JSON
                    </button>
                    <button type="button" className="btn btn-sm" disabled={busy} onClick={() => handleToggleArchive(project)}>
                      {project.archived ? 'Pulihkan' : 'Arsipkan'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Buat Baru */}
      {createOpen ? (
        <div className="modal-backdrop">
          <form className="modal-card" onSubmit={handleCreateSubmit}>
            <div style={{fontSize: 16, fontWeight: 800}}>Buat Proyek Reels Baru</div>
            <div className="field-group">
              <label className="field-label">Slug ID Unik (huruf kecil &amp; tanda hubung)</label>
              <input
                className="input mono"
                required
                placeholder="mis. tiu-deret-angka-002"
                value={newId}
                onChange={(e) => setNewId(e.target.value)}
              />
            </div>
            <div className="field-group">
              <label className="field-label">Judul Proyek</label>
              <input
                className="input"
                required
                placeholder="mis. Bedah Soal Deret Bertingkat"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
              />
            </div>
            <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10}}>
              <div className="field-group">
                <label className="field-label">Kategori</label>
                <select
                  className="select"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as 'TIU' | 'TWK' | 'TKP')}
                >
                  <option value="TIU">TIU</option>
                  <option value="TWK">TWK</option>
                  <option value="TKP">TKP</option>
                </select>
              </div>
              <div className="field-group">
                <label className="field-label">Topik</label>
                <input className="input" required value={newTopic} onChange={(e) => setNewTopic(e.target.value)} />
              </div>
            </div>
            <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10}}>
              <div className="field-group">
                <label className="field-label">Template</label>
                <select
                  className="select"
                  value={newTemplate}
                  onChange={(e) => setNewTemplate(e.target.value as 'question-breakdown' | 'concept-explainer')}
                >
                  <option value="question-breakdown">Question Breakdown</option>
                  <option value="concept-explainer">Concept Explainer</option>
                </select>
              </div>
              {newTemplate === 'question-breakdown' ? (
                <div className="field-group">
                  <label className="field-label">Tipe Soal</label>
                  <select
                    className="select"
                    value={newQuestionType}
                    onChange={(e) => setNewQuestionType(e.target.value as 'number-sequence' | 'arithmetic' | 'analogy')}
                  >
                    <option value="number-sequence">Number Sequence (Deret)</option>
                    <option value="arithmetic">Arithmetic (Aritmetika)</option>
                    <option value="analogy">Verbal / Pilihan Ganda Teks (Analogi, TWK, TKP)</option>
                  </select>
                </div>
              ) : null}
            </div>
            <div style={{display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6}}>
              <button type="button" className="btn" onClick={() => setCreateOpen(false)}>
                Batal
              </button>
              <button type="submit" className="btn btn-gold" disabled={busy}>
                Buat &amp; Buka Editor
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {importOpen ? (
        <div className="modal-backdrop">
          <div className="modal-card" style={{maxWidth: 620}}>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
              <div style={{fontSize: 16, fontWeight: 800}}>Impor Soal dari Folder reels/</div>
              <button type="button" className="btn btn-sm" onClick={() => setImportOpen(false)}>
                Tutup
              </button>
            </div>
            <div style={{fontSize: 12, color: 'var(--text-muted)'}}>
              Mengonversi file JSON di folder <code>reels/</code> ke workspace Studio (<code>content/</code>) agar bisa diedit, dipreview, dan dirender langsung di UI.
            </div>
            <div style={{display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 340, overflowY: 'auto'}}>
              {reelSources.length === 0 ? (
                <div style={{fontSize: 13, color: 'var(--text-muted)'}}>Tidak ada file valid di folder reels/.</div>
              ) : (
                reelSources.map((item) => (
                  <div
                    key={item.fileName}
                    style={{
                      padding: 10,
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border-subtle)',
                      background: 'rgba(255,255,255,0.03)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <div style={{minWidth: 0}}>
                      <div style={{display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap'}}>
                        <strong className="mono">{item.fileName}</strong>
                        <span className="badge badge-cyan">{item.subtes}</span>
                        <span className="badge">{item.topik}</span>
                        {item.hasCachedVoice ? <span className="badge badge-pass">Audio Voice A siap</span> : null}
                      </div>
                      <div style={{fontSize: 12, color: 'var(--text-soft)', marginTop: 4}}>{item.soal}</div>
                    </div>
                    {item.alreadyImported ? (
                      <button
                        type="button"
                        className="btn btn-cyan btn-sm"
                        onClick={() => {
                          setImportOpen(false);
                          onOpenProject(item.id);
                        }}
                      >
                        Buka
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-gold btn-sm"
                        disabled={busy}
                        onClick={() => void handleImportReel(item)}
                      >
                        Impor &amp; Buka
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* Modal Duplikasi */}
      {dupTarget ? (
        <div className="modal-backdrop">
          <form className="modal-card" onSubmit={handleDuplicateSubmit}>
            <div style={{fontSize: 16, fontWeight: 800}}>Duplikasi Proyek "{dupTarget.id}"</div>
            <div className="field-group">
              <label className="field-label">Slug ID Baru</label>
              <input className="input mono" required value={dupId} onChange={(e) => setDupId(e.target.value)} />
            </div>
            <div className="field-group">
              <label className="field-label">Judul Baru</label>
              <input className="input" value={dupTitle} onChange={(e) => setDupTitle(e.target.value)} />
            </div>
            <label style={{display: 'flex', alignItems: 'center', gap: 8, fontSize: 13}}>
              <input type="checkbox" checked={dupCopyAudio} onChange={(e) => setDupCopyAudio(e.target.checked)} />
              <span>Salin file audio proyek ke folder publik proyek baru</span>
            </label>
            <div style={{display: 'flex', justifyContent: 'flex-end', gap: 8}}>
              <button type="button" className="btn" onClick={() => setDupTarget(null)}>
                Batal
              </button>
              <button type="submit" className="btn btn-cyan" disabled={busy}>
                Duplikasi Proyek
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
};
