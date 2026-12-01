import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Img,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from 'remotion';

const scenes = [
  {src: 'scenes/scene-01.png', from: 0, duration: 189},
  {src: 'scenes/scene-02.png', from: 181, duration: 183},
  {src: 'scenes/scene-03.png', from: 356, duration: 344},
  {src: 'scenes/scene-04.png', from: 692, duration: 459},
  {src: 'scenes/scene-05.png', from: 1143, duration: 277},
  {src: 'scenes/scene-06.png', from: 1411, duration: 392},
];

const SceneLayer: React.FC<{src: string; duration: number}> = ({src, duration}) => {
  const frame = useCurrentFrame();
  const fade = interpolate(
    frame,
    [0, 8, duration - 8, duration],
    [0, 1, 1, 0],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
  );
  const scale = interpolate(frame, [0, duration], [1.015, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return (
    <AbsoluteFill style={{opacity: fade, transform: `scale(${scale})`}}>
      <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
    </AbsoluteFill>
  );
};

const Confetti: React.FC = () => {
  const frame = useCurrentFrame();
  const pieces = Array.from({length: 36}, (_, i) => {
    const x = (i * 173 + 91) % 1080;
    const startY = (i * 311 + 45) % 1920;
    const y = (startY + frame * (4.2 + (i % 7) * 0.7)) % 2000 - 40;
    const r = 5 + (i % 4) * 2;
    const colors = ['#23cdc2', '#2da9ff', '#ffd05c', '#ffffff'];
    return (
      <div
        key={i}
        style={{
          position: 'absolute',
          left: x,
          top: y,
          width: r * 2,
          height: r * 2,
          borderRadius: 999,
          backgroundColor: colors[i % colors.length],
          opacity: 0.72,
        }}
      />
    );
  });
  return <AbsoluteFill style={{pointerEvents: 'none'}}>{pieces}</AbsoluteFill>;
};

export const BedahSKD: React.FC = () => {
  return (
    <AbsoluteFill style={{backgroundColor: '#07152f', fontFamily: 'Inter, Arial, sans-serif'}}>
      {scenes.map((scene, i) => (
        <Sequence key={scene.src} from={scene.from} durationInFrames={scene.duration}>
          <SceneLayer src={scene.src} duration={scene.duration} />
          {i === 4 ? <Confetti /> : null}
        </Sequence>
      ))}
      <Audio src={staticFile('audio/narration_mix.m4a')} volume={1} />
    </AbsoluteFill>
  );
};
