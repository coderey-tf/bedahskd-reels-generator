import React from 'react';
import {AbsoluteFill} from 'remotion';

export const FoundationPreview: React.FC = () => (
  <AbsoluteFill
    style={{
      backgroundColor: '#07152F',
      color: '#F1F8FF',
      fontFamily: 'Arial, sans-serif',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 100,
      textAlign: 'center',
    }}
  >
    <div style={{fontSize: 34, color: '#23CDC2', fontWeight: 800, letterSpacing: 5}}>
      BEDAH SKD
    </div>
    <div style={{fontSize: 72, fontWeight: 900, marginTop: 28}}>REMOTION V2</div>
    <div style={{fontSize: 30, opacity: 0.8, marginTop: 28}}>
      Foundation initialized — content engine under construction
    </div>
    <div style={{fontSize: 22, color: '#FFD05C', marginTop: 60}}>
      Temporary development composition
    </div>
  </AbsoluteFill>
);
