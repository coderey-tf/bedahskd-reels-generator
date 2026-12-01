import React, {useEffect, useMemo, useState} from 'react';
import {Player, type PlayerRef} from '@remotion/player';
import {ReelsComposition} from '../../app/ReelsComposition';
import {buildTimeline} from '../../engine/timeline/timeline.mjs';
import type {VideoConfig} from '../../schemas/video.schema';

interface PreviewPanelProps {
  config: VideoConfig;
  playerRef: React.RefObject<PlayerRef>;
  subtitleEnabled: boolean;
  onToggleSubtitle: (enabled: boolean) => void;
}

function formatTimecode(frame: number, fps: number): string {
  const safeFps = Math.max(1, fps);
  const totalSec = Math.floor(frame / safeFps);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const remFrames = frame % safeFps;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(remFrames).padStart(2, '0')}`;
}

export const PreviewPanel: React.FC<PreviewPanelProps> = ({
  config,
  playerRef,
  subtitleEnabled,
  onToggleSubtitle,
}) => {
  const [currentFrame, setCurrentFrame] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const timeline = useMemo(() => {
    try {
      return buildTimeline(config.scenes);
    } catch {
      return null;
    }
  }, [config.scenes]);

  const fps = config.video.fps || 30;
  const totalFrames = Math.max(1, timeline?.totalDurationInFrames ?? config.video.expectedDurationInFrames ?? 30);

  const previewConfig: VideoConfig = useMemo(
    () => ({
      ...config,
      captions: {
        ...config.captions,
        enabled: subtitleEnabled,
      },
    }),
    [config, subtitleEnabled],
  );

  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;

    const onFrame = (e: {detail: {frame: number}}) => {
      setCurrentFrame(e.detail.frame);
    };
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => setIsPlaying(false);

    player.addEventListener('frameupdate', onFrame);
    player.addEventListener('play', onPlay);
    player.addEventListener('pause', onPause);
    player.addEventListener('ended', onEnded);

    return () => {
      player.removeEventListener('frameupdate', onFrame);
      player.removeEventListener('play', onPlay);
      player.removeEventListener('pause', onPause);
      player.removeEventListener('ended', onEnded);
    };
  }, [playerRef]);

  const activeScene = useMemo(() => {
    if (!timeline) return null;
    let chosen = timeline.scenes[0] ?? null;
    for (const sc of timeline.scenes) {
      if (currentFrame >= sc.startFrame) chosen = sc;
    }
    return chosen;
  }, [currentFrame, timeline]);

  const seek = (frame: number) => {
    const clamped = Math.max(0, Math.min(totalFrames - 1, Math.round(frame)));
    setCurrentFrame(clamped);
    playerRef.current?.seekTo(clamped);
  };

  return (
    <div className="panel workspace-pane" style={{minHeight: 0}}>
      <div
        style={{
          padding: '10px 14px',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
          <span style={{fontWeight: 700, fontSize: 13}}>Preview 9:16 Live</span>
          {activeScene ? <span className="badge badge-cyan">{activeScene.type}</span> : null}
        </div>
        <label style={{display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer'}}>
          <input
            type="checkbox"
            checked={subtitleEnabled}
            onChange={(e) => onToggleSubtitle(e.target.checked)}
          />
          <span>Subtitle</span>
        </label>
      </div>

      <div className="preview-stage">
        <div className="preview-frame-shell">
          <Player
            ref={playerRef}
            component={ReelsComposition as unknown as React.ComponentType<Record<string, unknown>>}
            compositionWidth={config.video.width}
            compositionHeight={config.video.height}
            fps={fps}
            durationInFrames={totalFrames}
            inputProps={{contentId: config.id, config: previewConfig}}
            style={{width: '100%', height: '100%'}}
            controls={false}
            clickToPlay={false}
          />
        </div>

        {/* Transport & Scrubber */}
        <div style={{width: '100%', display: 'flex', flexDirection: 'column', gap: 8}}>
          <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8}}>
            <div style={{display: 'flex', alignItems: 'center', gap: 6}}>
              <button type="button" className="btn btn-cyan btn-sm" onClick={() => playerRef.current?.toggle()}>
                {isPlaying ? 'Pause' : 'Play'}
              </button>
              <button type="button" className="btn btn-sm" onClick={() => seek(currentFrame - 1)}>
                -1f
              </button>
              <button type="button" className="btn btn-sm" onClick={() => seek(currentFrame + 1)}>
                +1f
              </button>
            </div>
            <div className="mono" style={{fontSize: 12, color: 'var(--text-soft)'}}>
              {currentFrame} / {totalFrames}f • {formatTimecode(currentFrame, fps)} /{' '}
              {formatTimecode(totalFrames, fps)}
            </div>
          </div>

          <input
            type="range"
            min={0}
            max={Math.max(0, totalFrames - 1)}
            value={Math.min(currentFrame, Math.max(0, totalFrames - 1))}
            onChange={(e) => seek(Number(e.target.value))}
            style={{width: '100%', accentColor: 'var(--accent-cyan)', cursor: 'pointer'}}
          />

          {/* Scene Jump Bar */}
          {timeline ? (
            <div style={{display: 'flex', flexWrap: 'wrap', gap: 5}}>
              {timeline.scenes.map((sc) => {
                const active = activeScene?.id === sc.id;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    className={`btn btn-sm ${active ? 'btn-cyan' : ''}`}
                    style={{padding: '4px 8px', fontSize: 11}}
                    onClick={() => seek(sc.startFrame)}
                    title={`Lompat ke scene "${sc.id}" (frame ${sc.startFrame})`}
                  >
                    {sc.type} ({sc.startFrame}f)
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
