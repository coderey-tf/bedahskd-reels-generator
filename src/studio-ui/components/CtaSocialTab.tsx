import React from 'react';
import {buildTimeline} from '../../engine/timeline/timeline.mjs';
import type {VideoConfig} from '../../schemas/video.schema';

interface CtaSocialTabProps {
  config: VideoConfig;
  onChange: (next: VideoConfig) => void;
  onJumpToFrame: (frame: number) => void;
}

export const CtaSocialTab: React.FC<CtaSocialTabProps> = ({config, onChange, onJumpToFrame}) => {
  const ctaSceneIndex = config.scenes.findIndex((s) => s.type === 'cta');
  const ctaScene = ctaSceneIndex >= 0 ? config.scenes[ctaSceneIndex] : null;
  const props = ctaScene?.props ?? {};

  const updateCtaProp = (key: string, value: unknown) => {
    if (ctaSceneIndex < 0) return;
    const nextScenes = config.scenes.map((sc, idx) =>
      idx === ctaSceneIndex ? {...sc, props: {...sc.props, [key]: value}} : sc,
    );
    const nextSocial =
      key === 'website'
        ? {...config.social, website: String(value ?? '')}
        : key === 'instagram'
          ? {...config.social, instagram: String(value ?? '')}
          : config.social;
    onChange({...config, scenes: nextScenes, social: nextSocial});
  };

  const jumpToCta = () => {
    if (!ctaScene) return;
    try {
      const timeline = buildTimeline(config.scenes);
      const entry = timeline.scenes[ctaSceneIndex];
      if (entry) onJumpToFrame(entry.startFrame + Math.min(80, Math.floor(entry.durationInFrames * 0.4)));
    } catch {
      // Ignore if timeline invalid.
    }
  };

  const categoriesVal = Array.isArray(props.categories)
    ? (props.categories as string[]).join(', ')
    : config.category === 'TIU' || config.category === 'TWK' || config.category === 'TKP'
      ? 'TWK, TIU, TKP'
      : '';

  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: 14}}>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
        <div>
          <div style={{fontWeight: 700, color: 'var(--accent-gold)'}}>Konfigurasi CTA Penutup</div>
          <div style={{fontSize: 12, color: 'var(--text-muted)'}}>
            Perubahan langsung tampil pada preview 9:16 persis seperti hasil render.
          </div>
        </div>
        <button type="button" className="btn btn-cyan btn-sm" disabled={!ctaScene} onClick={jumpToCta}>
          Fokus ke Scene CTA
        </button>
      </div>

      {!ctaScene ? (
        <div className="field-error-text">Scene bertipe `cta` belum ada pada timeline.</div>
      ) : (
        <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10}}>
          <div className="field-group" style={{gridColumn: '1 / -1'}}>
            <label className="field-label">Headline CTA</label>
            <input
              className="input"
              value={String(props.headline ?? '')}
              onChange={(e) => updateCtaProp('headline', e.target.value)}
            />
          </div>
          <div className="field-group" style={{gridColumn: '1 / -1'}}>
            <label className="field-label">Penawaran (Offer Card)</label>
            <input
              className="input"
              value={String(props.offer ?? '')}
              onChange={(e) => updateCtaProp('offer', e.target.value)}
            />
          </div>
          <div className="field-group">
            <label className="field-label">Badge Kategori (pisahkan koma)</label>
            <input
              className="input"
              placeholder="TWK, TIU, TKP"
              value={categoriesVal}
              onChange={(e) =>
                updateCtaProp(
                  'categories',
                  e.target.value
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                )
              }
            />
          </div>
          <div className="field-group">
            <label className="field-label">Durasi Tryout (mis. 100 menit)</label>
            <input
              className="input"
              value={String(props.durationText ?? '')}
              onChange={(e) => updateCtaProp('durationText', e.target.value)}
            />
          </div>
          <div className="field-group" style={{gridColumn: '1 / -1'}}>
            <label className="field-label">Benefit</label>
            <input
              className="input"
              value={String(props.benefit ?? '')}
              onChange={(e) => updateCtaProp('benefit', e.target.value)}
            />
          </div>
          <div className="field-group" style={{gridColumn: '1 / -1'}}>
            <label className="field-label">Label Tombol CTA</label>
            <input
              className="input"
              value={String(props.ctaLabel ?? '')}
              onChange={(e) => updateCtaProp('ctaLabel', e.target.value)}
            />
          </div>
          <div className="field-group">
            <label className="field-label">Website</label>
            <input
              className="input mono"
              value={String(props.website ?? config.social.website ?? '')}
              onChange={(e) => updateCtaProp('website', e.target.value)}
            />
          </div>
          <div className="field-group">
            <label className="field-label">Akun Sosial</label>
            <input
              className="input mono"
              value={String(props.instagram ?? config.social.instagram ?? '')}
              onChange={(e) => updateCtaProp('instagram', e.target.value)}
            />
          </div>
        </div>
      )}

      {/* Social Caption & Hashtags */}
      <div
        style={{
          padding: 12,
          borderRadius: 'var(--radius-sm)',
          border: '1px solid var(--border-subtle)',
          background: 'rgba(255,255,255,0.03)',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div style={{fontWeight: 700, fontSize: 13}}>Caption Sosial Media &amp; Hashtags</div>
        <div className="field-group">
          <label className="field-label">Teks Caption</label>
          <textarea
            className="textarea"
            rows={5}
            value={config.social.caption}
            onChange={(e) => onChange({...config, social: {...config.social, caption: e.target.value}})}
          />
        </div>
        <div className="field-group">
          <label className="field-label">Hashtags (pisahkan spasi)</label>
          <input
            className="input mono"
            value={config.social.hashtags.join(' ')}
            onChange={(e) =>
              onChange({
                ...config,
                social: {
                  ...config.social,
                  hashtags: e.target.value
                    .split(/\s+/)
                    .map((s) => s.trim())
                    .filter(Boolean),
                },
              })
            }
          />
        </div>
      </div>
    </div>
  );
};
