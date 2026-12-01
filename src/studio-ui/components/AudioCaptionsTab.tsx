import React, {useMemo} from 'react';
import {millisecondsToTimestamp, parseSrt, serializeSrt, timestampToMilliseconds} from '../../../scripts/lib/srt.mjs';
import {buildTimeline} from '../../engine/timeline/timeline.mjs';
import type {CaptionCue, VideoConfig} from '../../schemas/video.schema';
import {issuesForPrefix, type StudioFieldIssue} from '../types';

interface AudioCaptionsTabProps {
  config: VideoConfig;
  srtText: string;
  audioFiles: string[];
  issues: StudioFieldIssue[];
  onChangeConfig: (next: VideoConfig) => void;
  onChangeSrtText: (nextSrt: string, cues: CaptionCue[]) => void;
  onUploadAudio: (file: File, targetField: 'voiceover' | 'backgroundMusic') => Promise<void>;
  onNotify: (msg: string, tone?: 'info' | 'error') => void;
}

export const AudioCaptionsTab: React.FC<AudioCaptionsTabProps> = ({
  config,
  srtText,
  audioFiles,
  issues,
  onChangeConfig,
  onChangeSrtText,
  onUploadAudio,
  onNotify,
}) => {
  const fps = config.video.fps || 30;
  const totalFrames = useMemo(() => {
    try {
      return buildTimeline(config.scenes).totalDurationInFrames;
    } catch {
      return config.video.expectedDurationInFrames ?? 1800;
    }
  }, [config.scenes, config.video.expectedDurationInFrames]);
  const totalMs = Math.max(1000, (totalFrames / fps) * 1000);
  const cues = config.captions.cues ?? [];

  const updateCues = (nextCues: CaptionCue[]) => {
    const indexed = nextCues.map((cue, idx) => ({...cue, index: idx + 1}));
    let serialized = '';
    try {
      serialized = indexed.length ? serializeSrt(indexed) : '';
    } catch {
      serialized = srtText;
    }
    onChangeSrtText(serialized, indexed);
  };

  const handleImportSrt = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseSrt(text);
      onChangeSrtText(serializeSrt(parsed), parsed);
      onNotify(`Berhasil mengimpor ${parsed.length} cue SRT dari ${file.name}.`);
    } catch (error) {
      onNotify(error instanceof Error ? error.message : String(error), 'error');
    }
    event.target.value = '';
  };

  const handleDownloadSrt = () => {
    const output = cues.length ? serializeSrt(cues) : srtText;
    const blob = new Blob([output], {type: 'text/plain;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${config.id}.srt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const cueRowErrors = useMemo(() => {
    return cues.map((cue, idx) => {
      const errs: string[] = [];
      if (cue.endMs <= cue.startMs) errs.push('endMs harus lebih besar dari startMs.');
      if (idx > 0 && cue.startMs < cues[idx - 1].startMs) errs.push('Waktu mulai lebih awal dari cue sebelumnya.');
      if ((cue.endMs * fps) / 1000 > totalFrames + fps) errs.push('Cue melewati total durasi video.');
      if (!cue.text.trim()) errs.push('Teks subtitle tidak boleh kosong.');
      return errs;
    });
  }, [cues, fps, totalFrames]);

  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: 16}}>
      {/* Visual Track Strip */}
      <div
        style={{
          padding: 12,
          borderRadius: 'var(--radius-sm)',
          border: '1px solid var(--border-subtle)',
          background: 'rgba(4, 15, 36, 0.72)',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
          <span className="field-label">Track Audio &amp; Subtitle ({(totalMs / 1000).toFixed(1)}s)</span>
          <span style={{fontSize: 11, color: 'var(--text-muted)'}}>Ducking berbasis jendela cue subtitle</span>
        </div>

        {/* Voiceover Bar */}
        <div style={{display: 'flex', alignItems: 'center', gap: 8, fontSize: 11}}>
          <span style={{width: 72, color: 'var(--text-muted)'}}>Voiceover</span>
          <div style={{flex: 1, height: 14, borderRadius: 4, background: 'rgba(255,255,255,0.06)', position: 'relative'}}>
            {config.audio.voiceover ? (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: 4,
                  background: 'rgba(35, 205, 194, 0.45)',
                  border: '1px solid rgba(35, 205, 194, 0.75)',
                }}
              />
            ) : null}
          </div>
        </div>

        {/* Music & Ducking Strip */}
        <div style={{display: 'flex', alignItems: 'center', gap: 8, fontSize: 11}}>
          <span style={{width: 72, color: 'var(--text-muted)'}}>Musik</span>
          <div style={{flex: 1, height: 14, borderRadius: 4, background: 'rgba(255,255,255,0.06)', position: 'relative', overflow: 'hidden'}}>
            {config.audio.backgroundMusic ? (
              <>
                <div style={{position: 'absolute', inset: 0, background: 'rgba(45, 169, 255, 0.36)'}} />
                {config.audio.ducking
                  ? cues.map((cue) => (
                      <div
                        key={`duck-${cue.index}`}
                        title={`Ducking cue #${cue.index}`}
                        style={{
                          position: 'absolute',
                          top: 5,
                          bottom: 0,
                          left: `${Math.min(100, (cue.startMs / totalMs) * 100)}%`,
                          width: `${Math.max(0.5, ((cue.endMs - cue.startMs) / totalMs) * 100)}%`,
                          background: 'rgba(7, 21, 47, 0.8)',
                        }}
                      />
                    ))
                  : null}
              </>
            ) : null}
          </div>
        </div>

        {/* SFX Strip */}
        <div style={{display: 'flex', alignItems: 'center', gap: 8, fontSize: 11}}>
          <span style={{width: 72, color: 'var(--text-muted)'}}>SFX</span>
          <div style={{flex: 1, height: 12, borderRadius: 4, background: 'rgba(255,255,255,0.05)', position: 'relative'}}>
            {config.audio.soundEffects.map((sfx, idx) => (
              <div
                key={`${sfx.id}-${idx}`}
                title={`${sfx.id} @ ${sfx.atFrame}f`}
                style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  left: `${Math.min(99, (sfx.atFrame / totalFrames) * 100)}%`,
                  width: 4,
                  borderRadius: 2,
                  background: 'var(--accent-gold)',
                }}
              />
            ))}
          </div>
        </div>

        {/* Subtitles Strip */}
        <div style={{display: 'flex', alignItems: 'center', gap: 8, fontSize: 11}}>
          <span style={{width: 72, color: 'var(--text-muted)'}}>Subtitle</span>
          <div style={{flex: 1, height: 14, borderRadius: 4, background: 'rgba(255,255,255,0.06)', position: 'relative', overflow: 'hidden'}}>
            {cues.map((cue) => (
              <div
                key={`sub-${cue.index}`}
                title={`#${cue.index}: ${cue.text}`}
                style={{
                  position: 'absolute',
                  top: 1,
                  bottom: 1,
                  left: `${Math.min(100, (cue.startMs / totalMs) * 100)}%`,
                  width: `${Math.max(0.6, ((cue.endMs - cue.startMs) / totalMs) * 100)}%`,
                  background: 'rgba(255, 208, 92, 0.68)',
                  borderRadius: 2,
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Audio Files & Mixing */}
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
        <div style={{fontWeight: 700, color: 'var(--accent-cyan)'}}>Audio Lokal &amp; Mixing</div>

        <div className="field-group">
          <label className="field-label">Voiceover (public/)</label>
          <div style={{display: 'flex', gap: 6}}>
            <select
              className="select mono"
              value={config.audio.voiceover ?? ''}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  audio: {...config.audio, voiceover: e.target.value || undefined},
                })
              }
            >
              <option value="">(Tidak ada voiceover)</option>
              {audioFiles.map((file) => (
                <option key={file} value={file}>
                  {file}
                </option>
              ))}
              {config.audio.voiceover && !audioFiles.includes(config.audio.voiceover) ? (
                <option value={config.audio.voiceover}>{config.audio.voiceover}</option>
              ) : null}
            </select>
            <label className="btn btn-sm" style={{whiteSpace: 'nowrap', cursor: 'pointer'}}>
              Upload
              <input
                type="file"
                accept=".wav,.mp3,.m4a,.aac,.ogg"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void onUploadAudio(f, 'voiceover');
                  e.target.value = '';
                }}
              />
            </label>
          </div>
          {issuesForPrefix(issues, 'audio.voiceover').map((iss, i) => (
            <div key={i} className="field-error-text">
              {iss.message}
            </div>
          ))}
        </div>

        <div className="field-group">
          <label className="field-label">Musik Latar (public/)</label>
          <div style={{display: 'flex', gap: 6}}>
            <select
              className="select mono"
              value={config.audio.backgroundMusic ?? ''}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  audio: {...config.audio, backgroundMusic: e.target.value || undefined},
                })
              }
            >
              <option value="">(Tidak ada musik latar)</option>
              {audioFiles.map((file) => (
                <option key={file} value={file}>
                  {file}
                </option>
              ))}
              {config.audio.backgroundMusic && !audioFiles.includes(config.audio.backgroundMusic) ? (
                <option value={config.audio.backgroundMusic}>{config.audio.backgroundMusic}</option>
              ) : null}
            </select>
            <label className="btn btn-sm" style={{whiteSpace: 'nowrap', cursor: 'pointer'}}>
              Upload
              <input
                type="file"
                accept=".wav,.mp3,.m4a,.aac,.ogg"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void onUploadAudio(f, 'backgroundMusic');
                  e.target.value = '';
                }}
              />
            </label>
          </div>
          {issuesForPrefix(issues, 'audio.backgroundMusic').map((iss, i) => (
            <div key={i} className="field-error-text">
              {iss.message}
            </div>
          ))}
        </div>

        <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10}}>
          <div className="field-group">
            <label className="field-label">Volume Voiceover ({config.audio.voiceoverVolume.toFixed(2)})</label>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={config.audio.voiceoverVolume}
              onChange={(e) =>
                onChangeConfig({...config, audio: {...config.audio, voiceoverVolume: Number(e.target.value)}})
              }
            />
          </div>
          <div className="field-group">
            <label className="field-label">Volume Musik ({config.audio.musicVolume.toFixed(2)})</label>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={config.audio.musicVolume}
              onChange={(e) =>
                onChangeConfig({...config, audio: {...config.audio, musicVolume: Number(e.target.value)}})
              }
            />
          </div>
          <div className="field-group">
            <label className="field-label">Fade In (frame)</label>
            <input
              type="number"
              min={0}
              className="input mono"
              value={config.audio.fadeInFrames}
              onChange={(e) =>
                onChangeConfig({...config, audio: {...config.audio, fadeInFrames: Math.max(0, Number(e.target.value) || 0)}})
              }
            />
          </div>
          <div className="field-group">
            <label className="field-label">Fade Out (frame)</label>
            <input
              type="number"
              min={0}
              className="input mono"
              value={config.audio.fadeOutFrames}
              onChange={(e) =>
                onChangeConfig({...config, audio: {...config.audio, fadeOutFrames: Math.max(0, Number(e.target.value) || 0)}})
              }
            />
          </div>
        </div>

        {/* Ducking */}
        <label style={{display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13}}>
          <input
            type="checkbox"
            checked={config.audio.ducking}
            onChange={(e) => onChangeConfig({...config, audio: {...config.audio, ducking: e.target.checked}})}
          />
          <span>Aktifkan Ducking Musik saat Cue Subtitle</span>
        </label>
        {config.audio.ducking ? (
          <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8}}>
            <div className="field-group">
              <label className="field-label">Multiplier</label>
              <input
                type="number"
                min={0}
                max={1}
                step={0.05}
                className="input mono"
                value={config.audio.duckingMultiplier}
                onChange={(e) =>
                  onChangeConfig({...config, audio: {...config.audio, duckingMultiplier: Number(e.target.value)}})
                }
              />
            </div>
            <div className="field-group">
              <label className="field-label">Attack (ms)</label>
              <input
                type="number"
                min={40}
                max={1000}
                className="input mono"
                value={config.audio.duckingAttackMs}
                onChange={(e) =>
                  onChangeConfig({...config, audio: {...config.audio, duckingAttackMs: Number(e.target.value)}})
                }
              />
            </div>
            <div className="field-group">
              <label className="field-label">Release (ms)</label>
              <input
                type="number"
                min={60}
                max={1500}
                className="input mono"
                value={config.audio.duckingReleaseMs}
                onChange={(e) =>
                  onChangeConfig({...config, audio: {...config.audio, duckingReleaseMs: Number(e.target.value)}})
                }
              />
            </div>
          </div>
        ) : null}

        {/* Sound Effects */}
        <div style={{display: 'flex', flexDirection: 'column', gap: 6}}>
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
            <span className="field-label">Sound Effects ({config.audio.soundEffects.length})</span>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() =>
                onChangeConfig({
                  ...config,
                  audio: {
                    ...config.audio,
                    soundEffects: [
                      ...config.audio.soundEffects,
                      {id: `sfx-${config.audio.soundEffects.length + 1}`, src: audioFiles[0] ?? '', atFrame: 0, volume: 0.5},
                    ],
                  },
                })
              }
            >
              + Tambah SFX
            </button>
          </div>
          {config.audio.soundEffects.map((sfx, idx) => (
            <div key={idx} style={{display: 'grid', gridTemplateColumns: '1fr 76px 68px auto', gap: 6, alignItems: 'center'}}>
              <select
                className="select mono"
                value={sfx.src}
                onChange={(e) => {
                  const nextSfx = config.audio.soundEffects.map((item, i) =>
                    i === idx ? {...item, src: e.target.value} : item,
                  );
                  onChangeConfig({...config, audio: {...config.audio, soundEffects: nextSfx}});
                }}
              >
                <option value="">Pilih aset audio...</option>
                {audioFiles.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={0}
                className="input mono"
                title="Mulai pada frame"
                value={sfx.atFrame}
                onChange={(e) => {
                  const nextSfx = config.audio.soundEffects.map((item, i) =>
                    i === idx ? {...item, atFrame: Math.max(0, Number(e.target.value) || 0)} : item,
                  );
                  onChangeConfig({...config, audio: {...config.audio, soundEffects: nextSfx}});
                }}
              />
              <input
                type="number"
                min={0}
                max={1}
                step={0.05}
                className="input mono"
                title="Volume"
                value={sfx.volume}
                onChange={(e) => {
                  const nextSfx = config.audio.soundEffects.map((item, i) =>
                    i === idx ? {...item, volume: Number(e.target.value)} : item,
                  );
                  onChangeConfig({...config, audio: {...config.audio, soundEffects: nextSfx}});
                }}
              />
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() =>
                  onChangeConfig({
                    ...config,
                    audio: {...config.audio, soundEffects: config.audio.soundEffects.filter((_, i) => i !== idx)},
                  })
                }
              >
                ×
              </button>
            </div>
          ))}
          {issuesForPrefix(issues, 'audio.soundEffects').map((iss, i) => (
            <div key={i} className="field-error-text">
              {iss.message}
            </div>
          ))}
        </div>
      </div>

      {/* Subtitle Editor */}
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
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8}}>
          <div style={{fontWeight: 700, color: 'var(--accent-gold)'}}>Subtitle &amp; Editor SRT ({cues.length} cue)</div>
          <div style={{display: 'flex', gap: 6}}>
            <label className="btn btn-sm" style={{cursor: 'pointer'}}>
              Impor SRT
              <input type="file" accept=".srt" hidden onChange={handleImportSrt} />
            </label>
            <button type="button" className="btn btn-sm" onClick={handleDownloadSrt}>
              Ekspor SRT
            </button>
            <button
              type="button"
              className="btn btn-cyan btn-sm"
              onClick={() => {
                const lastEnd = cues.length ? cues[cues.length - 1].endMs + 200 : 200;
                updateCues([...cues, {index: cues.length + 1, startMs: lastEnd, endMs: lastEnd + 2000, text: 'Teks subtitle baru'}]);
              }}
            >
              + Cue
            </button>
          </div>
        </div>

        <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8}}>
          <div className="field-group">
            <label className="field-label">Gaya Caption</label>
            <select
              className="select"
              value={config.captions.style}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  captions: {...config.captions, style: e.target.value as 'sentence' | 'word-highlight'},
                })
              }
            >
              <option value="sentence">Sentence (Per Kalimat)</option>
              <option value="word-highlight">Word Highlight (Jika sumber punya data kata)</option>
            </select>
          </div>
          <div className="field-group">
            <label className="field-label">Posisi</label>
            <select
              className="select"
              value={config.captions.position}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  captions: {...config.captions, position: e.target.value as 'lower' | 'middle' | 'upper'},
                })
              }
            >
              <option value="lower">Lower (Aman Reels)</option>
              <option value="middle">Middle</option>
              <option value="upper">Upper</option>
            </select>
          </div>
        </div>

        {config.captions.style === 'word-highlight' && cues.some((c) => !c.words?.length) ? (
          <div style={{fontSize: 12, color: 'var(--accent-gold)'}}>
            Catatan: Sumber SRT saat ini hanya berisi timestamp kalimat. Aplikasi tidak mengarang timestamp per kata secara otomatis.
          </div>
        ) : null}

        {issuesForPrefix(issues, 'captions').map((iss, i) => (
          <div key={i} className="field-error-text">
            {iss.message}
          </div>
        ))}

        <div style={{display: 'flex', flexDirection: 'column', gap: 8}}>
          {cues.map((cue, idx) => (
            <div
              key={`${cue.index}-${idx}`}
              style={{
                padding: 8,
                borderRadius: 6,
                background: 'rgba(4, 15, 36, 0.72)',
                border: `1px solid ${cueRowErrors[idx]?.length ? 'var(--status-fail)' : 'var(--border-subtle)'}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{display: 'grid', gridTemplateColumns: '32px 1fr 1fr auto', gap: 6, alignItems: 'center'}}>
                <span className="mono" style={{fontSize: 12, color: 'var(--text-muted)'}}>
                  #{idx + 1}
                </span>
                <input
                  className="input mono"
                  title="Mulai (HH:MM:SS,mmm)"
                  defaultValue={millisecondsToTimestamp(cue.startMs)}
                  onBlur={(e) => {
                    try {
                      const ms = timestampToMilliseconds(e.target.value);
                      updateCues(cues.map((item, i) => (i === idx ? {...item, startMs: ms} : item)));
                    } catch {
                      onNotify(`Format timestamp mulai salah pada cue #${idx + 1}. Gunakan HH:MM:SS,mmm`, 'error');
                    }
                  }}
                />
                <input
                  className="input mono"
                  title="Selesai (HH:MM:SS,mmm)"
                  defaultValue={millisecondsToTimestamp(cue.endMs)}
                  onBlur={(e) => {
                    try {
                      const ms = timestampToMilliseconds(e.target.value);
                      updateCues(cues.map((item, i) => (i === idx ? {...item, endMs: ms} : item)));
                    } catch {
                      onNotify(`Format timestamp selesai salah pada cue #${idx + 1}. Gunakan HH:MM:SS,mmm`, 'error');
                    }
                  }}
                />
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => updateCues(cues.filter((_, i) => i !== idx))}
                >
                  Hapus
                </button>
              </div>
              <input
                className="input"
                value={cue.text}
                onChange={(e) => updateCues(cues.map((item, i) => (i === idx ? {...item, text: e.target.value} : item)))}
              />
              {cueRowErrors[idx]?.map((err, ei) => (
                <div key={ei} className="field-error-text">
                  {err}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
