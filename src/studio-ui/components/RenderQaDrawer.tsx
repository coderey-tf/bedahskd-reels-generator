import React from 'react';
import type {ProjectSummary, QualityReport, StudioJob, ValidationResult} from '../types';

interface RenderQaDrawerProps {
  project: ProjectSummary;
  validation: ValidationResult;
  outputDir: string;
  onChangeOutputDir: (next: string) => void;
  activeJob: StudioJob | null;
  onRunValidate: () => void;
  onRunPreviewRender: () => void;
  onRunFinalRender: () => void;
  onRunQaCheck: () => void;
  onOpenOutputFolder: () => void;
}

export const RenderQaDrawer: React.FC<RenderQaDrawerProps> = ({
  project,
  validation,
  outputDir,
  onChangeOutputDir,
  activeJob,
  onRunValidate,
  onRunPreviewRender,
  onRunFinalRender,
  onRunQaCheck,
  onOpenOutputFolder,
}) => {
  const qa: QualityReport | null = project.qualityReport;
  const isRunning = activeJob?.status === 'running';

  return (
    <div className="panel workspace-pane workspace-pane-qa">
      <div
        style={{
          padding: '10px 14px',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <span style={{fontWeight: 700, fontSize: 13}}>Render, Output &amp; QA Lokal</span>
        <span className={`badge ${validation.valid ? 'badge-pass' : 'badge-fail'}`}>
          {validation.valid ? 'Valid' : `${validation.issues.length} Error`}
        </span>
      </div>

      <div className="pane-scroll" style={{display: 'flex', flexDirection: 'column', gap: 14}}>
        {/* Output Directory Picker */}
        <div className="field-group">
          <label className="field-label">Folder Output Lokal (relatif workspace)</label>
          <div style={{display: 'flex', gap: 6}}>
            <input
              className="input mono"
              value={outputDir}
              onChange={(e) => onChangeOutputDir(e.target.value)}
            />
            <button type="button" className="btn btn-sm" onClick={onOpenOutputFolder}>
              Buka Folder
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8}}>
          <button type="button" className="btn btn-sm" disabled={isRunning} onClick={onRunValidate}>
            Validasi Konten
          </button>
          <button type="button" className="btn btn-cyan btn-sm" disabled={isRunning} onClick={onRunPreviewRender}>
            Buat Preview Lokal
          </button>
          <button
            type="button"
            className="btn btn-gold btn-sm"
            disabled={isRunning || !validation.valid}
            onClick={onRunFinalRender}
          >
            Render Final Lokal
          </button>
          <button type="button" className="btn btn-sm" disabled={isRunning || !project.hasVideo} onClick={onRunQaCheck}>
            Verifikasi FFprobe
          </button>
        </div>

        {/* Live Progress & Logs */}
        {activeJob ? (
          <div
            style={{
              padding: 10,
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-subtle)',
              background: 'rgba(4, 15, 36, 0.72)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12}}>
              <strong>
                {activeJob.kind === 'preview'
                  ? 'Render Preview Lokal'
                  : activeJob.kind === 'final'
                    ? 'Render Final Lokal'
                    : 'FFprobe QA'}
              </strong>
              <span
                className={`badge ${
                  activeJob.status === 'succeeded'
                    ? 'badge-pass'
                    : activeJob.status === 'failed'
                      ? 'badge-fail'
                      : 'badge-cyan'
                }`}
              >
                {activeJob.status} ({activeJob.progress.toFixed(0)}%)
              </span>
            </div>
            <div style={{height: 6, borderRadius: 999, background: 'rgba(255,255,255,0.08)', overflow: 'hidden'}}>
              <div
                style={{
                  height: '100%',
                  width: `${Math.max(4, activeJob.progress)}%`,
                  background: activeJob.status === 'failed' ? 'var(--status-fail)' : 'var(--accent-cyan)',
                  transition: 'width 150ms ease',
                }}
              />
            </div>
            {activeJob.error ? (
              <div className="field-error-text">{activeJob.error}</div>
            ) : null}
            <pre
              className="mono"
              style={{
                margin: 0,
                maxHeight: 140,
                overflowY: 'auto',
                fontSize: 11,
                color: 'var(--text-muted)',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
            >
              {activeJob.logs.slice(-24).join('\n') || 'Menunggu output proses...'}
            </pre>
          </div>
        ) : null}

        {/* Validation Warnings / Errors Summary */}
        {validation.issues.length > 0 || validation.warnings.length > 0 ? (
          <div style={{display: 'flex', flexDirection: 'column', gap: 6}}>
            <div className="field-label">Status Validasi</div>
            {validation.issues.map((issue, idx) => (
              <div
                key={`${issue.path}-${idx}`}
                style={{
                  padding: '6px 9px',
                  borderRadius: 6,
                  background: 'rgba(255, 107, 122, 0.1)',
                  border: '1px solid rgba(255, 107, 122, 0.35)',
                  fontSize: 12,
                  color: '#ffb8c0',
                }}
              >
                <span className="mono">{issue.path}</span>: {issue.message}
              </div>
            ))}
            {validation.warnings.map((warn, idx) => (
              <div
                key={idx}
                style={{
                  padding: '6px 9px',
                  borderRadius: 6,
                  background: 'rgba(255, 208, 92, 0.08)',
                  border: '1px solid rgba(255, 208, 92, 0.3)',
                  fontSize: 12,
                  color: '#ffe08a',
                }}
              >
                {warn}
              </div>
            ))}
          </div>
        ) : null}

        {/* Local Output Links */}
        {project.hasVideo || project.hasPreviewVideo ? (
          <div style={{display: 'flex', flexDirection: 'column', gap: 6}}>
            <div className="field-label">Hasil Render di {outputDir}</div>
            <div style={{display: 'flex', flexWrap: 'wrap', gap: 6}}>
              {project.hasVideo ? (
                <a
                  className="btn btn-sm"
                  href={`/api/projects/${project.id}/artifact?file=video.mp4&outDir=${encodeURIComponent(outputDir)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Putar video.mp4
                </a>
              ) : null}
              {project.hasPreviewVideo ? (
                <a
                  className="btn btn-sm"
                  href={`/api/projects/${project.id}/artifact?file=preview-video.mp4&outDir=${encodeURIComponent(outputDir)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Putar preview-video.mp4
                </a>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* FFprobe & FFmpeg QA Report */}
        <div style={{display: 'flex', flexDirection: 'column', gap: 8}}>
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
            <span className="field-label">Laporan QA FFprobe / FFmpeg</span>
            {qa ? (
              <span className={`badge ${qa.passed ? 'badge-pass' : 'badge-fail'}`}>
                {qa.passed ? 'QA PASS' : 'QA FAIL'}
              </span>
            ) : null}
          </div>
          {!qa ? (
            <div style={{fontSize: 12, color: 'var(--text-muted)'}}>
              Belum ada `quality-report.json` di folder output. Jalankan Render Final Lokal atau Verifikasi FFprobe.
            </div>
          ) : (
            <>
              <div style={{fontSize: 12, color: 'var(--text-muted)'}}>
                Dicek: {new Date(qa.checkedAt).toLocaleString('id-ID')} • Bitrate:{' '}
                <span className="mono">{qa.videoBitrateKbps ?? '-'} kbps</span> • Peak Audio:{' '}
                <span className="mono">{qa.audioPeakDb ?? 'n/a'} dBFS</span>
              </div>
              <div style={{display: 'flex', flexDirection: 'column', gap: 4}}>
                {qa.checks.map((item) => (
                  <div
                    key={item.name}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                      padding: '5px 8px',
                      borderRadius: 6,
                      background: 'rgba(255,255,255,0.03)',
                      fontSize: 12,
                    }}
                  >
                    <div>
                      <div>{item.name}</div>
                      {item.detail ? (
                        <div className="mono" style={{fontSize: 11, color: 'var(--text-muted)'}}>
                          {item.detail}
                        </div>
                      ) : null}
                    </div>
                    <span className={`badge ${item.pass ? 'badge-pass' : 'badge-fail'}`}>
                      {item.pass ? 'PASS' : 'FAIL'}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
