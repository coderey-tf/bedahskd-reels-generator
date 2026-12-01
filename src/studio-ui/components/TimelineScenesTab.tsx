import React, {useMemo, useState} from 'react';
import {buildTimeline} from '../../engine/timeline/timeline.mjs';
import type {SceneConfig, SceneType, VideoConfig} from '../../schemas/video.schema';
import {issuesForPrefix, type StudioFieldIssue} from '../types';

interface TimelineScenesTabProps {
  config: VideoConfig;
  issues: StudioFieldIssue[];
  onChange: (next: VideoConfig) => void;
  onJumpToFrame: (frame: number) => void;
}

const QUESTION_SCENE_TYPES: SceneType[] = ['hook', 'question', 'options', 'explanation', 'answer-reveal', 'cta'];
const CONCEPT_SCENE_TYPES: SceneType[] = ['hook', 'concept', 'example', 'key-takeaway', 'cta'];

export const TimelineScenesTab: React.FC<TimelineScenesTabProps> = ({
  config,
  issues,
  onChange,
  onJumpToFrame,
}) => {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const fps = config.video.fps || 30;

  const timelineResult = useMemo(() => {
    try {
      return {timeline: buildTimeline(config.scenes), error: null as string | null};
    } catch (error) {
      return {timeline: null, error: error instanceof Error ? error.message : String(error)};
    }
  }, [config.scenes]);

  const applyScenes = (nextScenes: SceneConfig[]) => {
    const normalized = nextScenes.map((sc, idx) => ({
      ...sc,
      transitionToNextFrames:
        idx === nextScenes.length - 1 || sc.transitionType === 'cut' ? 0 : sc.transitionToNextFrames,
    }));
    let nextExpected = config.video.expectedDurationInFrames;
    try {
      nextExpected = buildTimeline(normalized).totalDurationInFrames;
    } catch {
      // Keep previous expected if transiently invalid.
    }
    onChange({
      ...config,
      scenes: normalized,
      video: {...config.video, expectedDurationInFrames: nextExpected},
    });
  };

  const moveScene = (from: number, to: number) => {
    if (to < 0 || to >= config.scenes.length || from === to) return;
    const copy = [...config.scenes];
    const [picked] = copy.splice(from, 1);
    copy.splice(to, 0, picked);
    applyScenes(copy);
  };

  const requiredTypes = config.template === 'question-breakdown' ? QUESTION_SCENE_TYPES : CONCEPT_SCENE_TYPES;
  const missingRequired = requiredTypes.filter((t) => !config.scenes.some((s) => s.type === t));

  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: 14}}>
      {/* 30 FPS Timeline Math Summary */}
      <div
        style={{
          padding: 12,
          borderRadius: 'var(--radius-sm)',
          border: '1px solid rgba(35, 205, 194, 0.35)',
          background: 'rgba(35, 205, 194, 0.08)',
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
        }}
      >
        <div style={{fontWeight: 700, fontSize: 13, color: 'var(--accent-cyan)'}}>
          Kalkulator Timeline ({fps} FPS)
        </div>
        {timelineResult.timeline ? (
          <>
            <div className="mono" style={{fontSize: 12}}>
              Σ Durasi Scene ({timelineResult.timeline.totalSceneFrames}f) − Σ Overlap Transisi (
              {timelineResult.timeline.totalOverlapFrames}f) ={' '}
              <strong>
                {timelineResult.timeline.totalDurationInFrames}f (
                {(timelineResult.timeline.totalDurationInFrames / fps).toFixed(2)}s)
              </strong>
            </div>
            <div style={{fontSize: 11, color: 'var(--text-muted)'}}>
              Transisi fade memotong total durasi karena scene berikutnya mulai lebih awal sebesar overlap.
            </div>
          </>
        ) : (
          <div className="field-error-text">{timelineResult.error}</div>
        )}
      </div>

      {missingRequired.length > 0 ? (
        <div className="field-error-text">
          Scene wajib untuk template ini belum lengkap: <span className="mono">{missingRequired.join(', ')}</span>
        </div>
      ) : null}

      {issuesForPrefix(issues, 'scenes').map((issue, i) => (
        <div key={i} className="field-error-text">
          {issue.message}
        </div>
      ))}

      {/* Scene Stack */}
      <div style={{display: 'flex', flexDirection: 'column', gap: 10}}>
        {config.scenes.map((scene, index) => {
          const entry = timelineResult.timeline?.scenes[index];
          const isLast = index === config.scenes.length - 1;
          const sceneIssues = issuesForPrefix(issues, `scenes.${index}`);

          return (
            <div
              key={`${scene.id}-${index}`}
              draggable
              onDragStart={() => setDragIndex(index)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIndex !== null) moveScene(dragIndex, index);
                setDragIndex(null);
              }}
              style={{
                padding: 12,
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-subtle)',
                background: 'rgba(255, 255, 255, 0.03)',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8}}>
                <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
                  <span style={{cursor: 'grab', color: 'var(--text-muted)'}} title="Seret untuk mengurutkan">
                    ⋮⋮
                  </span>
                  <span className="badge badge-cyan">{scene.type}</span>
                  <span className="mono" style={{fontSize: 12, color: 'var(--text-muted)'}}>
                    #{scene.id}
                  </span>
                  {entry ? (
                    <button
                      type="button"
                      className="btn btn-sm"
                      style={{padding: '2px 7px', fontSize: 11}}
                      onClick={() => onJumpToFrame(entry.startFrame)}
                    >
                      {entry.startFrame}–{entry.endFrame}f
                    </button>
                  ) : null}
                </div>

                <div style={{display: 'flex', gap: 4}}>
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={index === 0}
                    onClick={() => moveScene(index, index - 1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={isLast}
                    onClick={() => moveScene(index, index + 1)}
                  >
                    ↓
                  </button>
                </div>
              </div>

              <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8}}>
                <div className="field-group">
                  <label className="field-label">Durasi (frame @ {fps} FPS)</label>
                  <input
                    type="number"
                    min={1}
                    className="input mono"
                    value={scene.durationInFrames}
                    onChange={(e) => {
                      const val = Math.max(1, Math.round(Number(e.target.value) || 1));
                      const next = config.scenes.map((sc, i) => (i === index ? {...sc, durationInFrames: val} : sc));
                      applyScenes(next);
                    }}
                  />
                  <span style={{fontSize: 11, color: 'var(--text-muted)'}}>
                    = {(scene.durationInFrames / fps).toFixed(2)} detik
                  </span>
                </div>

                <div className="field-group">
                  <label className="field-label">Tipe Transisi</label>
                  <select
                    className="select"
                    disabled={isLast}
                    value={scene.transitionType}
                    onChange={(e) => {
                      const t = e.target.value as 'fade' | 'cut';
                      const next = config.scenes.map((sc, i) =>
                        i === index
                          ? {...sc, transitionType: t, transitionToNextFrames: t === 'cut' ? 0 : Math.max(8, sc.transitionToNextFrames)}
                          : sc,
                      );
                      applyScenes(next);
                    }}
                  >
                    <option value="fade">Fade</option>
                    <option value="cut">Cut (0 overlap)</option>
                  </select>
                </div>

                <div className="field-group">
                  <label className="field-label">Overlap Transisi (f)</label>
                  <input
                    type="number"
                    min={0}
                    disabled={isLast || scene.transitionType === 'cut'}
                    className="input mono"
                    value={isLast ? 0 : scene.transitionToNextFrames}
                    onChange={(e) => {
                      const val = Math.max(0, Math.round(Number(e.target.value) || 0));
                      const next = config.scenes.map((sc, i) =>
                        i === index ? {...sc, transitionToNextFrames: val} : sc,
                      );
                      applyScenes(next);
                    }}
                  />
                </div>
              </div>

              {/* Contextual Scene Props */}
              {scene.type === 'hook' ? (
                <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8}}>
                  <input
                    className="input"
                    placeholder="Headline"
                    value={String(scene.props?.headline ?? '')}
                    onChange={(e) =>
                      applyScenes(
                        config.scenes.map((sc, i) =>
                          i === index ? {...sc, props: {...sc.props, headline: e.target.value}} : sc,
                        ),
                      )
                    }
                  />
                  <input
                    className="input"
                    placeholder="Highlight (cyan)"
                    value={String(scene.props?.highlight ?? '')}
                    onChange={(e) =>
                      applyScenes(
                        config.scenes.map((sc, i) =>
                          i === index ? {...sc, props: {...sc.props, highlight: e.target.value}} : sc,
                        ),
                      )
                    }
                  />
                  <input
                    className="input"
                    style={{gridColumn: '1 / -1'}}
                    placeholder="Teks pendukung (Tantangan Cepat)"
                    value={String(scene.props?.supportingText ?? '')}
                    onChange={(e) =>
                      applyScenes(
                        config.scenes.map((sc, i) =>
                          i === index ? {...sc, props: {...sc.props, supportingText: e.target.value}} : sc,
                        ),
                      )
                    }
                  />
                </div>
              ) : null}

              {scene.type === 'question' ? (
                <input
                  className="input"
                  placeholder="Prompt Soal"
                  value={String(scene.props?.prompt ?? '')}
                  onChange={(e) =>
                    applyScenes(
                      config.scenes.map((sc, i) =>
                        i === index ? {...sc, props: {...sc.props, prompt: e.target.value}} : sc,
                      ),
                    )
                  }
                />
              ) : null}

              {scene.type === 'options' ? (
                <input
                  className="input"
                  placeholder="Instruksi pilihan (mis. Pilih sekarang!)"
                  value={String(scene.props?.instruction ?? '')}
                  onChange={(e) =>
                    applyScenes(
                      config.scenes.map((sc, i) =>
                        i === index ? {...sc, props: {...sc.props, instruction: e.target.value}} : sc,
                      ),
                    )
                  }
                />
              ) : null}

              {scene.type === 'answer-reveal' ? (
                <div style={{display: 'flex', gap: 14, fontSize: 12}}>
                  <label style={{display: 'inline-flex', alignItems: 'center', gap: 6}}>
                    <input
                      type="checkbox"
                      checked={Boolean(scene.props?.showConfetti)}
                      onChange={(e) =>
                        applyScenes(
                          config.scenes.map((sc, i) =>
                            i === index ? {...sc, props: {...sc.props, showConfetti: e.target.checked}} : sc,
                          ),
                        )
                      }
                    />
                    <span>Confetti</span>
                  </label>
                  <label style={{display: 'inline-flex', alignItems: 'center', gap: 6}}>
                    <input
                      type="checkbox"
                      checked={Boolean(scene.props?.showKeyTakeaway ?? true)}
                      onChange={(e) =>
                        applyScenes(
                          config.scenes.map((sc, i) =>
                            i === index ? {...sc, props: {...sc.props, showKeyTakeaway: e.target.checked}} : sc,
                          ),
                        )
                      }
                    />
                    <span>Tampilkan Poin Kunci</span>
                  </label>
                </div>
              ) : null}

              {sceneIssues.map((issue, si) => (
                <div key={si} className="field-error-text">
                  {issue.message}
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
};
